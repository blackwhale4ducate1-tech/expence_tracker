import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Alert,
  RefreshControl,
  ActivityIndicator
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useTheme } from '@react-navigation/native';

import DatabaseService from '../services/DatabaseService';
import WebSocketService from '../services/WebSocketService';
import { BASE_URL } from '../env';
import ChatList from '../components/chat/ChatList';

const NewHome = ({ navigation }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { colors, dark } = useTheme();

  useEffect(() => {
    initializeApp();
    setupWebSocketListeners();

    return () => {
      // Cleanup
      WebSocketService.off('connection_status', handleConnectionStatus);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Set user as online when screen is focused
      WebSocketService.setOnlineStatus(true);
      
      return () => {
        // Set user as offline when screen is unfocused
        WebSocketService.setOnlineStatus(false);
      };
    }, [])
  );

  const initializeApp = async () => {
    try {
      setIsLoading(true);
      
      // Get current user info
      const userString = await AsyncStorage.getItem('userInfo');
      const userId = await AsyncStorage.getItem('userId');
      
      if (!userString || !userId) {
        // Redirect to login if no user info
        navigation.replace('Login');
        return;
      }

      const user = JSON.parse(userString);
      setCurrentUser(user);

      // Initialize database
      await DatabaseService.initDatabase();

      // Connect to WebSocket
      await connectWebSocket();

    } catch (error) {
      console.error('Error initializing app:', error);
      Alert.alert('Error', 'Failed to initialize app. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const connectWebSocket = async () => {
    try {
      // Connect to backend Socket.IO server
      await WebSocketService.connect(BASE_URL);
      console.log('WebSocket connected successfully');
    } catch (error) {
      console.error('WebSocket connection failed:', error);
      Alert.alert(
        'Connection Error',
        'Failed to connect to server. Some features may not work properly.',
        [
          { text: 'Retry', onPress: connectWebSocket },
          { text: 'Continue Offline', style: 'cancel' }
        ]
      );
    }
  };

  const setupWebSocketListeners = () => {
    WebSocketService.on('connection_status', handleConnectionStatus);
  };

  const handleConnectionStatus = (status) => {
    setConnectionStatus(status.status);
    
    if (status.status === 'connected') {
      console.log('Connected to server');
    } else if (status.status === 'disconnected') {
      console.log('Disconnected from server');
    } else if (status.status === 'reconnecting') {
      console.log(`Reconnecting... Attempt ${status.attempt}`);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Refresh data
      if (connectionStatus === 'disconnected') {
        await connectWebSocket();
      }
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  }, [connectionStatus]);

  const handleNewChat = () => {
    // Navigate to contact selection or new chat screen
    Alert.alert(
      'New Chat',
      'Choose an option',
      [
        { text: 'New Contact', onPress: () => navigation.navigate('NewContact') },
        { text: 'New Group', onPress: () => navigation.navigate('NewGroup') },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const handleSearch = () => {
    navigation.navigate('SearchUsers');
  };

  const handleSettings = () => {
    navigation.navigate('Profile');
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              // Disconnect WebSocket
              WebSocketService.disconnect();
              
              // Clear stored data
              await AsyncStorage.multiRemove(['userInfo', 'userId', 'authToken']);
              
              // Close database
              await DatabaseService.closeDatabase();
              
              // Navigate to login
              navigation.replace('Login');
            } catch (error) {
              console.error('Error during logout:', error);
            }
          }
        }
      ]
    );
  };

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connected':
        return '#4CD964';
      case 'connecting':
      case 'reconnecting':
        return '#FF9500';
      case 'disconnected':
      case 'error':
        return '#FF3B30';
      default:
        return '#8E8E93';
    }
  };

  const getConnectionStatusText = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'Online';
      case 'connecting':
        return 'Connecting...';
      case 'reconnecting':
        return 'Reconnecting...';
      case 'disconnected':
        return 'Offline';
      case 'error':
        return 'Connection Error';
      default:
        return 'Unknown';
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} backgroundColor={colors.primary} />
      
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Spendly</Text>
          <View style={styles.connectionStatus}>
            <View 
              style={[
                styles.connectionDot, 
                { backgroundColor: getConnectionStatusColor() }
              ]} 
            />
            <Text style={styles.connectionText}>
              {getConnectionStatusText()}
            </Text>
          </View>
        </View>
        
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerButton} onPress={handleSearch}>
            <Icon name="search" size={24} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.headerButton} onPress={handleSettings}>
            <Icon name="settings" size={24} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.headerButton} onPress={handleLogout}>
            <Icon name="logout" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Chat List */}
      <View style={styles.chatListContainer}>
        <ChatList 
          navigation={navigation} 
          currentUserId={currentUser?.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      </View>

      {/* Floating Action Button */}
      <TouchableOpacity style={[styles.fab, { backgroundColor: colors.primary }]} onPress={handleNewChat}>
        <Icon name="chat" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Connection Status Banner */}
      {connectionStatus === 'disconnected' && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>
            You're offline. Messages will be sent when connection is restored.
          </Text>
          <TouchableOpacity onPress={connectWebSocket}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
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
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#8E8E93',
  },
  header: {
    backgroundColor: '#075E54',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 44, // Account for status bar
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  connectionText: {
    fontSize: 12,
    color: '#B8E6B8',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginLeft: 8,
  },
  chatListContainer: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#25D366',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  offlineBanner: {
    position: 'absolute',
    top: 88, // Below header
    left: 0,
    right: 0,
    backgroundColor: '#FF3B30',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  offlineBannerText: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
  },
  retryText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});

export default NewHome;
