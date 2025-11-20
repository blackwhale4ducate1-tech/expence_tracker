import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import axios from 'axios';
import { BASE_URL } from '../env';

const Profile = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isCurrentUser, setIsCurrentUser] = useState(false);
  
  // Get the userId from route params if available
  const userId = route.params?.userId;

  useEffect(() => {
    const getUserData = async () => {
      try {
        setLoading(true);
        
        // If a userId is provided in the route params, fetch that user's data
        if (userId) {
          // First check if this is the current user
          const currentUserString = await AsyncStorage.getItem('userInfo');
          if (currentUserString) {
            const currentUser = JSON.parse(currentUserString);
            if (currentUser.id === userId) {
              setUserData(currentUser);
              setIsCurrentUser(true);
              setLoading(false);
              return;
            }
          }
          
          // Fetch the selected user's data from the API
          const userResponse = await axios.get(`${BASE_URL}/api/user/login`);
          if (userResponse.data?.user) {
            const selectedUser = userResponse.data.user.find(user => user.id === userId);
            if (selectedUser) {
              // Get role information for this user
              const roleResponse = await axios.get(`${BASE_URL}/api/role`);
              if (roleResponse.data?.role) {
                const userRole = roleResponse.data.role.find(role => role.userId === userId);
                if (userRole) {
                  selectedUser.role = userRole.role;
                }
              }
              
              setUserData(selectedUser);
              setIsCurrentUser(false);
            } else {
              console.error('User not found');
              navigation.goBack();
            }
          }
        } else {
          // No userId provided, show the current logged-in user's profile
          const userString = await AsyncStorage.getItem('userInfo');
          if (userString) {
            const user = JSON.parse(userString);
            setUserData(user);
            setIsCurrentUser(true);
          } else {
            // No logged-in user, redirect to login
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
            return;
          }
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };

    getUserData();
  }, [userId, navigation]);

  const handleLogout = async () => {
    try {
      // Clear user data from AsyncStorage
      await AsyncStorage.removeItem('userToken');
      await AsyncStorage.removeItem('userInfo');
      
      // Navigate to Login screen
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2b70f2" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.profileHeader}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>
            {userData?.username ? userData.username.charAt(0).toUpperCase() : '?'}
          </Text>
        </View>
        <Text style={styles.username}>{userData?.username || 'User'}</Text>
        {userData?.role && (
          <View style={styles.roleContainer}>
            <Text style={styles.roleText}>{userData.role}</Text>
          </View>
        )}
      </View>

      <View style={styles.infoContainer}>
        <View style={styles.infoItem}>
          <Text style={styles.infoLabel}>Username</Text>
          <Text style={styles.infoValue}>{userData?.username || 'Not available'}</Text>
        </View>
        
        <View style={styles.infoItem}>
          <Text style={styles.infoLabel}>Phone Number</Text>
          <Text style={styles.infoValue}>{userData?.phoneNumber || 'Not available'}</Text>
        </View>
        
        <View style={styles.infoItem}>
          <Text style={styles.infoLabel}>User ID</Text>
          <Text style={styles.infoValue}>{userData?.id || 'Not available'}</Text>
        </View>
      </View>

      {isCurrentUser && (
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    fontSize: 16,
    color: '#2b70f2',
    fontWeight: '600',
  },
  profileHeader: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e4e8',
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#2b70f2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  avatarText: {
    color: '#fff',
    fontSize: 40,
    fontWeight: 'bold',
  },
  username: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  roleContainer: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#e6f0ff',
    borderRadius: 16,
  },
  roleText: {
    color: '#2b70f2',
    fontWeight: '600',
  },
  infoContainer: {
    backgroundColor: '#fff',
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e1e4e8',
  },
  infoItem: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e1e4e8',
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  logoutButton: {
    marginTop: 30,
    marginHorizontal: 20,
    marginBottom: 30,
    backgroundColor: '#dc3545',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default Profile;
