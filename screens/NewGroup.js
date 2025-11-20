import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function NewGroup() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>NewGroup screen (placeholder)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 16 }
});
