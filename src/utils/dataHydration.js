import expenseService from '../services/ExpenseService';
import notesService from '../services/NotesService';
import skillsService from '../services/SkillsService';
import taskService from '../services/TaskService';

/**
 * Global data hydration utility to ensure all services load their data
 * from AsyncStorage when the app starts or resumes
 */
class DataHydrationManager {
  constructor() {
    this.isHydrated = false;
    this.hydrationPromise = null;
  }

  /**
   * Hydrate all services with their persisted data
   */
  async hydrateAllServices() {
    if (this.hydrationPromise) {
      return this.hydrationPromise;
    }

    this.hydrationPromise = this._performHydration();
    return this.hydrationPromise;
  }

  async _performHydration() {
    try {
      console.log('🔄 Starting global data hydration...');
      
      const startTime = Date.now();
      
      // Load data from all services in parallel
      const [expensesResult, notesResult, skillsResult, tasksResult] = await Promise.allSettled([
        expenseService.loadExpenses(),
        notesService.loadNotes(),
        skillsService.loadSkills(),
        taskService.loadTasks()
      ]);

      // Log results
      const results = {
        expenses: expensesResult.status === 'fulfilled' ? expensesResult.value : { success: false, error: expensesResult.reason },
        notes: notesResult.status === 'fulfilled' ? notesResult.value : { success: false, error: notesResult.reason },
        skills: skillsResult.status === 'fulfilled' ? skillsResult.value : { success: false, error: skillsResult.reason },
        tasks: tasksResult.status === 'fulfilled' ? tasksResult.value : { success: false, error: tasksResult.reason }
      };

      const endTime = Date.now();
      
      console.log(`✅ Data hydration completed in ${endTime - startTime}ms`);
      console.log('Hydration results:', {
        expenses: results.expenses.success ? `${results.expenses.expenses?.length || 0} items` : 'Failed',
        notes: results.notes.success ? `${results.notes.notes?.length || 0} items` : 'Failed',
        skills: results.skills.success ? `${results.skills.skills?.length || 0} items` : 'Failed',
        tasks: results.tasks.success ? `${results.tasks.tasks?.length || 0} items` : 'Failed'
      });

      this.isHydrated = true;
      return {
        success: true,
        results,
        duration: endTime - startTime
      };
    } catch (error) {
      console.error('❌ Global data hydration failed:', error);
      return {
        success: false,
        error: error.message
      };
    } finally {
      this.hydrationPromise = null;
    }
  }

  /**
   * Force refresh all services data
   */
  async refreshAllServices() {
    console.log('🔄 Refreshing all services data...');
    this.isHydrated = false;
    this.hydrationPromise = null;
    return this.hydrateAllServices();
  }

  /**
   * Get hydration status
   */
  getHydrationStatus() {
    return {
      isHydrated: this.isHydrated,
      isHydrating: !!this.hydrationPromise
    };
  }

  /**
   * Ensure data is hydrated before proceeding
   */
  async ensureHydrated() {
    if (!this.isHydrated && !this.hydrationPromise) {
      await this.hydrateAllServices();
    } else if (this.hydrationPromise) {
      await this.hydrationPromise;
    }
    return this.isHydrated;
  }
}

// Export singleton instance
const dataHydrationManager = new DataHydrationManager();
export default dataHydrationManager;
