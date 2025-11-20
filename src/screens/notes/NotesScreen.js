import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../../theme/theme';
import notesService from '../../services/NotesService';
import CustomModal from '../../components/CustomModal';

const { width } = Dimensions.get('window');

const NotesScreen = ({ navigation }) => {
  const [notes, setNotes] = useState([]);
  const [filteredNotes, setFilteredNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateFilter, setDateFilter] = useState('all'); // 'today', 'week', 'month', 'all'
  const [modalConfig, setModalConfig] = useState({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  
  const { user, refreshDashboard, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  useEffect(() => {
    loadNotes();
  }, []);

  useEffect(() => {
    filterNotes();
  }, [notes, searchQuery, selectedDate, dateFilter]);

  const loadNotes = async () => {
    try {
      if (!user) return;
      
      setLoading(true);
      const result = await notesService.getAllNotes();
      if (result.success) {
        setNotes(result.notes);
      } else {
        console.error('Error loading notes:', result.error);
        setNotes([]);
        Alert.alert('Error', 'Failed to load notes');
      }
    } catch (error) {
      console.error('Error loading notes:', error);
      setNotes([]);
      Alert.alert('Error', 'Failed to load notes');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadNotes();
    await refreshDashboard();
    setRefreshing(false);
  }, [refreshDashboard]);

  const filterNotes = () => {
    let filtered = notes;

    // Filter by date
    if (dateFilter !== 'all') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const selectedDateNormalized = new Date(selectedDate);
      selectedDateNormalized.setHours(0, 0, 0, 0);
      
      filtered = filtered.filter(note => {
        const noteDate = new Date(note.createdAt || note.date);
        noteDate.setHours(0, 0, 0, 0);
        
        switch (dateFilter) {
          case 'today':
            return noteDate.getTime() === today.getTime();
          case 'week':
            const weekStart = new Date(today);
            weekStart.setDate(today.getDate() - today.getDay());
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);
            weekEnd.setHours(23, 59, 59, 999);
            return noteDate >= weekStart && noteDate <= weekEnd;
          case 'month':
            const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
            const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            monthEnd.setHours(23, 59, 59, 999);
            return noteDate >= monthStart && noteDate <= monthEnd;
          case 'selected':
            // Filter by the specific selected date
            return noteDate.getTime() === selectedDateNormalized.getTime();
          default:
            return true;
        }
      });
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(note =>
        (note.content && note.content.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (note.title && note.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (note.category && note.category.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    setFilteredNotes(filtered);
  };

  const onDateChange = (event, date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
      setDateFilter('selected'); // Set filter to selected when user picks a specific date
    }
  };

  const showModal = (type, title, message, onConfirm = null, showCancel = false) => {
    setModalConfig({ visible: true, type, title, message, onConfirm, showCancel });
  };

  const hideModal = () => {
    setModalConfig({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  };

  const deleteNote = async (noteId) => {
    showModal(
      'confirm',
      'Delete Note',
      'Are you sure you want to delete this note? This action cannot be undone.',
      async () => {
        try {
          const result = await notesService.deleteNote(noteId);
          if (result.success) {
            await loadNotes();
            await refreshDashboard();
            showModal('success', 'Success', 'Note deleted successfully!');
          } else {
            showModal('error', 'Error', result.error || 'Failed to delete note');
          }
        } catch (error) {
          console.error('Error deleting note:', error);
          showModal('error', 'Error', 'Failed to delete note');
        }
      },
      true
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
      });
    }
  };

  const getPreviewText = (content) => {
    return content.length > 150 ? content.substring(0, 150) + '...' : content;
  };

  const NoteItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.noteItem, { backgroundColor: colors.surface }]}
      onPress={() => navigation.navigate('EditNote', { note: item })}
      activeOpacity={0.7}
    >
      <View style={styles.noteHeader}>
        <View style={styles.noteHeaderLeft}>
          <Text style={[styles.noteDate, { color: colors.primary }]}>
            {formatDate(item.createdAt)}
          </Text>
          <Text style={[styles.noteMood, { fontSize: 20 }]}>
            {item.mood || '😐'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => deleteNote(item.id)}
        >
          <Icon name="delete-outline" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>
      
      {item.title && (
        <Text style={[styles.noteTitle, { color: colors.onSurface }]}>
          {item.title}
        </Text>
      )}
      
      <Text style={[styles.noteContent, { color: colors.onSurface }]}>
        {getPreviewText(item.content)}
      </Text>
      
      <View style={styles.noteFooter}>
        <Text style={[styles.noteTimestamp, { color: colors.onSurfaceVariant }]}>
          {new Date(item.createdAt).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          })}
        </Text>
        {item.category && (
          <View style={styles.categoryBadge}>
            <Text style={[styles.categoryText, { color: colors.onSurfaceVariant }]}>
              {item.category}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const DateFilterChip = ({ filter, label, isSelected, onPress }) => (
    <TouchableOpacity
      style={[
        styles.filterChip,
        {
          backgroundColor: isSelected ? colors.primaryContainer : colors.surfaceVariant,
        },
      ]}
      onPress={onPress}
    >
      <Text style={[
        styles.filterText,
        {
          color: isSelected ? colors.onPrimaryContainer : colors.onSurfaceVariant,
          fontWeight: isSelected ? '600' : '400',
        },
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const EmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="note" size={64} color={colors.onSurfaceVariant} />
      <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
        No notes found
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.onSurfaceVariant }]}>
        {searchQuery || dateFilter !== 'all'
          ? 'Try adjusting your search or date filter'
          : 'Start writing your daily notes by tapping the + button'
        }
      </Text>
    </View>
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      backgroundColor: colors.surface,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      ...elevation.level1,
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    title: {
      ...typography.headlineSmall,
      color: colors.onSurface,
      fontWeight: '600',
    },
    addButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      paddingHorizontal: spacing.md,
    },
    searchInput: {
      flex: 1,
      ...typography.bodyMedium,
      color: colors.onSurface,
      paddingVertical: spacing.sm,
      marginLeft: spacing.sm,
    },
    content: {
      flex: 1,
    },
    noteItem: {
      marginHorizontal: spacing.lg,
      marginVertical: spacing.xs,
      borderRadius: 12,
      padding: spacing.md,
      ...elevation.level1,
    },
    noteHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    noteHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    noteDate: {
      ...typography.labelLarge,
      fontWeight: '600',
      marginRight: spacing.md,
    },
    noteMood: {
      marginLeft: spacing.sm,
    },
    deleteButton: {
      padding: spacing.xs,
    },
    noteTitle: {
      ...typography.titleMedium,
      fontWeight: '600',
      marginBottom: spacing.xs,
    },
    noteContent: {
      ...typography.bodyMedium,
      lineHeight: 20,
      marginBottom: spacing.sm,
    },
    noteFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    noteTimestamp: {
      ...typography.bodySmall,
    },
    linkedExpenses: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    linkedText: {
      ...typography.bodySmall,
      marginLeft: spacing.xs,
    },
    categoryBadge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: 12,
      backgroundColor: colors.surfaceVariant,
    },
    categoryText: {
      ...typography.bodySmall,
      fontWeight: '500',
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
    },
    emptyTitle: {
      ...typography.titleLarge,
      fontWeight: '600',
      marginTop: spacing.lg,
      marginBottom: spacing.sm,
    },
    emptySubtitle: {
      ...typography.bodyMedium,
      textAlign: 'center',
      lineHeight: 20,
    },
    filterChip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 16,
      marginRight: spacing.sm,
    },
    filterText: {
      ...typography.labelMedium,
    },
    filtersContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.sm,
    },
    datePickerButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 8,
      marginLeft: spacing.sm,
    },
    datePickerText: {
      ...typography.labelMedium,
      color: colors.onPrimaryContainer,
      marginLeft: spacing.xs,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Notes</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddNote')}
          >
            <Icon name="add" size={24} color={colors.onPrimary} />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Icon name="search" size={20} color={colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search notes..."
            placeholderTextColor={colors.onSurfaceVariant}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="clear" size={20} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Date Filters */}
        <View style={styles.filtersContainer}>
          <FlatList
            data={[
              { key: 'today', label: 'Today' },
              { key: 'week', label: 'This Week' },
              { key: 'month', label: 'This Month' },
              { key: 'all', label: 'All Time' },
            ]}
            renderItem={({ item }) => (
              <DateFilterChip
                filter={item.key}
                label={item.label}
                isSelected={dateFilter === item.key}
                onPress={() => setDateFilter(item.key)}
              />
            )}
            keyExtractor={(item) => item.key}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: spacing.sm }}
          />
          <TouchableOpacity
            style={[
              styles.datePickerButton,
              dateFilter === 'selected' && { backgroundColor: colors.primary }
            ]}
            onPress={() => setShowDatePicker(true)}
          >
            <Icon 
              name="calendar-today" 
              size={16} 
              color={dateFilter === 'selected' ? colors.onPrimary : colors.onPrimaryContainer} 
            />
            <Text style={[
              styles.datePickerText,
              { color: dateFilter === 'selected' ? colors.onPrimary : colors.onPrimaryContainer }
            ]}>
              {selectedDate.toLocaleDateString()}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Notes List */}
      <View style={styles.content}>
        {loading ? (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
              Loading notes...
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredNotes}
            renderItem={({ item }) => <NoteItem item={item} />}
            keyExtractor={(item) => item.id.toString()}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={
              filteredNotes.length === 0 ? { flex: 1 } : { paddingVertical: spacing.md }
            }
            ListEmptyComponent={EmptyState}
          />
        )}
      </View>

      {/* Date Picker Modal */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}
      
      {/* Custom Modal */}
      <CustomModal
        visible={modalConfig.visible}
        type={modalConfig.type}
        title={modalConfig.title}
        message={modalConfig.message}
        onClose={hideModal}
        onConfirm={modalConfig.onConfirm}
        showCancel={modalConfig.showCancel}
      />
    </SafeAreaView>
  );
};

export default NotesScreen;
