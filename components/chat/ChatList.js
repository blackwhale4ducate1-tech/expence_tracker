import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  RefreshControl,
  Alert,
  Dimensions
} from 'react-native';
import { SwipeListView } from 'react-native-swipe-list-view';
import Icon from 'react-native-vector-icons/MaterialIcons';
import moment from 'moment';
import DatabaseService from '../../services/DatabaseService';
import WebSocketService from '../../services/WebSocketService';
import { useTheme, useFocusEffect } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const ChatList = ({ navigation, currentUserId }) => {
  const [conversations, setConversations] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const { colors, dark } = useTheme();

  useEffect(() => {
    loadConversations();
    setupWebSocketListeners();

    return () => {
      WebSocketService.off('message_received', handleNewMessage);
      WebSocketService.off('user_online', handleUserOnline);
      WebSocketService.off('user_offline', handleUserOffline);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [])
  );

  const loadConversations = async () => {
    try {
      const conversationsList = await DatabaseService.getConversations();
      setConversations(conversationsList);
    } catch (error) {
      console.error('Error loading conversations:', error);
    }
  };

  const setupWebSocketListeners = () => {
    WebSocketService.on('message_received', handleNewMessage);
    WebSocketService.on('message_sent_locally', handleNewMessage);
    WebSocketService.on('message_status_updated', handleNewMessage);
    WebSocketService.on('user_online', handleUserOnline);
    WebSocketService.on('user_offline', handleUserOffline);
  };

  const handleNewMessage = useCallback((message) => {
    // Update conversation list when new message arrives
    loadConversations();
  }, []);

  const handleUserOnline = useCallback((data) => {
    setOnlineUsers(prev => new Set([...prev, data.user_id]));
  }, []);

  const handleUserOffline = useCallback((data) => {
    setOnlineUsers(prev => {
      const newSet = new Set(prev);
      newSet.delete(data.user_id);
      return newSet;
    });
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  }, []);

  const formatLastMessageTime = (timestamp) => {
    if (!timestamp) return '';
    
    const messageTime = moment(timestamp);
    const now = moment();
    
    if (now.diff(messageTime, 'days') === 0) {
      return messageTime.format('HH:mm');
    } else if (now.diff(messageTime, 'days') === 1) {
      return 'Yesterday';
    } else if (now.diff(messageTime, 'days') < 7) {
      return messageTime.format('dddd');
    } else {
      return messageTime.format('DD/MM/YYYY');
    }
  };

  const getLastMessagePreview = (lastMessage, type = 'text') => {
    if (!lastMessage) return 'No messages yet';
    
    switch (type) {
      case 'image':
        return '📷 Photo';
      case 'video':
        return '🎥 Video';
      case 'audio':
        return '🎵 Audio';
      case 'document':
        return '📄 Document';
      case 'location':
        return '📍 Location';
      default:
        return lastMessage.length > 30 ? `${lastMessage.substring(0, 30)}...` : lastMessage;
    }
  };

  const handleChatPress = (conversation) => {
    // Mark conversation as read
    WebSocketService.markConversationAsRead(conversation.conversation_id);
    
    // Navigate to chat window
    navigation.navigate('ConversationScreen', {
      conversationId: conversation.conversation_id,
      conversationName: conversation.name || conversation.contact_name,
      conversationType: conversation.type,
      contactAvatar: conversation.avatar_url || conversation.contact_avatar
    });
  };

  const handlePinConversation = async (conversationId) => {
    try {
      await DatabaseService.database.executeSql(
        'UPDATE conversations SET is_pinned = NOT is_pinned WHERE conversation_id = ?',
        [conversationId]
      );
      loadConversations();
    } catch (error) {
      console.error('Error pinning conversation:', error);
    }
  };

  const handleMuteConversation = async (conversationId) => {
    try {
      await DatabaseService.database.executeSql(
        'UPDATE conversations SET is_muted = NOT is_muted WHERE conversation_id = ?',
        [conversationId]
      );
      loadConversations();
    } catch (error) {
      console.error('Error muting conversation:', error);
    }
  };

  const handleDeleteConversation = (conversationId) => {
    Alert.alert(
      'Delete Conversation',
      'Are you sure you want to delete this conversation? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.database.executeSql(
                'DELETE FROM conversations WHERE conversation_id = ?',
                [conversationId]
              );
              await DatabaseService.database.executeSql(
                'DELETE FROM messages WHERE conversation_id = ?',
                [conversationId]
              );
              loadConversations();
            } catch (error) {
              console.error('Error deleting conversation:', error);
            }
          }
        }
      ]
    );
  };

  const renderChatItem = ({ item }) => {
    const isOnline = onlineUsers.has(item.conversation_id);
    const unreadCount = item.unread_count || 0;
    const displayName = item.name || item.contact_name || 'Unknown';
    const initial = displayName?.trim()?.charAt(0)?.toUpperCase() || 'U';
    const avatarUri = item.avatar_url || item.contact_avatar;

    return (
      <TouchableOpacity
        style={[
          styles.chatItem,
          { backgroundColor: dark ? '#0b1020' : '#fff', borderBottomColor: dark ? '#1f2937' : '#E5E5EA' },
          item.is_pinned && styles.pinnedChat
        ]}
        onPress={() => handleChatPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.avatarContainer}>
          {avatarUri ? (
            <Image
              source={{ uri: avatarUri }}
              style={styles.avatar}
            />
          ) : (
            <View style={[styles.avatar, { backgroundColor: dark ? '#111827' : '#DBEAFE', justifyContent: 'center', alignItems: 'center' }]}>
              <Text style={{ color: dark ? '#93C5FD' : '#1D4ED8', fontWeight: '700' }}>{initial}</Text>
            </View>
          )}
          {isOnline && <View style={styles.onlineIndicator} />}
          {item.is_pinned && (
            <View style={styles.pinIndicator}>
              <Icon name="push-pin" size={12} color="#fff" />
            </View>
          )}
        </View>

        <View style={styles.chatContent}>
          <View style={styles.chatHeader}>
            <Text style={[styles.chatName, { color: dark ? '#e5e7eb' : '#000' }]} numberOfLines={1}>
              {displayName}
            </Text>
            <View style={styles.timeContainer}>
              <Text style={[styles.timeText, { color: dark ? '#9CA3AF' : '#8E8E93' }]}>
                {formatLastMessageTime(item.last_message_time)}
              </Text>
              {item.is_muted && (
                <Icon name="volume-off" size={16} color={dark ? '#9CA3AF' : '#8E8E93'} style={styles.muteIcon} />
              )}
            </View>
          </View>

          <View style={styles.messagePreview}>
            <Text style={[styles.lastMessage, { color: dark ? '#9CA3AF' : '#8E8E93' }]} numberOfLines={1}>
              {getLastMessagePreview(item.last_message)}
            </Text>
            {unreadCount > 0 && (
              <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.unreadText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHiddenItem = ({ item }) => (
    <View style={styles.hiddenItemContainer}>
      <TouchableOpacity
        style={[styles.hiddenButton, styles.pinButton]}
        onPress={() => handlePinConversation(item.conversation_id)}
      >
        <Icon 
          name={item.is_pinned ? "push-pin" : "push-pin"} 
          size={20} 
          color="#fff" 
        />
        <Text style={styles.hiddenButtonText}>
          {item.is_pinned ? 'Unpin' : 'Pin'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.hiddenButton, styles.muteButton]}
        onPress={() => handleMuteConversation(item.conversation_id)}
      >
        <Icon 
          name={item.is_muted ? "volume-up" : "volume-off"} 
          size={20} 
          color="#fff" 
        />
        <Text style={styles.hiddenButtonText}>
          {item.is_muted ? 'Unmute' : 'Mute'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.hiddenButton, styles.deleteButton]}
        onPress={() => handleDeleteConversation(item.conversation_id)}
      >
        <Icon name="delete" size={20} color="#fff" />
        <Text style={styles.hiddenButtonText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );

  const EmptyListComponent = () => (
    <View style={styles.emptyContainer}>
      <Icon name="chat" size={64} color="#E5E5EA" />
      <Text style={styles.emptyTitle}>No conversations yet</Text>
      <Text style={styles.emptySubtitle}>
        Start a new conversation to see it here
      </Text>
    </View>
  );

  const keyExtractor = useCallback((item) => item.conversation_id, []);

  return (
    <View style={[styles.container, { backgroundColor: dark ? '#0b1020' : '#fff' }]}>
      <SwipeListView
        data={conversations}
        renderItem={renderChatItem}
        renderHiddenItem={renderHiddenItem}
        keyExtractor={keyExtractor}
        rightOpenValue={-225}
        disableRightSwipe={true}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={EmptyListComponent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        windowSize={10}
        removeClippedSubviews
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  chatItem: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E5EA',
  },
  pinnedChat: {
    backgroundColor: '#F8F9FA',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#E5E5EA',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4CD964',
    borderWidth: 2,
    borderColor: '#fff',
  },
  pinIndicator: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatContent: {
    flex: 1,
    justifyContent: 'center',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    color: '#8E8E93',
  },
  muteIcon: {
    marginLeft: 4,
  },
  messagePreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: '#8E8E93',
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: '#007AFF',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginLeft: 8,
  },
  unreadText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  hiddenItemContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E5EA',
  },
  hiddenButton: {
    width: 75,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinButton: {
    backgroundColor: '#FF9500',
  },
  muteButton: {
    backgroundColor: '#8E8E93',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
  },
  hiddenButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#8E8E93',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#C7C7CC',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default ChatList;
