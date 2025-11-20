import io from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DatabaseService from './DatabaseService';
import { BASE_URL } from '../env';

class WebSocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.messageQueue = [];
    this.eventListeners = {};
    this.currentUserId = null;
    this.typingTimeouts = {};
  }

  // Initialize WebSocket connection
  async connect(serverUrl = BASE_URL) {
    try {
      // Get authentication token
      const token = await AsyncStorage.getItem('authToken');
      const userId = await AsyncStorage.getItem('userId');
      
      if (!token || !userId) {
        throw new Error('No authentication token found');
      }

      this.currentUserId = userId;

      // Create socket connection with authentication
      this.socket = io(serverUrl, {
        auth: {
          token: token,
          userId: userId
        },
        path: '/socket.io',
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: this.reconnectDelay,
        reconnectionAttempts: this.maxReconnectAttempts,
        timeout: 10000,
        withCredentials: false
      });

      this.setupEventListeners();
      
      return new Promise((resolve, reject) => {
        this.socket.on('connect', () => {
          console.log('WebSocket connected');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this.processMessageQueue();
          this.emit('connection_status', { status: 'connected' });
          resolve();
        });

        this.socket.on('connect_error', (error) => {
          console.error('WebSocket connection error:', error);
          this.isConnected = false;
          this.emit('connection_status', { status: 'error', error });  
          reject(error);
        });
      });
    } catch (error) {
      console.error('Failed to connect to WebSocket:', error);
      throw error;
    }
  }

  // Setup all event listeners
  setupEventListeners() {
    if (!this.socket) return;

    // Connection events
    this.socket.on('disconnect', (reason) => {
      console.log('WebSocket disconnected:', reason);
      this.isConnected = false;
      this.emit('connection_status', { status: 'disconnected', reason });
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log('WebSocket reconnected after', attemptNumber, 'attempts');
      this.isConnected = true;
      this.processMessageQueue();
      this.emit('connection_status', { status: 'reconnected' });
    });

    this.socket.on('reconnect_attempt', (attemptNumber) => {
      console.log('WebSocket reconnection attempt:', attemptNumber);
      this.emit('connection_status', { status: 'reconnecting', attempt: attemptNumber });
    });

    // Message events
    this.socket.on('message:receive', async (data) => {
      console.log('Message received:', data);
      await this.handleIncomingMessage(data);
    });

    this.socket.on('message:status', async (data) => {
      console.log('Message status update:', data);
      await this.handleMessageStatusUpdate(data);
    });

    // Typing events
    this.socket.on('typing:start', (data) => {
      console.log('User started typing:', data);
      this.emit('typing_start', data);
    });

    this.socket.on('typing:stop', (data) => {
      console.log('User stopped typing:', data);
      this.emit('typing_stop', data);
    });

    // Presence events
    this.socket.on('presence:online', (data) => {
      console.log('User came online:', data);
      this.handleUserOnline(data);
    });

    this.socket.on('presence:offline', (data) => {
      console.log('User went offline:', data);
      this.handleUserOffline(data);
    });

    // Group events
    this.socket.on('group:created', (data) => {
      console.log('Group created:', data);
      this.emit('group_created', data);
    });

    this.socket.on('group:user_added', (data) => {
      console.log('User added to group:', data);
      this.emit('group_user_added', data);
    });

    this.socket.on('group:user_removed', (data) => {
      console.log('User removed from group:', data);
      this.emit('group_user_removed', data);
    });

    // Reaction events
    this.socket.on('reaction:added', async (data) => {
      console.log('Reaction added:', data);
      await this.handleReactionAdded(data);
    });

    this.socket.on('reaction:removed', async (data) => {
      console.log('Reaction removed:', data);
      await this.handleReactionRemoved(data);
    });
  }

  // Send message
  async sendMessage(messageData) {
    const message = {
      message_id: this._generateId(),
      timestamp: new Date().toISOString(),
      status: 'sending',
      ...messageData
    };

    try {
      // Save to local database first
      await DatabaseService.insertMessage(message);
      this.emit('message_sent_locally', message);

      if (this.isConnected) {
        // Send via WebSocket
        this.socket.emit('message:send', message);
      } else {
        // Add to queue for later sending
        this.messageQueue.push(message);
        await DatabaseService.addToMessageQueue(message);
      }

      return message;
    } catch (error) {
      console.error('Error sending message:', error);
      // Update message status to failed
      message.status = 'failed';
      await DatabaseService.updateMessageStatus(message.message_id, 'failed');
      this.emit('message_failed', message);
      throw error;
    }
  }

  // Handle incoming message
  async handleIncomingMessage(messageData) {
    try {
      // Save to local database
      await DatabaseService.insertMessage(messageData);
      
      // Send delivery confirmation
      this.socket.emit('message:delivered', {
        message_id: messageData.message_id,
        conversation_id: messageData.conversation_id,
        delivered_at: new Date().toISOString()
      });

      this.emit('message_received', messageData);
    } catch (error) {
      console.error('Error handling incoming message:', error);
    }
  }

  // Handle message status updates
  async handleMessageStatusUpdate(statusData) {
    try {
      await DatabaseService.updateMessageStatus(statusData.message_id, statusData.status);
      this.emit('message_status_updated', statusData);
    } catch (error) {
      console.error('Error updating message status:', error);
    }
  }

  // Mark message as read
  async markMessageAsRead(messageId, conversationId) {
    if (this.isConnected) {
      this.socket.emit('message:read', {
        message_id: messageId,
        conversation_id: conversationId,
        read_at: new Date().toISOString()
      });
    }
  }

  // Mark all messages in conversation as read
  async markConversationAsRead(conversationId) {
    if (this.isConnected) {
      this.socket.emit('conversation:read', {
        conversation_id: conversationId,
        read_at: new Date().toISOString()
      });
    }
  }

  // Typing indicators
  startTyping(conversationId) {
    if (this.isConnected) {
      this.socket.emit('typing:start', {
        conversation_id: conversationId,
        user_id: this.currentUserId
      });

      // Auto-stop typing after 3 seconds
      if (this.typingTimeouts[conversationId]) {
        clearTimeout(this.typingTimeouts[conversationId]);
      }

      this.typingTimeouts[conversationId] = setTimeout(() => {
        this.stopTyping(conversationId);
      }, 3000);
    }
  }

  stopTyping(conversationId) {
    if (this.isConnected) {
      this.socket.emit('typing:stop', {
        conversation_id: conversationId,
        user_id: this.currentUserId
      });
    }

    if (this.typingTimeouts[conversationId]) {
      clearTimeout(this.typingTimeouts[conversationId]);
      delete this.typingTimeouts[conversationId];
    }
  }

  // Presence management
  setOnlineStatus(isOnline) {
    if (this.isConnected) {
      this.socket.emit('presence:update', {
        user_id: this.currentUserId,
        is_online: isOnline,
        last_seen: new Date().toISOString()
      });
    }
  }

  // Handle user online status
  async handleUserOnline(data) {
    try {
      await DatabaseService.database.executeSql(
        'UPDATE contacts SET is_online = 1, last_seen = ? WHERE user_id = ?',
        [data.timestamp, data.user_id]
      );
      this.emit('user_online', data);
    } catch (error) {
      console.error('Error updating user online status:', error);
    }
  }

  // Handle user offline status
  async handleUserOffline(data) {
    try {
      await DatabaseService.database.executeSql(
        'UPDATE contacts SET is_online = 0, last_seen = ? WHERE user_id = ?',
        [data.last_seen, data.user_id]
      );
      this.emit('user_offline', data);
    } catch (error) {
      console.error('Error updating user offline status:', error);
    }
  }

  // Reactions
  async addReaction(messageId, emoji) {
    const reactionData = {
      message_id: messageId,
      user_id: this.currentUserId,
      emoji: emoji,
      timestamp: new Date().toISOString()
    };

    try {
      // Save to local database
      await DatabaseService.addReaction(messageId, this.currentUserId, emoji);

      if (this.isConnected) {
        this.socket.emit('reaction:add', reactionData);
      }

      this.emit('reaction_added_locally', reactionData);
      return reactionData;
    } catch (error) {
      console.error('Error adding reaction:', error);
      throw error;
    }
  }

  async removeReaction(messageId, emoji) {
    const reactionData = {
      message_id: messageId,
      user_id: this.currentUserId,
      emoji: emoji
    };

    try {
      // Remove from local database
      await DatabaseService.database.executeSql(
        'DELETE FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?',
        [messageId, this.currentUserId, emoji]
      );

      if (this.isConnected) {
        this.socket.emit('reaction:remove', reactionData);
      }

      this.emit('reaction_removed_locally', reactionData);
      return reactionData;
    } catch (error) {
      console.error('Error removing reaction:', error);
      throw error;
    }
  }

  // Handle reaction added
  async handleReactionAdded(data) {
    try {
      await DatabaseService.addReaction(data.message_id, data.user_id, data.emoji);
      this.emit('reaction_received', data);
    } catch (error) {
      console.error('Error handling reaction added:', error);
    }
  }

  // Handle reaction removed
  async handleReactionRemoved(data) {
    try {
      await DatabaseService.database.executeSql(
        'DELETE FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?',
        [data.message_id, data.user_id, data.emoji]
      );
      this.emit('reaction_removed', data);
    } catch (error) {
      console.error('Error handling reaction removed:', error);
    }
  }

  // Process queued messages when connection is restored
  async processMessageQueue() {
    try {
      const queuedMessages = await DatabaseService.getMessageQueue();
      
      for (const queuedMessage of queuedMessages) {
        if (this.isConnected) {
          this.socket.emit('message:send', queuedMessage.message_data);
          await DatabaseService.removeFromMessageQueue(queuedMessage.id);
        }
      }
    } catch (error) {
      console.error('Error processing message queue:', error);
    }
  }

  // Local message ID generator (no native dependencies)
  _generateId() {
    return (
      'msg_' +
      Date.now().toString(36) +
      '_' +
      Math.random().toString(36).slice(2, 10)
    );
  }

  // Event listener management
  on(event, callback) {
    if (!this.eventListeners[event]) {
      this.eventListeners[event] = [];
    }
    this.eventListeners[event].push(callback);
  }

  off(event, callback) {
    if (this.eventListeners[event]) {
      this.eventListeners[event] = this.eventListeners[event].filter(cb => cb !== callback);
    }
  }

  emit(event, data) {
    if (this.eventListeners[event]) {
      this.eventListeners[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error in event listener:', error);
        }
      });
    }
  }

  // Disconnect
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.emit('connection_status', { status: 'disconnected' });
    }
  }

  // Get connection status
  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts
    };
  }
}

export default new WebSocketService();
