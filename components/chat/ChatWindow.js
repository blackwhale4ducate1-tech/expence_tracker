import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  PermissionsAndroid
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ImagePicker from 'react-native-image-crop-picker';
import DocumentPicker from 'react-native-document-picker';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import EmojiSelector from 'react-native-emoji-selector';
import AsyncStorage from '@react-native-async-storage/async-storage';

import DatabaseService from '../../services/DatabaseService';
import WebSocketService from '../../services/WebSocketService';
import MessageBubble from './MessageBubble';

const { width, height } = Dimensions.get('window');

const ChatWindow = ({ 
  conversationId, 
  conversationName, 
  conversationType = 'private',
  contactAvatar 
}) => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState('00:00');
  const [showAttachmentOptions, setShowAttachmentOptions] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [lastSeen, setLastSeen] = useState(null);

  const flatListRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const audioRecorderPlayer = useRef(new AudioRecorderPlayer()).current;
  const { colors, dark } = useTheme();

  useEffect(() => {
    initializeChat();
    setupWebSocketListeners();

    return () => {
      // Cleanup
      WebSocketService.off('message_received', handleMessageReceived);
      WebSocketService.off('typing_start', handleTypingStart);
      WebSocketService.off('typing_stop', handleTypingStop);
      WebSocketService.off('user_online', handleUserOnline);
      WebSocketService.off('user_offline', handleUserOffline);
      WebSocketService.off('message_status_updated', handleMessageStatusUpdate);
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [conversationId]);

  const handleMessageStatusUpdate = useCallback((status) => {
    setMessages(prev => prev.map(m => m.message_id === status.message_id ? { ...m, status: status.status } : m));
  }, []);

  const initializeChat = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      setCurrentUserId(userId);
      
      await loadMessages();
      
      // Mark conversation as read
      WebSocketService.markConversationAsRead(conversationId);
    } catch (error) {
      console.error('Error initializing chat:', error);
    }
  };

  const loadMessages = async () => {
    try {
      const messagesList = await DatabaseService.getMessages(conversationId);
      setMessages(messagesList);
      
      // Scroll to bottom
      setTimeout(() => {
        if (flatListRef.current && messagesList.length > 0) {
          flatListRef.current.scrollToEnd({ animated: false });
        }
      }, 100);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const setupWebSocketListeners = () => {
    WebSocketService.on('message_received', handleMessageReceived);
    WebSocketService.on('typing_start', handleTypingStart);
    WebSocketService.on('typing_stop', handleTypingStop);
    WebSocketService.on('user_online', handleUserOnline);
    WebSocketService.on('user_offline', handleUserOffline);
    WebSocketService.on('message_status_updated', handleMessageStatusUpdate);
  };

  const handleMessageReceived = useCallback((message) => {
    if (message.conversation_id === conversationId) {
      setMessages(prev => [...prev, message]);
      
      // Mark as read if chat is active
      WebSocketService.markMessageAsRead(message.message_id, conversationId);
      
      // Scroll to bottom
      setTimeout(() => {
        if (flatListRef.current) {
          flatListRef.current.scrollToEnd({ animated: true });
        }
      }, 100);
    }
  }, [conversationId]);

  const handleTypingStart = useCallback((data) => {
    if (data.conversation_id === conversationId && data.user_id !== currentUserId) {
      setTypingUsers(prev => [...prev.filter(id => id !== data.user_id), data.user_id]);
    }
  }, [conversationId, currentUserId]);

  const handleTypingStop = useCallback((data) => {
    if (data.conversation_id === conversationId) {
      setTypingUsers(prev => prev.filter(id => id !== data.user_id));
    }
  }, [conversationId]);

  const handleUserOnline = useCallback((data) => {
    if (conversationType === 'private' && data.user_id === conversationId) {
      setIsOnline(true);
      setLastSeen(null);
    }
  }, [conversationType, conversationId]);

  const handleUserOffline = useCallback((data) => {
    if (conversationType === 'private' && data.user_id === conversationId) {
      setIsOnline(false);
      setLastSeen(data.last_seen);
    }
  }, [conversationType, conversationId]);

  const handleSendMessage = async () => {
    if (!inputText.trim() && !replyingTo) return;

    const messageData = {
      conversation_id: conversationId,
      sender_id: currentUserId,
      content: inputText.trim(),
      type: 'text',
      reply_to_message_id: replyingTo?.message_id || null
    };

    try {
      const message = await WebSocketService.sendMessage(messageData);
      setMessages(prev => [...prev, message]);
      setInputText('');
      setReplyingTo(null);
      
      // Stop typing indicator
      WebSocketService.stopTyping(conversationId);
      setIsTyping(false);
      
      // Scroll to bottom
      setTimeout(() => {
        if (flatListRef.current) {
          flatListRef.current.scrollToEnd({ animated: true });
        }
      }, 100);
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
  };

  const handleInputChange = (text) => {
    setInputText(text);
    
    // Handle typing indicator
    if (text.length > 0 && !isTyping) {
      setIsTyping(true);
      WebSocketService.startTyping(conversationId);
    } else if (text.length === 0 && isTyping) {
      setIsTyping(false);
      WebSocketService.stopTyping(conversationId);
    }

    // Reset typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      if (isTyping) {
        setIsTyping(false);
        WebSocketService.stopTyping(conversationId);
      }
    }, 1000);
  };

  const handleEmojiSelect = (emoji) => {
    setInputText(prev => prev + emoji);
    setShowEmojiPicker(false);
  };

  const handleImagePicker = () => {
    setShowAttachmentOptions(false);
    
    Alert.alert(
      'Select Image',
      'Choose an option',
      [
        { text: 'Camera', onPress: () => openCamera() },
        { text: 'Gallery', onPress: () => openGallery() },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const openCamera = () => {
    ImagePicker.openCamera({
      width: 800,
      height: 600,
      cropping: true,
      mediaType: 'photo',
    }).then(image => {
      sendMediaMessage(image.path, 'image');
    }).catch(error => {
      console.log('Camera error:', error);
    });
  };

  const openGallery = () => {
    ImagePicker.openPicker({
      width: 800,
      height: 600,
      cropping: true,
      mediaType: 'photo',
    }).then(image => {
      sendMediaMessage(image.path, 'image');
    }).catch(error => {
      console.log('Gallery error:', error);
    });
  };

  const handleDocumentPicker = async () => {
    setShowAttachmentOptions(false);
    
    try {
      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.allFiles],
      });
      
      sendMediaMessage(result[0].uri, 'document', result[0].name);
    } catch (error) {
      if (DocumentPicker.isCancel(error)) {
        console.log('Document picker cancelled');
      } else {
        console.error('Document picker error:', error);
      }
    }
  };

  const sendMediaMessage = async (mediaPath, mediaType, fileName = null) => {
    const messageData = {
      conversation_id: conversationId,
      sender_id: currentUserId,
      content: fileName || '',
      type: mediaType,
      media_url: mediaPath,
      reply_to_message_id: replyingTo?.message_id || null
    };

    try {
      const message = await WebSocketService.sendMessage(messageData);
      setMessages(prev => [...prev, message]);
      setReplyingTo(null);
      
      setTimeout(() => {
        if (flatListRef.current) {
          flatListRef.current.scrollToEnd({ animated: true });
        }
      }, 100);
    } catch (error) {
      console.error('Error sending media message:', error);
      Alert.alert('Error', 'Failed to send media. Please try again.');
    }
  };

  const startRecording = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert('Permission denied', 'Audio recording permission is required');
          return;
        }
      }

      const path = `${AudioRecorderPlayer.AudioSourceAndroidType.MIC}/audio_${Date.now()}.mp4`;
      await audioRecorderPlayer.startRecorder(path);
      
      setIsRecording(true);
      setRecordTime('00:00');
      
      audioRecorderPlayer.addRecordBackListener((e) => {
        const minutes = Math.floor(e.currentPosition / 60000);
        const seconds = Math.floor((e.currentPosition % 60000) / 1000);
        setRecordTime(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      });
    } catch (error) {
      console.error('Error starting recording:', error);
    }
  };

  const stopRecording = async () => {
    try {
      const result = await audioRecorderPlayer.stopRecorder();
      audioRecorderPlayer.removeRecordBackListener();
      setIsRecording(false);
      setRecordTime('00:00');
      
      // Send audio message
      sendMediaMessage(result, 'audio');
    } catch (error) {
      console.error('Error stopping recording:', error);
    }
  };

  const handleMessageLongPress = (message) => {
    const options = ['Reply', 'Copy', 'Forward'];
    
    if (message.sender_id === currentUserId) {
      options.push('Delete');
      if (message.type === 'text') {
        options.push('Edit');
      }
    }
    
    options.push('Cancel');

    Alert.alert(
      'Message Options',
      '',
      options.map(option => ({
        text: option,
        onPress: () => handleMessageAction(option, message),
        style: option === 'Delete' ? 'destructive' : 'default'
      }))
    );
  };

  const handleMessageAction = async (action, message) => {
    switch (action) {
      case 'Reply':
        setReplyingTo(message);
        break;
      case 'Copy':
        // Implement copy functionality
        break;
      case 'Forward':
        // Implement forward functionality
        break;
      case 'Delete':
        await deleteMessage(message);
        break;
      case 'Edit':
        // Implement edit functionality
        break;
    }
  };

  const deleteMessage = async (message) => {
    try {
      await DatabaseService.database.executeSql(
        'UPDATE messages SET is_deleted = 1 WHERE message_id = ?',
        [message.message_id]
      );
      
      loadMessages();
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };

  const renderMessage = ({ item, index }) => {
    const showAvatar = index === 0 || 
      messages[index - 1]?.sender_id !== item.sender_id ||
      (new Date(item.timestamp) - new Date(messages[index - 1]?.timestamp)) > 300000; // 5 minutes

    return (
      <MessageBubble
        message={item}
        currentUserId={currentUserId}
        showAvatar={showAvatar}
        onLongPress={handleMessageLongPress}
      />
    );
  };

  const renderTypingIndicator = () => {
    if (typingUsers.length === 0) return null;

    return (
      <View style={styles.typingContainer}>
        <View style={styles.typingBubble}>
          <Text style={styles.typingText}>
            {typingUsers.length === 1 ? 'typing...' : `${typingUsers.length} people typing...`}
          </Text>
        </View>
      </View>
    );
  };

  const renderReplyPreview = () => {
    if (!replyingTo) return null;

    return (
      <View style={styles.replyPreview}>
        <View style={styles.replyContent}>
          <Text style={styles.replyAuthor}>
            Replying to {replyingTo.sender_id === currentUserId ? 'yourself' : conversationName}
          </Text>
          <Text style={styles.replyText} numberOfLines={1}>
            {replyingTo.content}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.replyCloseButton}
          onPress={() => setReplyingTo(null)}
        >
          <Icon name="close" size={20} color="#8E8E93" />
        </TouchableOpacity>
      </View>
    );
  };

  const renderAttachmentOptions = () => (
    <Modal
      visible={showAttachmentOptions}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowAttachmentOptions(false)}
    >
      <TouchableOpacity
        style={styles.attachmentModalOverlay}
        activeOpacity={1}
        onPress={() => setShowAttachmentOptions(false)}
      >
        <View style={styles.attachmentModal}>
          <TouchableOpacity
            style={styles.attachmentOption}
            onPress={handleImagePicker}
          >
            <Icon name="photo-camera" size={24} color="#007AFF" />
            <Text style={styles.attachmentOptionText}>Photo</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.attachmentOption}
            onPress={handleDocumentPicker}
          >
            <Icon name="description" size={24} color="#007AFF" />
            <Text style={styles.attachmentOptionText}>Document</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.attachmentOption}
            onPress={() => {
              setShowAttachmentOptions(false);
              // Implement location sharing
            }}
          >
            <Icon name="location-on" size={24} color="#007AFF" />
            <Text style={styles.attachmentOptionText}>Location</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  const getStatusText = () => {
    if (conversationType === 'group') {
      return `${conversationName} • Group`;
    }
    
    if (isOnline) {
      return 'Online';
    }
    
    if (lastSeen) {
      const lastSeenTime = new Date(lastSeen);
      const now = new Date();
      const diffMinutes = Math.floor((now - lastSeenTime) / (1000 * 60));
      
      if (diffMinutes < 1) {
        return 'Last seen just now';
      } else if (diffMinutes < 60) {
        return `Last seen ${diffMinutes} minutes ago`;
      } else if (diffMinutes < 1440) {
        const hours = Math.floor(diffMinutes / 60);
        return `Last seen ${hours} hour${hours > 1 ? 's' : ''} ago`;
      } else {
        return `Last seen ${Math.floor(diffMinutes / 1440)} day${Math.floor(diffMinutes / 1440) > 1 ? 's' : ''} ago`;
      }
    }
    
    return '';
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: dark ? '#12172a' : '#F8F9FA', borderBottomColor: dark ? '#1f2937' : '#E5E5EA' }]}>
        {contactAvatar ? (
          <Image
            source={{ uri: contactAvatar }}
            style={styles.headerAvatar}
          />
        ) : (
          <View style={[styles.headerAvatar, { backgroundColor: dark ? '#111827' : '#DBEAFE', justifyContent: 'center', alignItems: 'center' }]}>
            <Text style={{ color: dark ? '#93C5FD' : '#1D4ED8', fontWeight: '700' }}>{(conversationName||'U').trim().charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: dark ? '#e5e7eb' : '#000' }]}>{conversationName}</Text>
          <Text style={[styles.headerStatus, { color: dark ? '#9CA3AF' : '#8E8E93' }]}>{getStatusText()}</Text>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.message_id}
        style={styles.messagesList}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => {
          if (flatListRef.current) {
            flatListRef.current.scrollToEnd({ animated: false });
          }
        }}
        initialNumToRender={20}
        windowSize={12}
        removeClippedSubviews
      />

      {renderTypingIndicator()}
      {renderReplyPreview()}

      {/* Input Area */}
      <View style={[styles.inputContainer, { backgroundColor: dark ? '#12172a' : '#F8F9FA', borderTopColor: dark ? '#1f2937' : '#E5E5EA' }]}>
        <TouchableOpacity
          style={styles.attachButton}
          onPress={() => setShowAttachmentOptions(true)}
        >
          <Icon name="attach-file" size={24} color={dark ? '#9CA3AF' : '#8E8E93'} />
        </TouchableOpacity>

        <View style={[styles.textInputContainer, { backgroundColor: dark ? '#0b1020' : '#fff', borderColor: dark ? '#1f2937' : '#E5E5EA' }]}>
          <TextInput
            style={[styles.textInput, { color: dark ? '#e5e7eb' : '#0f172a' }]}
            value={inputText}
            onChangeText={handleInputChange}
            placeholder="Type a message..."
            placeholderTextColor={dark ? '#6B7280' : '#9CA3AF'}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity
            style={styles.emojiButton}
            onPress={() => setShowEmojiPicker(!showEmojiPicker)}
          >
            <Icon name="emoji-emotions" size={24} color={dark ? '#9CA3AF' : '#8E8E93'} />
          </TouchableOpacity>
        </View>

        {inputText.trim() ? (
          <TouchableOpacity
            style={styles.sendButton}
            onPress={handleSendMessage}
          >
            <Icon name="send" size={24} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.voiceButton}
            onPressIn={startRecording}
            onPressOut={stopRecording}
          >
            <Icon 
              name={isRecording ? "stop" : "mic"} 
              size={24} 
              color={isRecording ? "#FF3B30" : (dark ? '#9CA3AF' : '#8E8E93')} 
            />
          </TouchableOpacity>
        )}
      </View>

      {isRecording && (
        <View style={styles.recordingIndicator}>
          <Text style={styles.recordingText}>Recording... {recordTime}</Text>
        </View>
      )}

      {/* Emoji Picker */}
      {showEmojiPicker && (
        <View style={[styles.emojiPicker, { backgroundColor: dark ? '#0b1020' : '#fff', borderTopColor: dark ? '#1f2937' : '#E5E5EA' }]}>
          <EmojiSelector
            onEmojiSelected={handleEmojiSelect}
            showTabs={false}
            showSearchBar={false}
            columns={8}
          />
        </View>
      )}

      {renderAttachmentOptions()}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E5EA',
    backgroundColor: '#F8F9FA',
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  headerStatus: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  messagesList: {
    flex: 1,
    paddingVertical: 8,
  },
  typingContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  typingBubble: {
    backgroundColor: '#E5E5EA',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: 'flex-start',
  },
  typingText: {
    fontSize: 14,
    color: '#8E8E93',
    fontStyle: 'italic',
  },
  replyPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 0.5,
    borderTopColor: '#E5E5EA',
  },
  replyContent: {
    flex: 1,
  },
  replyAuthor: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007AFF',
  },
  replyText: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 2,
  },
  replyCloseButton: {
    padding: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F8F9FA',
    borderTopWidth: 0.5,
    borderTopColor: '#E5E5EA',
  },
  attachButton: {
    padding: 8,
    marginRight: 8,
  },
  textInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 100,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    maxHeight: 80,
    textAlignVertical: 'center',
  },
  emojiButton: {
    padding: 4,
    marginLeft: 8,
  },
  sendButton: {
    padding: 8,
    marginLeft: 8,
  },
  voiceButton: {
    padding: 8,
    marginLeft: 8,
  },
  recordingIndicator: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
  },
  recordingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emojiPicker: {
    height: 250,
    backgroundColor: '#fff',
    borderTopWidth: 0.5,
    borderTopColor: '#E5E5EA',
  },
  attachmentModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  attachmentModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  attachmentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  attachmentOptionText: {
    fontSize: 16,
    color: '#000',
    marginLeft: 16,
  },
});

export default ChatWindow;
