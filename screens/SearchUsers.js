import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../env';

export default function SearchUsers({ navigation }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem('userId').then(setUserId).catch(() => {});
  }, []);

  const search = async (text) => {
    setQuery(text);
    if (!text || text.trim().length === 0) {
      setResults([]);
      return;
    }
    try {
      setLoading(true);
      const resp = await axios.get(`${BASE_URL}/api/users/search`, {
        params: { q: text.trim(), excludeUserId: userId || undefined }
      });
      setResults(resp.data.users || []);
    } catch (e) {
      console.error('Search error', e?.response?.data || e.message);
      Alert.alert('Error', e?.response?.data?.message || 'Failed to search users');
    } finally {
      setLoading(false);
    }
  };

  const startChat = (user) => {
    navigation.navigate('ConversationScreen', {
      conversationId: user.userId,
      conversationName: user.username || user.phoneNumber,
      conversationType: 'private',
      contactAvatar: user.avatarUrl || null,
    });
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.item} onPress={() => startChat(item)}>
      <View style={styles.avatar} />
      <View style={styles.info}>
        <Text style={styles.name}>{item.username || 'Unknown'}</Text>
        <Text style={styles.sub}>{item.phoneNumber}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder="Search by username or phone number"
        value={query}
        onChangeText={search}
        autoFocus
      />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 16 }} />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.userId || String(item.id)}
          renderItem={renderItem}
          ListEmptyComponent={<Text style={styles.empty}>No users found</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#ddd', marginRight: 12 },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: '600' },
  sub: { color: '#666', marginTop: 2 },
  empty: { textAlign: 'center', marginTop: 24, color: '#999' },
});
