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
import skillsService from '../../services/SkillsService';
import { format } from 'date-fns';

const SkillsListScreen = ({ navigation }) => {
  const [skills, setSkills] = useState([]);
  const [filteredSkills, setFilteredSkills] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [statistics, setStatistics] = useState({
    totalSkills: 0,
    activeSkills: 0,
    totalPracticeTime: 0,
    longestStreak: 0,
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
    skillCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginVertical: spacing.sm,
      ...getShadowStyle('small'),
    },
    skillHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginBottom: spacing.md,
    },
    skillIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
    },
    skillContent: {
      flex: 1,
    },
    skillName: {
      ...typography.subtitle1,
      color: colors.onSurface,
      marginBottom: spacing.xs,
    },
    skillCategory: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      backgroundColor: colors.surfaceVariant,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: 12,
      alignSelf: 'flex-start',
      marginBottom: spacing.sm,
    },
    skillDescription: {
      ...typography.body2,
      color: colors.onSurfaceVariant,
      marginBottom: spacing.sm,
    },
    skillStats: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: spacing.sm,
    },
    skillStatItem: {
      alignItems: 'center',
    },
    skillStatValue: {
      ...typography.subtitle2,
      color: colors.onSurface,
      fontWeight: 'bold',
    },
    skillStatLabel: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      marginTop: spacing.xs,
    },
    levelProgress: {
      marginTop: spacing.sm,
    },
    levelText: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      marginBottom: spacing.xs,
    },
    progressBar: {
      height: 6,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 3,
    },
    progressFill: {
      height: '100%',
      borderRadius: 3,
    },
    streakBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.warning + '20',
      borderRadius: 12,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      marginTop: spacing.sm,
    },
    streakText: {
      ...typography.caption,
      color: colors.warning,
      marginLeft: spacing.xs,
      fontWeight: 'bold',
    },
    skillActions: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    actionButton: {
      padding: spacing.xs,
      marginLeft: spacing.xs,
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
  }));

  // Load skills when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadSkills();
    }, [])
  );

  // Filter skills when search query or category changes
  useEffect(() => {
    filterSkills();
  }, [skills, searchQuery, selectedCategory]);

  const loadSkills = async () => {
    try {
      console.log('Loading skills...');
      setIsLoading(true);
      
      const [skillsResult, statsResult] = await Promise.all([
        skillsService.getAllSkills(),
        skillsService.getSkillsStatistics()
      ]);

      if (skillsResult.success) {
        console.log(`Loaded ${skillsResult.skills.length} skills`);
        setSkills(skillsResult.skills);
      } else {
        console.error('Failed to load skills:', skillsResult.error);
        Alert.alert('Error', 'Failed to load skills: ' + skillsResult.error);
        setSkills([]);
      }

      if (statsResult.success) {
        setStatistics(statsResult.statistics);
      }
    } catch (error) {
      console.error('Error loading skills:', error);
      Alert.alert('Error', 'Failed to load skills');
      setSkills([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filterSkills = () => {
    let filtered = [...skills];

    // Filter by category
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(skill => skill.category === selectedCategory);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(skill =>
        skill.name.toLowerCase().includes(query) ||
        skill.category.toLowerCase().includes(query) ||
        skill.description.toLowerCase().includes(query)
      );
    }

    setFilteredSkills(filtered);
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadSkills();
    setIsRefreshing(false);
  };

  const handleDeleteSkill = (skill) => {
    Alert.alert(
      'Delete Skill',
      `Are you sure you want to delete "${skill.name}"? This will also delete all practice logs for this skill.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await skillsService.deleteSkill(skill.id);
              if (result.success) {
                Alert.alert('Success', 'Skill deleted successfully');
                await loadSkills(); // Reload the list
              } else {
                Alert.alert('Error', result.error);
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete skill');
            }
          }
        }
      ]
    );
  };

  const handleEditSkill = (skill) => {
    navigation.navigate('EditSkill', { skillId: skill.id });
  };

  const handleAddPractice = (skill) => {
    navigation.navigate('AddPracticeLog', { skillId: skill.id, skillName: skill.name });
  };

  const handleViewSkillDetail = (skill) => {
    navigation.navigate('SkillDetail', { skillId: skill.id });
  };

  const formatTime = (minutes) => {
    if (minutes < 60) {
      return `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    try {
      return format(new Date(dateString), 'MMM d');
    } catch (error) {
      return dateString;
    }
  };

  const getLevelProgress = (currentLevel, targetLevel) => {
    const levels = ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Master'];
    const currentIndex = levels.indexOf(currentLevel);
    const targetIndex = levels.indexOf(targetLevel);
    
    if (currentIndex === -1 || targetIndex === -1) return 0;
    
    return Math.min((currentIndex / Math.max(targetIndex, 1)) * 100, 100);
  };

  const getSkillIcon = (category) => {
    const icons = {
      'Programming': 'code',
      'Music': 'music-note',
      'Art': 'palette',
      'Sports': 'sports',
      'Language': 'translate',
      'Cooking': 'restaurant',
      'Writing': 'edit',
      'Photography': 'camera-alt',
      'Other': 'star',
    };
    return icons[category] || 'star';
  };

  const renderSkillItem = ({ item }) => {
    const levelProgress = getLevelProgress(item.currentLevel, item.targetLevel);
    
    return (
      <TouchableOpacity
        style={styles.skillCard}
        onPress={() => handleViewSkillDetail(item)}
        activeOpacity={0.7}
      >
        <View style={styles.skillHeader}>
          <View style={[
            styles.skillIcon,
            { backgroundColor: item.color + '20' }
          ]}>
            <Icon
              name={getSkillIcon(item.category)}
              size={24}
              color={item.color}
            />
          </View>
          
          <View style={styles.skillContent}>
            <Text style={styles.skillName} numberOfLines={1}>
              {item.name}
            </Text>
            
            <Text style={styles.skillCategory}>{item.category}</Text>
            
            {item.description && (
              <Text style={styles.skillDescription} numberOfLines={2}>
                {item.description}
              </Text>
            )}
          </View>
          
          <View style={styles.skillActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleAddPractice(item)}
            >
              <Icon name="add-circle" size={20} color={colors.primary} />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleEditSkill(item)}
            >
              <Icon name="edit" size={18} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleDeleteSkill(item)}
            >
              <Icon name="delete" size={18} color={colors.error} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.skillStats}>
          <View style={styles.skillStatItem}>
            <Text style={styles.skillStatValue}>{formatTime(item.totalPracticeTime)}</Text>
            <Text style={styles.skillStatLabel}>Total Time</Text>
          </View>
          
          <View style={styles.skillStatItem}>
            <Text style={styles.skillStatValue}>{item.totalSessions}</Text>
            <Text style={styles.skillStatLabel}>Sessions</Text>
          </View>
          
          <View style={styles.skillStatItem}>
            <Text style={styles.skillStatValue}>{formatDate(item.lastPracticeDate)}</Text>
            <Text style={styles.skillStatLabel}>Last Practice</Text>
          </View>
        </View>

        {/* Level Progress */}
        <View style={styles.levelProgress}>
          <Text style={styles.levelText}>
            {item.currentLevel} → {item.targetLevel}
          </Text>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill,
                { 
                  width: `${levelProgress}%`,
                  backgroundColor: item.color
                }
              ]} 
            />
          </View>
        </View>

        {/* Streak Badge */}
        {item.currentStreak > 0 && (
          <View style={styles.streakBadge}>
            <Icon name="local-fire-department" size={16} color={colors.warning} />
            <Text style={styles.streakText}>
              {item.currentStreak} day streak
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon
        name="psychology"
        size={80}
        color={colors.onSurfaceVariant}
        style={styles.emptyStateIcon}
      />
      <Text style={styles.emptyStateTitle}>Nothing is added yet</Text>
      <Text style={styles.emptyStateText}>
        Start your learning journey by adding your first skill to track and improve.
      </Text>
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate('AddSkill')}
      >
        <Text style={styles.addButtonText}>Add Your First Skill</Text>
      </TouchableOpacity>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>My Skills</Text>
      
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
          placeholder="Search skills..."
          placeholderTextColor={colors.placeholder}
        />
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{statistics.totalSkills}</Text>
          <Text style={styles.statLabel}>Total Skills</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{formatTime(statistics.totalPracticeTime)}</Text>
          <Text style={styles.statLabel}>Practice Time</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{statistics.longestStreak}</Text>
          <Text style={styles.statLabel}>Best Streak</Text>
        </View>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading your skills...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {skills.length > 0 && renderHeader()}
      
      <View style={styles.listContainer}>
        <FlatList
          data={filteredSkills}
          renderItem={renderSkillItem}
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
          contentContainerStyle={filteredSkills.length === 0 ? { flex: 1 } : null}
        />
      </View>

      {skills.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('AddSkill')}
          activeOpacity={0.8}
        >
          <Icon name="add" size={28} color={colors.onPrimary} />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

export default SkillsListScreen;
