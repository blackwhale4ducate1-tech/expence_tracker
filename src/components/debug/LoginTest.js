import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { debugAuth } from '../../utils/debugAuth';

const LoginTest = () => {
  const [email, setEmail] = useState('demo@example.com');
  const [password, setPassword] = useState('Demo@123');
  const [isLoading, setIsLoading] = useState(false);

  const handleTest = async (testFunction, testName) => {
    setIsLoading(true);
    try {
      console.log(`🧪 Running ${testName}...`);
      const result = await testFunction();
      Alert.alert(
        testName,
        result.success ? 'Success!' : `Failed: ${result.error}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>🔧 Auth Debug Panel</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Login Credentials</Text>
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Test Actions</Text>
        
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={() => handleTest(() => debugAuth.testLogin(email, password), 'Test Login')}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>🔐 Test Login</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.infoButton]}
          onPress={() => handleTest(() => debugAuth.checkAuthState(), 'Check Auth State')}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>📊 Check Auth State</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.successButton]}
          onPress={() => handleTest(() => debugAuth.createDemoUser(), 'Create Demo User')}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>👤 Create Demo User</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.warningButton]}
          onPress={() => handleTest(() => debugAuth.resetAuth(), 'Reset Auth')}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>🧹 Reset Auth</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Instructions</Text>
        <Text style={styles.instruction}>
          1. First, create the demo user{'\n'}
          2. Then test login with demo credentials{'\n'}
          3. Check auth state to verify{'\n'}
          4. Use reset if you need to start over
        </Text>
      </View>

      <Text style={styles.note}>
        Check the console logs for detailed debug information.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  section: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  button: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  infoButton: {
    backgroundColor: '#17A2B8',
  },
  successButton: {
    backgroundColor: '#28A745',
  },
  warningButton: {
    backgroundColor: '#FFC107',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  instruction: {
    fontSize: 14,
    lineHeight: 20,
    color: '#666',
  },
  note: {
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
    marginTop: 20,
    fontStyle: 'italic',
  },
});

export default LoginTest;
