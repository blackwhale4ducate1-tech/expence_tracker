import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';
import notesService from '../../services/NotesService';
import { format } from 'date-fns';

const NotesListScreen = ({ navigation }) => {
  const [notes, setNotes] = useState([]);
  const [filteredNotes, setFilteredNotes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [statistics, setStatistics] = useState({
    totalNotes: 0,
    pinnedNotes: 0,
    archivedNotes: 0,
  });

  const { colors, typography, spacing, createStyles, getShadowStyle } = useTheme();

  const styles = createStyles(({ colors, typography, spacing }) => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
    },
    loadingText: {
      ...typography.body1,
      color: colors.onSurfaceVariant,
      marginTop: spacing.md,
    },
    header: {
      backgroundColor: colors.surface,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      ...getShadowStyle('small'),
    },
    headerTitle: {
      ...typography.h6,
      color: colors.onSurface,
      marginBottom: spacing.sm,
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.inputBackground,
      borderRadius: 12,
      paddingHorizontal: spacing.md,
      marginBottom: spacing.md,
    },
    searchIcon: {
      marginRight: spacing.sm,
    },
    searchInput: {
      flex: 1,
      ...typography.input,
      color: colors.onBackground,
      paddingVertical: spacing.md,
    },
    statsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    statItem: {
      alignItems: 'center',
    },
    statValue: {
      ...typography.subtitle1,
      color: colors.primary,
      fontWeight: 'bold',
    },
    statLabel: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      marginTop: spacing.xs,
    },
    listContainer: {
      flex: 1,
      paddingHorizontal: spacing.lg,
    },
    noteCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginVertical: spacing.sm,
      ...getShadowStyle('small'),
    },
    noteHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: spacing.sm,
    },
    noteTitle: {
      ...typography.subtitle1,
      color: colors.onSurface,
      flex: 1,
      marginRight: spacing.md,
    },
    noteActions: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    actionButton: {
      padding: spacing.xs,
      marginLeft: spacing.xs,
    },
    noteContent: {
      ...typography.body2,
      color: colors.onSurfaceVariant,
      marginBottom: spacing.sm,
      lineHeight: 20,
    },
    noteFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    noteCategory: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      backgroundColor: colors.surfaceVariant,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: 12,
    },
    noteDate: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
    },
    emptyStateIcon: {
      marginBottom: spacing.lg,
    },
    emptyStateTitle: {
      ...typography.h6,
      color: colors.onBackground,
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
    emptyStateText: {
      ...typography.body1,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 24,
      marginBottom: spacing.xl,
    },
    addButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
      ...getShadowStyle('small'),
    },
    addButtonText: {
      ...typography.button,
      color: colors.onPrimary,
    },
    fab: {
      position: 'absolute',
      bottom: spacing.xl,
      right: spacing.xl,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      ...getShadowStyle('large'),
    },
    pinnedIndicator: {
      position: 'absolute',
      top: spacing.sm,
      right: spacing.sm,
      backgroundColor: colors.warning,
      borderRadius: 8,
      padding: spacing.xs,
    },
  }));

  // Load notes when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [])
  );

  // Filter notes when search query or category changes
  useEffect(() => {
    filterNotes();
  }, [notes, searchQuery, selectedCategory]);

  const loadNotes = async () => {
    try {
      console.log('Loading notes...');
      setIsLoading(true);
      
      const [notesResult, statsResult] = await Promise.all([
        notesService.getAllNotes(),
        notesService.getNotesStatistics()
      ]);

      if (notesResult.success) {
        console.log(`Loaded ${notesResult.notes.length} notes`);
        setNotes(notesResult.notes);
      } else {
        console.error('Failed to load notes:', notesResult.error);
        Alert.alert('Error', 'Failed to load notes: ' + notesResult.error);
        setNotes([]);
      }

      if (statsResult.success) {
        setStatistics(statsResult.statistics);
      }
    } catch (error) {
      console.error('Error loading notes:', error);
      Alert.alert('Error', 'Failed to load notes');
      setNotes([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filterNotes = () => {
    let filtered = [...notes];

    // Filter by category
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(note => note.category === selectedCategory);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(note =>
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query) ||
        note.category.toLowerCase().includes(query)
      );
    }

    // Show pinned notes first
    filtered.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });

    setFilteredNotes(filtered);
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadNotes();
    setIsRefreshing(false);
  };

  const handleDeleteNote = (note) => {
    Alert.alert(
      'Delete Note',
      `Are you sure you want to delete "${note.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await notesService.deleteNote(note.id);
              if (result.success) {
                Alert.alert('Success', 'Note deleted successfully');
                await loadNotes(); // Reload the list
              } else {
                Alert.alert('Error', result.error);
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete note');
            }
          }
        }
      ]
    );
  };

  const handleTogglePin = async (note) => {
    try {
      const result = await notesService.togglePin(note.id);
      if (result.success) {
        await loadNotes(); // Reload the list
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update note');
    }
  };

  const handleEditNote = (note) => {
    navigation.navigate('NoteDetail', { noteId: note.id, mode: 'edit' });
  };

  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'MMM d, yyyy');
    } catch (error) {
      return dateString;
    }
  };

  const truncateContent = (content, maxLength = 150) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  const renderNoteItem = ({ item }) => (
    <TouchableOpacity
      style={styles.noteCard}
      onPress={() => handleEditNote(item)}
      activeOpacity={0.7}
    >
      {item.isPinned && (
        <View style={styles.pinnedIndicator}>
          <Icon name="push-pin" size={12} color={colors.onPrimary} />
        </View>
      )}
      
      <View style={styles.noteHeader}>
        <Text style={styles.noteTitle} numberOfLines={2}>
          {item.title}
        </Text>
        
        <View style={styles.noteActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleTogglePin(item)}
          >
            <Icon
              name={item.isPinned ? 'push-pin' : 'push-pin'}
              size={18}
              color={item.isPinned ? colors.warning : colors.onSurfaceVariant}
            />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDeleteNote(item)}
          >
            <Icon name="delete" size={18} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>
      
      <Text style={styles.noteContent} numberOfLines={3}>
        {truncateContent(item.content)}
      </Text>
      
      <View style={styles.noteFooter}>
        <Text style={styles.noteCategory}>{item.category}</Text>
        <Text style={styles.noteDate}>{formatDate(item.updatedAt)}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon
        name="note"
        size={80}
        color={colors.onSurfaceVariant}
        style={styles.emptyStateIcon}
      />
      <Text style={styles.emptyStateTitle}>Nothing is added yet</Text>
      <Text style={styles.emptyStateText}>
        Start capturing your thoughts, ideas, and memories by creating your first note.
      </Text>
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate('AddNote')}
      >
        <Text style={styles.addButtonText}>Add Your First Note</Text>
      </TouchableOpacity>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>My Notes</Text>
      
      <View style={styles.searchContainer}>
        <Icon
          name="search"
          size={20}
          color={colors.onSurfaceVariant}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search notes..."
          placeholderTextColor={colors.placeholder}
        />
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{statistics.totalNotes}</Text>
          <Text style={styles.statLabel}>Total Notes</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{statistics.pinnedNotes}</Text>
          <Text style={styles.statLabel}>Pinned</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{statistics.archivedNotes}</Text>
          <Text style={styles.statLabel}>Archived</Text>
        </View>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading your notes...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {notes.length > 0 && renderHeader()}
      
      <View style={styles.listContainer}>
        <FlatList
          data={filteredNotes}
          renderItem={renderNoteItem}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={filteredNotes.length === 0 ? { flex: 1 } : null}
        />
      </View>

      {notes.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('AddNote')}
          activeOpacity={0.8}
        >
          <Icon name="add" size={28} color={colors.onPrimary} />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

export default NotesListScreen;
