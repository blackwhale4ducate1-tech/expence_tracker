import React from 'react';
import { View, StyleSheet } from 'react-native';
import LoginTest from './src/components/debug/LoginTest';

const TestLogin = () => {
  return (
    <View style={styles.container}>
      <LoginTest />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default TestLogin;
