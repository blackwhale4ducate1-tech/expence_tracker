import AsyncStorage from '@react-native-async-storage/async-storage';

const SKILLS_STORAGE_KEY = '@expense_tracker_skills';
const PRACTICE_LOGS_STORAGE_KEY = '@expense_tracker_practice_logs';

class SkillsService {
  constructor() {
    this.skills = [];
    this.practiceLogs = [];
  }

  // Generate unique ID
  generateId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  // Load all skills from AsyncStorage
  async loadSkills() {
    try {
      console.log('Loading skills from AsyncStorage...');
      const storedSkills = await AsyncStorage.getItem(SKILLS_STORAGE_KEY);
      
      if (storedSkills !== null) {
        const parsedSkills = JSON.parse(storedSkills);
        this.skills = Array.isArray(parsedSkills) ? parsedSkills : [];
        console.log(`Loaded ${this.skills.length} skills from storage`);
      } else {
        console.log('No skills found in storage, initializing empty array');
        this.skills = [];
      }
      
      return {
        success: true,
        skills: this.skills
      };
    } catch (error) {
      console.error('Error loading skills:', error);
      this.skills = [];
      return {
        success: false,
        error: error.message,
        skills: []
      };
    }
  }

  // Load all practice logs from AsyncStorage
  async loadPracticeLogs() {
    try {
      console.log('Loading practice logs from AsyncStorage...');
      const storedLogs = await AsyncStorage.getItem(PRACTICE_LOGS_STORAGE_KEY);
      
      if (storedLogs !== null) {
        const parsedLogs = JSON.parse(storedLogs);
        this.practiceLogs = Array.isArray(parsedLogs) ? parsedLogs : [];
        console.log(`Loaded ${this.practiceLogs.length} practice logs from storage`);
      } else {
        console.log('No practice logs found in storage, initializing empty array');
        this.practiceLogs = [];
      }
      
      return {
        success: true,
        practiceLogs: this.practiceLogs
      };
    } catch (error) {
      console.error('Error loading practice logs:', error);
      this.practiceLogs = [];
      return {
        success: false,
        error: error.message,
        practiceLogs: []
      };
    }
  }

  // Save skills to AsyncStorage
  async saveSkills() {
    try {
      console.log(`Saving ${this.skills.length} skills to AsyncStorage...`);
      await AsyncStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(this.skills));
      console.log('Skills saved successfully');
      return { success: true };
    } catch (error) {
      console.error('Error saving skills:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Save practice logs to AsyncStorage
  async savePracticeLogs() {
    try {
      console.log(`Saving ${this.practiceLogs.length} practice logs to AsyncStorage...`);
      await AsyncStorage.setItem(PRACTICE_LOGS_STORAGE_KEY, JSON.stringify(this.practiceLogs));
      console.log('Practice logs saved successfully');
      return { success: true };
    } catch (error) {
      console.error('Error saving practice logs:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get all skills
  async getAllSkills() {
    try {
      await this.loadSkills();
      await this.loadPracticeLogs();
      
      // Calculate practice statistics for each skill
      const skillsWithStats = this.skills.map(skill => {
        const skillLogs = this.practiceLogs.filter(log => log.skillId === skill.id);
        const totalPracticeTime = skillLogs.reduce((sum, log) => sum + (log.duration || 0), 0);
        const totalSessions = skillLogs.length;
        const lastPracticeDate = skillLogs.length > 0 
          ? skillLogs.sort((a, b) => new Date(b.date) - new Date(a.date))[0].date 
          : null;
        
        // Calculate current streak
        const currentStreak = this.calculateStreak(skill.id);
        
        return {
          ...skill,
          totalPracticeTime,
          totalSessions,
          lastPracticeDate,
          currentStreak
        };
      });
      
      // Sort by last practice date (most recent first)
      const sortedSkills = skillsWithStats.sort((a, b) => {
        if (!a.lastPracticeDate && !b.lastPracticeDate) return 0;
        if (!a.lastPracticeDate) return 1;
        if (!b.lastPracticeDate) return -1;
        return new Date(b.lastPracticeDate) - new Date(a.lastPracticeDate);
      });
      
      return {
        success: true,
        skills: sortedSkills
      };
    } catch (error) {
      console.error('Error getting skills:', error);
      return {
        success: false,
        error: error.message,
        skills: []
      };
    }
  }

  // Add new skill
  async addSkill(skillData) {
    try {
      // Validate required fields
      if (!skillData.name || !skillData.category) {
        return {
          success: false,
          error: 'Name and category are required'
        };
      }

      // Create new skill object
      const newSkill = {
        id: this.generateId(),
        name: skillData.name.trim(),
        category: skillData.category,
        description: skillData.description || '',
        targetLevel: skillData.targetLevel || 'Intermediate',
        currentLevel: skillData.currentLevel || 'Beginner',
        targetHours: skillData.targetHours || 0,
        color: skillData.color || '#6200EE',
        icon: skillData.icon || 'star',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Load current skills first
      await this.loadSkills();
      
      // Add new skill
      this.skills.push(newSkill);
      
      // Save to storage
      const saveResult = await this.saveSkills();
      
      if (saveResult.success) {
        console.log('New skill added:', newSkill.name);
        return {
          success: true,
          skill: newSkill,
          message: 'Skill added successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error adding skill:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Update existing skill
  async updateSkill(skillId, updatedData) {
    try {
      await this.loadSkills();
      
      const skillIndex = this.skills.findIndex(skill => skill.id === skillId);
      
      if (skillIndex === -1) {
        return {
          success: false,
          error: 'Skill not found'
        };
      }

      // Update skill
      this.skills[skillIndex] = {
        ...this.skills[skillIndex],
        ...updatedData,
        updatedAt: new Date().toISOString()
      };

      // Save to storage
      const saveResult = await this.saveSkills();
      
      if (saveResult.success) {
        console.log('Skill updated:', this.skills[skillIndex].name);
        return {
          success: true,
          skill: this.skills[skillIndex],
          message: 'Skill updated successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error updating skill:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Delete skill
  async deleteSkill(skillId) {
    try {
      await this.loadSkills();
      await this.loadPracticeLogs();
      
      const skillIndex = this.skills.findIndex(skill => skill.id === skillId);
      
      if (skillIndex === -1) {
        return {
          success: false,
          error: 'Skill not found'
        };
      }

      const deletedSkill = this.skills[skillIndex];
      
      // Remove skill
      this.skills.splice(skillIndex, 1);
      
      // Also remove all practice logs for this skill
      this.practiceLogs = this.practiceLogs.filter(log => log.skillId !== skillId);
      
      // Save both to storage
      const [skillSaveResult, logSaveResult] = await Promise.all([
        this.saveSkills(),
        this.savePracticeLogs()
      ]);
      
      if (skillSaveResult.success && logSaveResult.success) {
        console.log('Skill deleted:', deletedSkill.name);
        return {
          success: true,
          message: 'Skill and all practice logs deleted successfully'
        };
      } else {
        return {
          success: false,
          error: 'Failed to delete skill or practice logs'
        };
      }
    } catch (error) {
      console.error('Error deleting skill:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get skill by ID
  async getSkillById(skillId) {
    try {
      await this.loadSkills();
      
      const skill = this.skills.find(skill => skill.id === skillId);
      
      if (!skill) {
        return {
          success: false,
          error: 'Skill not found'
        };
      }

      return {
        success: true,
        skill
      };
    } catch (error) {
      console.error('Error getting skill by ID:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Add practice log
  async addPracticeLog(logData) {
    try {
      // Validate required fields
      if (!logData.skillId || !logData.date || !logData.duration) {
        return {
          success: false,
          error: 'Skill ID, date, and duration are required'
        };
      }

      // Create new practice log object
      const newLog = {
        id: this.generateId(),
        skillId: logData.skillId,
        date: logData.date,
        duration: parseInt(logData.duration), // in minutes
        notes: logData.notes || '',
        rating: logData.rating || null, // 1-5 stars
        achievements: logData.achievements || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Load current logs first
      await this.loadPracticeLogs();
      
      // Add new log
      this.practiceLogs.push(newLog);
      
      // Save to storage
      const saveResult = await this.savePracticeLogs();
      
      if (saveResult.success) {
        console.log('New practice log added for skill:', logData.skillId);
        return {
          success: true,
          log: newLog,
          message: 'Practice log added successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error adding practice log:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get practice logs for a skill
  async getPracticeLogsForSkill(skillId, limit = null) {
    try {
      await this.loadPracticeLogs();
      
      let skillLogs = this.practiceLogs.filter(log => log.skillId === skillId);
      
      // Sort by date (newest first)
      skillLogs.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      // Apply limit if specified
      if (limit) {
        skillLogs = skillLogs.slice(0, limit);
      }
      
      return {
        success: true,
        logs: skillLogs
      };
    } catch (error) {
      console.error('Error getting practice logs for skill:', error);
      return {
        success: false,
        error: error.message,
        logs: []
      };
    }
  }

  // Calculate streak for a skill
  calculateStreak(skillId) {
    const skillLogs = this.practiceLogs
      .filter(log => log.skillId === skillId)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (skillLogs.length === 0) return 0;
    
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (let i = 0; i < skillLogs.length; i++) {
      const logDate = new Date(skillLogs[i].date);
      logDate.setHours(0, 0, 0, 0);
      
      const daysDiff = Math.floor((today - logDate) / (1000 * 60 * 60 * 24));
      
      if (daysDiff === streak) {
        streak++;
      } else if (daysDiff === streak + 1 && streak === 0) {
        // Allow for yesterday if no practice today
        streak++;
      } else {
        break;
      }
    }
    
    return streak;
  }

  // Get skills statistics
  async getSkillsStatistics() {
    try {
      await this.loadSkills();
      await this.loadPracticeLogs();
      
      if (this.skills.length === 0) {
        return {
          success: true,
          statistics: {
            totalSkills: 0,
            activeSkills: 0,
            totalPracticeTime: 0,
            totalSessions: 0,
            averageSessionTime: 0,
            longestStreak: 0,
            categories: {}
          }
        };
      }

      const activeSkills = this.skills.filter(skill => skill.isActive).length;
      const totalPracticeTime = this.practiceLogs.reduce((sum, log) => sum + log.duration, 0);
      const totalSessions = this.practiceLogs.length;
      const averageSessionTime = totalSessions > 0 ? Math.round(totalPracticeTime / totalSessions) : 0;
      
      // Calculate longest streak
      const longestStreak = Math.max(...this.skills.map(skill => this.calculateStreak(skill.id)), 0);
      
      // Group by categories
      const categories = this.skills.reduce((acc, skill) => {
        const category = skill.category;
        if (!acc[category]) {
          acc[category] = {
            count: 0,
            totalTime: 0
          };
        }
        acc[category].count += 1;
        
        // Calculate total time for this category
        const categoryLogs = this.practiceLogs.filter(log => 
          this.skills.find(s => s.id === log.skillId)?.category === category
        );
        acc[category].totalTime = categoryLogs.reduce((sum, log) => sum + log.duration, 0);
        
        return acc;
      }, {});

      return {
        success: true,
        statistics: {
          totalSkills: this.skills.length,
          activeSkills,
          totalPracticeTime,
          totalSessions,
          averageSessionTime,
          longestStreak,
          categories
        }
      };
    } catch (error) {
      console.error('Error getting skills statistics:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get skills by category
  async getSkillsByCategory(category) {
    try {
      const result = await this.getAllSkills();
      if (!result.success) return result;

      const filteredSkills = result.skills.filter(
        skill => skill.category.toLowerCase() === category.toLowerCase()
      );

      return {
        success: true,
        skills: filteredSkills
      };
    } catch (error) {
      console.error('Error getting skills by category:', error);
      return {
        success: false,
        error: error.message,
        skills: []
      };
    }
  }

  // Search skills
  async searchSkills(query) {
    try {
      const result = await this.getAllSkills();
      if (!result.success) return result;

      const searchQuery = query.toLowerCase().trim();
      const filteredSkills = result.skills.filter(skill =>
        skill.name.toLowerCase().includes(searchQuery) ||
        skill.category.toLowerCase().includes(searchQuery) ||
        skill.description.toLowerCase().includes(searchQuery)
      );

      return {
        success: true,
        skills: filteredSkills
      };
    } catch (error) {
      console.error('Error searching skills:', error);
      return {
        success: false,
        error: error.message,
        skills: []
      };
    }
  }

  // Clear all skills and logs (for testing or reset)
  async clearAllData() {
    try {
      this.skills = [];
      this.practiceLogs = [];
      await Promise.all([
        AsyncStorage.removeItem(SKILLS_STORAGE_KEY),
        AsyncStorage.removeItem(PRACTICE_LOGS_STORAGE_KEY)
      ]);
      console.log('All skills and practice logs cleared');
      return {
        success: true,
        message: 'All data cleared successfully'
      };
    } catch (error) {
      console.error('Error clearing all data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Export data as JSON string (for backup)
  async exportData() {
    try {
      await this.loadSkills();
      await this.loadPracticeLogs();

      const exportData = {
        skills: this.skills,
        practiceLogs: this.practiceLogs,
        exportDate: new Date().toISOString()
      };

      return {
        success: true,
        data: JSON.stringify(exportData, null, 2)
      };
    } catch (error) {
      console.error('Error exporting data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Import data from JSON string (for restore)
  async importData(jsonData) {
    try {
      const importedData = JSON.parse(jsonData);
      
      if (!importedData.skills || !Array.isArray(importedData.skills) ||
          !importedData.practiceLogs || !Array.isArray(importedData.practiceLogs)) {
        return {
          success: false,
          error: 'Invalid data format'
        };
      }

      this.skills = importedData.skills;
      this.practiceLogs = importedData.practiceLogs;
      
      const [skillSaveResult, logSaveResult] = await Promise.all([
        this.saveSkills(),
        this.savePracticeLogs()
      ]);
      
      if (skillSaveResult.success && logSaveResult.success) {
        return {
          success: true,
          message: `${importedData.skills.length} skills and ${importedData.practiceLogs.length} practice logs imported successfully`
        };
      } else {
        return {
          success: false,
          error: 'Failed to save imported data'
        };
      }
    } catch (error) {
      console.error('Error importing data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Export singleton instance
const skillsService = new SkillsService();
export default skillsService;
