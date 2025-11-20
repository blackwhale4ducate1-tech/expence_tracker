import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@expense_tracker_notes';

class NotesService {
  constructor() {
    this.notes = [];
  }

  // Generate unique ID for notes
  generateId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  // Load all notes from AsyncStorage
  async loadNotes() {
    try {
      console.log('Loading notes from AsyncStorage...');
      const storedNotes = await AsyncStorage.getItem(STORAGE_KEY);
      
      if (storedNotes !== null) {
        const parsedNotes = JSON.parse(storedNotes);
        this.notes = Array.isArray(parsedNotes) ? parsedNotes : [];
        console.log(`Loaded ${this.notes.length} notes from storage`);
      } else {
        console.log('No notes found in storage, initializing empty array');
        this.notes = [];
      }
      
      return {
        success: true,
        notes: this.notes
      };
    } catch (error) {
      console.error('Error loading notes:', error);
      this.notes = [];
      return {
        success: false,
        error: error.message,
        notes: []
      };
    }
  }

  // Save all notes to AsyncStorage
  async saveNotes() {
    try {
      console.log(`Saving ${this.notes.length} notes to AsyncStorage...`);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.notes));
      console.log('Notes saved successfully');
      return { success: true };
    } catch (error) {
      console.error('Error saving notes:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get all notes
  async getAllNotes() {
    try {
      // Always load from storage to ensure we have the latest data
      await this.loadNotes();
      
      // Sort notes by date (newest first)
      const sortedNotes = [...this.notes].sort((a, b) => 
        new Date(b.updatedAt) - new Date(a.updatedAt)
      );
      
      return {
        success: true,
        notes: sortedNotes
      };
    } catch (error) {
      console.error('Error getting notes:', error);
      return {
        success: false,
        error: error.message,
        notes: []
      };
    }
  }

  // Add new note
  async addNote(noteData) {
    try {
      // Validate required fields
      if (!noteData.title || !noteData.content) {
        return {
          success: false,
          error: 'Title and content are required'
        };
      }

      // Create new note object
      const newNote = {
        id: this.generateId(),
        title: noteData.title.trim(),
        content: noteData.content.trim(),
        category: noteData.category || 'General',
        tags: noteData.tags || [],
        mood: noteData.mood || null,
        weather: noteData.weather || null,
        location: noteData.location || null,
        isPinned: noteData.isPinned || false,
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Load current notes first
      await this.loadNotes();
      
      // Add new note
      this.notes.push(newNote);
      
      // Save to storage
      const saveResult = await this.saveNotes();
      
      if (saveResult.success) {
        console.log('New note added:', newNote.title);
        return {
          success: true,
          note: newNote,
          message: 'Note added successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error adding note:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Update existing note
  async updateNote(noteId, updatedData) {
    try {
      // Load current notes first
      await this.loadNotes();
      
      const noteIndex = this.notes.findIndex(note => note.id === noteId);
      
      if (noteIndex === -1) {
        return {
          success: false,
          error: 'Note not found'
        };
      }

      // Update note
      this.notes[noteIndex] = {
        ...this.notes[noteIndex],
        ...updatedData,
        updatedAt: new Date().toISOString()
      };

      // Save to storage
      const saveResult = await this.saveNotes();
      
      if (saveResult.success) {
        console.log('Note updated:', this.notes[noteIndex].title);
        return {
          success: true,
          note: this.notes[noteIndex],
          message: 'Note updated successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error updating note:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Delete note
  async deleteNote(noteId) {
    try {
      // Load current notes first
      await this.loadNotes();
      
      const noteIndex = this.notes.findIndex(note => note.id === noteId);
      
      if (noteIndex === -1) {
        return {
          success: false,
          error: 'Note not found'
        };
      }

      const deletedNote = this.notes[noteIndex];
      
      // Remove note
      this.notes.splice(noteIndex, 1);
      
      // Save to storage
      const saveResult = await this.saveNotes();
      
      if (saveResult.success) {
        console.log('Note deleted:', deletedNote.title);
        return {
          success: true,
          message: 'Note deleted successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error deleting note:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get note by ID
  async getNoteById(noteId) {
    try {
      await this.loadNotes();
      
      const note = this.notes.find(note => note.id === noteId);
      
      if (!note) {
        return {
          success: false,
          error: 'Note not found'
        };
      }

      return {
        success: true,
        note
      };
    } catch (error) {
      console.error('Error getting note by ID:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Search notes
  async searchNotes(query) {
    try {
      const result = await this.getAllNotes();
      if (!result.success) return result;

      const searchQuery = query.toLowerCase().trim();
      const filteredNotes = result.notes.filter(note =>
        note.title.toLowerCase().includes(searchQuery) ||
        note.content.toLowerCase().includes(searchQuery) ||
        note.category.toLowerCase().includes(searchQuery) ||
        (note.tags && note.tags.some(tag => tag.toLowerCase().includes(searchQuery)))
      );

      return {
        success: true,
        notes: filteredNotes
      };
    } catch (error) {
      console.error('Error searching notes:', error);
      return {
        success: false,
        error: error.message,
        notes: []
      };
    }
  }

  // Get notes by category
  async getNotesByCategory(category) {
    try {
      const result = await this.getAllNotes();
      if (!result.success) return result;

      const filteredNotes = result.notes.filter(
        note => note.category.toLowerCase() === category.toLowerCase()
      );

      return {
        success: true,
        notes: filteredNotes
      };
    } catch (error) {
      console.error('Error getting notes by category:', error);
      return {
        success: false,
        error: error.message,
        notes: []
      };
    }
  }

  // Get pinned notes
  async getPinnedNotes() {
    try {
      const result = await this.getAllNotes();
      if (!result.success) return result;

      const pinnedNotes = result.notes.filter(note => note.isPinned && !note.isArchived);

      return {
        success: true,
        notes: pinnedNotes
      };
    } catch (error) {
      console.error('Error getting pinned notes:', error);
      return {
        success: false,
        error: error.message,
        notes: []
      };
    }
  }

  // Toggle pin status
  async togglePin(noteId) {
    try {
      await this.loadNotes();
      
      const noteIndex = this.notes.findIndex(note => note.id === noteId);
      
      if (noteIndex === -1) {
        return {
          success: false,
          error: 'Note not found'
        };
      }

      this.notes[noteIndex].isPinned = !this.notes[noteIndex].isPinned;
      this.notes[noteIndex].updatedAt = new Date().toISOString();

      const saveResult = await this.saveNotes();
      
      if (saveResult.success) {
        return {
          success: true,
          note: this.notes[noteIndex],
          message: this.notes[noteIndex].isPinned ? 'Note pinned' : 'Note unpinned'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error toggling pin:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Archive/Unarchive note
  async toggleArchive(noteId) {
    try {
      await this.loadNotes();
      
      const noteIndex = this.notes.findIndex(note => note.id === noteId);
      
      if (noteIndex === -1) {
        return {
          success: false,
          error: 'Note not found'
        };
      }

      this.notes[noteIndex].isArchived = !this.notes[noteIndex].isArchived;
      this.notes[noteIndex].updatedAt = new Date().toISOString();

      const saveResult = await this.saveNotes();
      
      if (saveResult.success) {
        return {
          success: true,
          note: this.notes[noteIndex],
          message: this.notes[noteIndex].isArchived ? 'Note archived' : 'Note unarchived'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error toggling archive:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get notes statistics
  async getNotesStatistics() {
    try {
      const result = await this.getAllNotes();
      if (!result.success) return result;

      const notes = result.notes;
      
      if (notes.length === 0) {
        return {
          success: true,
          statistics: {
            totalNotes: 0,
            pinnedNotes: 0,
            archivedNotes: 0,
            categoriesCount: 0,
            categories: {},
            averageWordsPerNote: 0
          }
        };
      }

      const pinnedNotes = notes.filter(note => note.isPinned).length;
      const archivedNotes = notes.filter(note => note.isArchived).length;
      
      // Group by categories
      const categories = notes.reduce((acc, note) => {
        const category = note.category;
        if (!acc[category]) {
          acc[category] = 0;
        }
        acc[category] += 1;
        return acc;
      }, {});

      // Calculate average words per note
      const totalWords = notes.reduce((sum, note) => {
        const wordCount = note.content.split(/\s+/).length;
        return sum + wordCount;
      }, 0);
      const averageWordsPerNote = Math.round(totalWords / notes.length);

      return {
        success: true,
        statistics: {
          totalNotes: notes.length,
          pinnedNotes,
          archivedNotes,
          categoriesCount: Object.keys(categories).length,
          categories,
          averageWordsPerNote
        }
      };
    } catch (error) {
      console.error('Error getting notes statistics:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Clear all notes (for testing or reset)
  async clearAllNotes() {
    try {
      this.notes = [];
      await AsyncStorage.removeItem(STORAGE_KEY);
      console.log('All notes cleared');
      return {
        success: true,
        message: 'All notes cleared successfully'
      };
    } catch (error) {
      console.error('Error clearing notes:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Export notes as JSON string (for backup)
  async exportNotes() {
    try {
      const result = await this.getAllNotes();
      if (!result.success) return result;

      return {
        success: true,
        data: JSON.stringify(result.notes, null, 2)
      };
    } catch (error) {
      console.error('Error exporting notes:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Import notes from JSON string (for restore)
  async importNotes(jsonData) {
    try {
      const importedNotes = JSON.parse(jsonData);
      
      if (!Array.isArray(importedNotes)) {
        return {
          success: false,
          error: 'Invalid data format'
        };
      }

      this.notes = importedNotes;
      const saveResult = await this.saveNotes();
      
      if (saveResult.success) {
        return {
          success: true,
          message: `${importedNotes.length} notes imported successfully`
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error importing notes:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Export singleton instance
const notesService = new NotesService();
export default notesService;
