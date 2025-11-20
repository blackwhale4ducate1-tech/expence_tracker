import AsyncStorage from '@react-native-async-storage/async-storage';
import { format, addDays, startOfDay, endOfDay, isToday, parseISO } from 'date-fns';

const TASKS_STORAGE_KEY = '@expense_tracker_tasks';

class TaskService {
  constructor() {
    this.tasks = [];
  }

  // Generate unique ID
  generateId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  // Load all tasks from AsyncStorage
  async loadTasks() {
    try {
      console.log('Loading tasks from AsyncStorage...');
      const storedTasks = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
      
      if (storedTasks !== null) {
        const parsedTasks = JSON.parse(storedTasks);
        this.tasks = Array.isArray(parsedTasks) ? parsedTasks : [];
        console.log(`Loaded ${this.tasks.length} tasks from storage`);
      } else {
        console.log('No tasks found in storage, initializing empty array');
        this.tasks = [];
      }
      
      return {
        success: true,
        tasks: this.tasks
      };
    } catch (error) {
      console.error('Error loading tasks:', error);
      this.tasks = [];
      return {
        success: false,
        error: error.message,
        tasks: []
      };
    }
  }

  // Save all tasks to AsyncStorage
  async saveTasks() {
    try {
      console.log(`Saving ${this.tasks.length} tasks to AsyncStorage...`);
      await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(this.tasks));
      console.log('Tasks saved successfully');
      return { success: true };
    } catch (error) {
      console.error('Error saving tasks:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ============ TASK CRUD OPERATIONS ============

  async createTask(userId, taskData) {
    try {
      // Validate required fields
      if (!taskData.title || !userId) {
        return {
          success: false,
          error: 'Title and user ID are required'
        };
      }

      await this.loadTasks();
      
      const {
        title,
        description = '',
        type = 'one-time',
        priority = 'Medium',
        category = '',
        color = '#6200EE',
        icon = '',
        due_date = null,
        due_time = null,
        start_date = null,
        end_date = null,
        is_recurring = 0,
        recurrence_pattern = null,
        recurrence_days = null,
        recurrence_interval = 1,
        reminder_enabled = 0,
        reminder_time = null,
        reminder_before_minutes = 30,
        target_streak = null,
        subtasks = [],
        tags = []
      } = taskData;

      // Create new task object
      const newTask = {
        id: this.generateId(),
        user_id: userId,
        title: title.trim(),
        description: description.trim(),
        type,
        priority,
        category: category.trim(),
        color,
        icon,
        due_date,
        due_time,
        start_date,
        end_date,
        is_recurring,
        recurrence_pattern,
        recurrence_days,
        recurrence_interval,
        reminder_enabled,
        reminder_time,
        reminder_before_minutes,
        target_streak,
        current_streak: 0,
        longest_streak: 0,
        is_active: 1,
        is_completed: 0,
        completed_at: null,
        subtasks: subtasks.map((subtask, index) => ({
          id: this.generateId(),
          title: subtask.title || subtask,
          is_completed: false,
          order_index: index
        })),
        tags: tags.filter(tag => tag.trim()),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Add new task
      this.tasks.push(newTask);
      
      // Save to storage
      const saveResult = await this.saveTasks();
      
      if (saveResult.success) {
        console.log('New task created:', newTask.title);
        return {
          success: true,
          taskId: newTask.id,
          task: newTask,
          message: 'Task created successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error creating task:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async updateTask(taskId, updates) {
    try {
      await this.loadTasks();
      
      const taskIndex = this.tasks.findIndex(task => task.id === taskId);
      
      if (taskIndex === -1) {
        return {
          success: false,
          error: 'Task not found'
        };
      }

      // Update task
      this.tasks[taskIndex] = {
        ...this.tasks[taskIndex],
        ...updates,
        updated_at: new Date().toISOString()
      };

      // Save to storage
      const saveResult = await this.saveTasks();
      
      if (saveResult.success) {
        console.log('Task updated:', this.tasks[taskIndex].title);
        return {
          success: true,
          task: this.tasks[taskIndex],
          message: 'Task updated successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error updating task:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async deleteTask(taskId) {
    try {
      await this.loadTasks();
      
      const taskIndex = this.tasks.findIndex(task => task.id === taskId);
      
      if (taskIndex === -1) {
        return {
          success: false,
          error: 'Task not found'
        };
      }

      const deletedTask = this.tasks[taskIndex];
      
      // Remove task
      this.tasks.splice(taskIndex, 1);
      
      // Save to storage
      const saveResult = await this.saveTasks();
      
      if (saveResult.success) {
        console.log('Task deleted:', deletedTask.title);
        return {
          success: true,
          message: 'Task deleted successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error deleting task:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getTask(taskId) {
    try {
      await this.loadTasks();
      
      const task = this.tasks.find(task => task.id === taskId);
      
      if (!task) {
        return {
          success: false,
          error: 'Task not found'
        };
      }

      return {
        success: true,
        task
      };
    } catch (error) {
      console.error('Error getting task by ID:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get all tasks for a user
  async getAllTasks(userId) {
    try {
      await this.loadTasks();
      
      // Filter by user and active tasks, sort by creation date
      const userTasks = this.tasks
        .filter(task => task.user_id === userId && task.is_active)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      
      return {
        success: true,
        tasks: userTasks
      };
    } catch (error) {
      console.error('Error getting all tasks:', error);
      return {
        success: false,
        error: error.message,
        tasks: []
      };
    }
  }

  // Get tasks for a specific date
  async getTasksForDate(userId, date) {
    try {
      await this.loadTasks();
      
      const dateStr = format(new Date(date), 'yyyy-MM-dd');
      const userTasks = this.tasks.filter(task => 
        task.user_id === userId && 
        task.is_active &&
        (
          (task.type === 'one-time' && task.due_date === dateStr) ||
          (task.type === 'habit') ||
          (task.type === 'scheduled' && task.due_date === dateStr)
        )
      );
      
      // For habits, compute completedToday based on completed_at matching the selected date
      const mappedTasks = userTasks.map(t => {
        if (t.type === 'habit') {
          let completedToday = false;
          if (t.completed_at) {
            try {
              const compDate = new Date(t.completed_at);
              const compStr = format(compDate, 'yyyy-MM-dd');
              completedToday = compStr === dateStr;
            } catch (_) {
              completedToday = false;
            }
          }
          return { ...t, completedToday };
        }
        return t;
      });
      
      // Sort by time, then priority
      const sortedTasks = mappedTasks.sort((a, b) => {
        // Tasks with no time go last
        if (!a.due_time && b.due_time) return 1;
        if (a.due_time && !b.due_time) return -1;
        if (a.due_time && b.due_time) {
          return a.due_time.localeCompare(b.due_time);
        }
        
        // Sort by priority
        const priorityOrder = { 'High': 3, 'Medium': 2, 'Low': 1 };
        return (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
      });
      
      return {
        success: true,
        tasks: sortedTasks
      };
    } catch (error) {
      console.error('Error getting tasks for date:', error);
      return {
        success: false,
        error: error.message,
        tasks: []
      };
    }
  }

  // Complete a task
  async completeTask(taskId, completionData = {}) {
    try {
      await this.loadTasks();
      
      const taskIndex = this.tasks.findIndex(task => task.id === taskId);
      
      if (taskIndex === -1) {
        return {
          success: false,
          error: 'Task not found'
        };
      }

      const task = this.tasks[taskIndex];
      
      // Update task completion
      this.tasks[taskIndex] = {
        ...task,
        is_completed: 1,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Update streak for habits
      if (task.type === 'habit') {
        this.tasks[taskIndex].current_streak = (task.current_streak || 0) + 1;
        if (this.tasks[taskIndex].current_streak > (task.longest_streak || 0)) {
          this.tasks[taskIndex].longest_streak = this.tasks[taskIndex].current_streak;
        }
      }

      // Save to storage
      const saveResult = await this.saveTasks();
      
      if (saveResult.success) {
        console.log('Task completed:', task.title);
        return {
          success: true,
          task: this.tasks[taskIndex],
          message: 'Task completed successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error completing task:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Uncomplete a task
  async uncompleteTask(taskId) {
    try {
      await this.loadTasks();
      
      const taskIndex = this.tasks.findIndex(task => task.id === taskId);
      
      if (taskIndex === -1) {
        return {
          success: false,
          error: 'Task not found'
        };
      }

      const task = this.tasks[taskIndex];
      
      // Update task completion
      this.tasks[taskIndex] = {
        ...task,
        is_completed: 0,
        completed_at: null,
        updated_at: new Date().toISOString()
      };

      // Update streak for habits (decrease by 1, but don't go below 0)
      if (task.type === 'habit' && task.current_streak > 0) {
        this.tasks[taskIndex].current_streak = task.current_streak - 1;
      }

      // Save to storage
      const saveResult = await this.saveTasks();
      
      if (saveResult.success) {
        console.log('Task uncompleted:', task.title);
        return {
          success: true,
          task: this.tasks[taskIndex],
          message: 'Task marked as incomplete'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error uncompleting task:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get task statistics
  async getTaskStatistics(userId) {
    try {
      await this.loadTasks();
      
      const userTasks = this.tasks.filter(task => task.user_id === userId && task.is_active);
      
      if (userTasks.length === 0) {
        return {
          success: true,
          statistics: {
            totalTasks: 0,
            completedTasks: 0,
            pendingTasks: 0,
            longestStreak: 0,
            categories: {}
          }
        };
      }

      const completedTasks = userTasks.filter(task => task.is_completed).length;
      const pendingTasks = userTasks.length - completedTasks;
      const longestStreak = Math.max(...userTasks.map(task => task.longest_streak || 0), 0);
      
      // Group by categories
      const categories = userTasks.reduce((acc, task) => {
        const category = task.category || 'Uncategorized';
        if (!acc[category]) {
          acc[category] = {
            total: 0,
            completed: 0
          };
        }
        acc[category].total += 1;
        if (task.is_completed) {
          acc[category].completed += 1;
        }
        return acc;
      }, {});

      return {
        success: true,
        statistics: {
          totalTasks: userTasks.length,
          completedTasks,
          pendingTasks,
          longestStreak,
          categories
        }
      };
    } catch (error) {
      console.error('Error getting task statistics:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Clear all tasks (for testing or reset)
  async clearAllTasks() {
    try {
      this.tasks = [];
      await AsyncStorage.removeItem(TASKS_STORAGE_KEY);
      console.log('All tasks cleared');
      return {
        success: true,
        message: 'All tasks cleared successfully'
      };
    } catch (error) {
      console.error('Error clearing tasks:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

}

// Export singleton instance
const taskService = new TaskService();
export default taskService;
