// import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
// import React, { useState } from 'react';
// import { Picker } from '@react-native-picker/picker';
// import axios from 'axios';
// import { useNavigation, useRoute } from '@react-navigation/native';
// import { BASE_URL } from '../env';

// export default function RoleChoose() {
//   const navigation = useNavigation();
//   const route = useRoute(); 
//   const { userId } = route.params; 
//   console.log('user', route.params);
  


//   const [selectedRole, setSelectedRole] = useState('');
//   const [isLoading, setIsLoading] = useState(false);

//   const handlePost = async () => {
//     if (!selectedRole) {
//       Alert.alert('Error', 'Please select a role before submitting.');
//       return;
//     }

//     setIsLoading(true);

//     try {
//       const response = await axios.post(`${BASE_URL}/api/create/role`, { userId: userId, role: selectedRole });
//       Alert.alert('Success', 'Role submitted successfully!');
//       console.log('Response values:', response.data);

//       navigation.navigate('Home');
      

//     } catch (error) {
//       console.error('Error submitting role:', error);
//       Alert.alert('Error', 'Failed to submit role. Please try again.');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   return (
//     <View style={styles.container}>
//       <Text style={styles.title}>Choose Your Role</Text>
//       <View style={styles.pickerContainer}>
//         <Picker
//           selectedValue={selectedRole}
//           onValueChange={(itemValue) => setSelectedRole(itemValue)}
//           style={styles.picker}
//         >
//           <Picker.Item label="Select a role" value="" />
//           <Picker.Item label="Male" value="Male" />
//           <Picker.Item label="Female" value="Female" />
//         </Picker>
//       </View>
//       <TouchableOpacity style={styles.button} onPress={handlePost}>
//         <Text style={styles.buttonText}>
//           {isLoading ? 'Submitting...' : 'Submit'}
//         </Text>
//       </TouchableOpacity>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 20,
//     backgroundColor: '#fff',
//   },
//   title: {
//     fontSize: 24,
//     fontWeight: 'bold',
//     marginBottom: 20,
//     color: '#333',
//   },
//   pickerContainer: {
//     width: '100%',
//     borderWidth: 1,
//     borderColor: '#ccc',
//     borderRadius: 8,
//     overflow: 'hidden',
//     marginBottom: 20,
//     backgroundColor: '#fff',
//     color: '#000',
//   },
//   picker: {
//     width: '100%',
//     height: 50,
//   },
//   button: {
//     backgroundColor: '#007bff',
//     padding: 10,
//     borderRadius: 8,
//     alignItems: 'center',
//     width: '100%',
//   },
//   buttonText: {
//     color: '#fff',
//     fontSize: 18,
//     fontWeight: 'bold',
//   },
// });

import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import React, { useState, useEffect } from 'react';
import { Picker } from '@react-native-picker/picker';
import axios from 'axios';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BASE_URL } from '../env';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function RoleChoose() {
  const navigation = useNavigation();
  const route = useRoute(); // Access navigation parameters
  const { userId } = route.params; // Extract the registered user's ID from params

  const [selectedRole, setSelectedRole] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userData, setUserData] = useState(null);

  // Fetch user data when component mounts
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const response = await axios.get(`${BASE_URL}/api/user/login`);
        if (response.data && response.data.user) {
          const currentUser = response.data.user.find(user => user.id === userId);
          if (currentUser) {
            setUserData(currentUser);
          }
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();
  }, [userId]);

  const handlePost = async () => {
    if (!selectedRole) {
      Alert.alert('Error', 'Please select a role before submitting.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post(`${BASE_URL}/api/create/role`, { userId: userId, role: selectedRole });
      Alert.alert('Success', 'Role submitted successfully!');
      console.log('Response values:', response.data);

      // Store user data in AsyncStorage (similar to Login screen)
      if (userData) {
        // Create a user object similar to what's returned from login
        const userToStore = {
          id: userId,
          username: userData.username,
          phoneNumber: userData.phoneNumber
        };

        // Store user info in AsyncStorage
        await AsyncStorage.setItem('userInfo', JSON.stringify(userToStore));
        
        // You might want to generate and store a token too if your app requires it
        // For now, we'll just store a placeholder token
        await AsyncStorage.setItem('userToken', 'temp-token-after-registration');
      }

      navigation.navigate('Home');
    } catch (error) {
      console.error('Error submitting role:', error);
      Alert.alert('Error', 'Failed to submit role. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Choose Your Role</Text>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={selectedRole}
          onValueChange={(itemValue) => setSelectedRole(itemValue)}
          style={styles.picker}
        >
          <Picker.Item label="Select a role" value="" />
          <Picker.Item label="Male" value="Male" />
          <Picker.Item label="Female" value="Female" />
        </Picker>
      </View>
      <TouchableOpacity style={styles.button} onPress={handlePost}>
        <Text style={styles.buttonText}>
          {isLoading ? 'Submitting...' : 'Submit'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  pickerContainer: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 20,
    backgroundColor: '#fff',
    color: '#000',
  },
  picker: {
    width: '100%',
    height: 50,
  },
  button: {
    backgroundColor: '#007bff',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    width: '100%',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});