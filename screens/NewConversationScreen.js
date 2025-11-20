import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Alert
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import ChatWindow from '../components/chat/ChatWindow';
import DatabaseService from '../services/DatabaseService';
import WebSocketService from '../services/WebSocketService';

const NewConversationScreen = ({ navigation, route }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [conversationInfo, setConversationInfo] = useState(null);
  
  const {
    conversationId,
    conversationName,
    conversationType = 'private',
    contactAvatar
  } = route.params;

  useEffect(() => {
    initializeConversation();
    
    // Join conversation room for real-time updates
    WebSocketService.emit('conversation:join', { conversation_id: conversationId });

    return () => {
      // Leave conversation room when component unmounts
      WebSocketService.emit('conversation:leave', { conversation_id: conversationId });
    };
  }, [conversationId]);

  const initializeConversation = async () => {
    try {
      // Get current user info
      const userString = await AsyncStorage.getItem('userInfo');
      const userId = await AsyncStorage.getItem('userId');
      
      if (userString && userId) {
        const user = JSON.parse(userString);
        setCurrentUser({ ...user, id: userId });
      }

      // Load or create conversation
      await loadConversationInfo();
      
    } catch (error) {
      console.error('Error initializing conversation:', error);
    }
  };

  const loadConversationInfo = async () => {
    try {
      // Check if conversation exists in database
      const conversations = await DatabaseService.getConversations();
      const existingConversation = conversations.find(
        conv => conv.conversation_id === conversationId
      );

      if (existingConversation) {
        setConversationInfo(existingConversation);
      } else {
        // Create new conversation entry
        const newConversation = {
          conversation_id: conversationId,
          type: conversationType,
          name: conversationName,
          avatar_url: contactAvatar,
          last_message: '',
          last_message_time: new Date().toISOString(),
          unread_count: 0,
          is_pinned: false,
          is_muted: false
        };

        await DatabaseService.insertConversation(newConversation);
        setConversationInfo(newConversation);
      }
    } catch (error) {
      console.error('Error loading conversation info:', error);
    }
  };

  const handleBackPress = () => {
    navigation.goBack();
  };

  const handleCallPress = () => {
    Alert.alert(
      'Voice Call',
      `Call ${conversationName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call', onPress: () => {
          // Implement voice call functionality
          Alert.alert('Feature Coming Soon', 'Voice calling will be available in a future update.');
        }}
      ]
    );
  };

  const handleVideoCallPress = () => {
    Alert.alert(
      'Video Call',
      `Video call ${conversationName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call', onPress: () => {
          // Implement video call functionality
          Alert.alert('Feature Coming Soon', 'Video calling will be available in a future update.');
        }}
      ]
    );
  };

  const handleMoreOptions = () => {
    const options = ['View Contact', 'Media, Links, and Docs', 'Search', 'Mute Notifications'];
    
    if (conversationType === 'group') {
      options.push('Group Info');
    }
    
    options.push('Clear Chat', 'Delete Chat', 'Cancel');

    Alert.alert(
      'More Options',
      '',
      options.map(option => ({
        text: option,
        onPress: () => handleOptionPress(option),
        style: option === 'Delete Chat' ? 'destructive' : 'default'
      }))
    );
  };

  const handleOptionPress = async (option) => {
    switch (option) {
      case 'View Contact':
        // Navigate to contact info
        navigation.navigate('ContactInfo', { contactId: conversationId });
        break;
        
      case 'Media, Links, and Docs':
        // Navigate to media gallery
        navigation.navigate('MediaGallery', { conversationId });
        break;
        
      case 'Search':
        // Navigate to search in conversation
        navigation.navigate('SearchInConversation', { conversationId });
        break;
        
      case 'Mute Notifications':
        await toggleMuteConversation();
        break;
        
      case 'Group Info':
        // Navigate to group info
        navigation.navigate('GroupInfo', { groupId: conversationId });
        break;
        
      case 'Clear Chat':
        await clearChat();
        break;
        
      case 'Delete Chat':
        await deleteChat();
        break;
    }
  };

  const toggleMuteConversation = async () => {
    try {
      await DatabaseService.database.executeSql(
        'UPDATE conversations SET is_muted = NOT is_muted WHERE conversation_id = ?',
        [conversationId]
      );
      
      const updatedConversations = await DatabaseService.getConversations();
      const updatedConversation = updatedConversations.find(
        conv => conv.conversation_id === conversationId
      );
      
      setConversationInfo(updatedConversation);
      
      Alert.alert(
        'Success',
        `Notifications ${updatedConversation.is_muted ? 'muted' : 'unmuted'} for this conversation.`
      );
    } catch (error) {
      console.error('Error toggling mute:', error);
      Alert.alert('Error', 'Failed to update notification settings.');
    }
  };

  const clearChat = () => {
    Alert.alert(
      'Clear Chat',
      'Are you sure you want to clear all messages in this chat? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.database.executeSql(
                'DELETE FROM messages WHERE conversation_id = ?',
                [conversationId]
              );
              
              Alert.alert('Success', 'Chat cleared successfully.');
            } catch (error) {
              console.error('Error clearing chat:', error);
              Alert.alert('Error', 'Failed to clear chat.');
            }
          }
        }
      ]
    );
  };

  const deleteChat = () => {
    Alert.alert(
      'Delete Chat',
      'Are you sure you want to delete this chat? This action cannot be undone.',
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
              
              navigation.goBack();
            } catch (error) {
              console.error('Error deleting chat:', error);
              Alert.alert('Error', 'Failed to delete chat.');
            }
          }
        }
      ]
    );
  };

  if (!currentUser) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#075E54" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {conversationName}
          </Text>
          <Text style={styles.headerSubtitle}>
            {conversationType === 'group' ? 'Group' : 'Online'}
          </Text>
        </View>
        
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerButton} onPress={handleCallPress}>
            <Icon name="call" size={22} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.headerButton} onPress={handleVideoCallPress}>
            <Icon name="videocam" size={22} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.headerButton} onPress={handleMoreOptions}>
            <Icon name="more-vert" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Chat Window */}
      <ChatWindow
        conversationId={conversationId}
        conversationName={conversationName}
        conversationType={conversationType}
        contactAvatar={contactAvatar}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  header: {
    backgroundColor: '#075E54',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    paddingTop: 44, // Account for status bar
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#B8E6B8',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginLeft: 8,
  },
});

export default NewConversationScreen;
