import SQLite from 'react-native-sqlite-storage';

// Enable debugging
SQLite.DEBUG(true);
SQLite.enablePromise(true);

class DatabaseService {
  constructor() {
    this.database = null;
  }

  // Initialize database connection
  async initDatabase() {
    try {
      this.database = await SQLite.openDatabase({
        name: 'ChatApp.db',
        location: 'default',
      });
      
      await this.createTables();
      console.log('Database initialized successfully');
      return this.database;
    } catch (error) {
      console.error('Database initialization failed:', error);
      throw error;
    }
  }

  // Create all necessary tables
  async createTables() {
    const tables = [
      // Contacts table
      `CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        phone TEXT,
        avatar_url TEXT,
        status TEXT,
        last_seen DATETIME,
        is_online INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Conversations table
      `CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id TEXT UNIQUE NOT NULL,
        type TEXT CHECK(type IN ('private', 'group')) NOT NULL,
        name TEXT,
        avatar_url TEXT,
        last_message TEXT,
        last_message_time DATETIME,
        unread_count INTEGER DEFAULT 0,
        is_pinned INTEGER DEFAULT 0,
        is_muted INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Messages table
      `CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        message_id TEXT UNIQUE NOT NULL,
        conversation_id TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        content TEXT,
        type TEXT CHECK(type IN ('text', 'image', 'video', 'audio', 'document', 'location')) NOT NULL,
        status TEXT CHECK(status IN ('sending', 'sent', 'delivered', 'read', 'failed')) DEFAULT 'sending',
        reply_to_message_id TEXT,
        is_edited INTEGER DEFAULT 0,
        is_deleted INTEGER DEFAULT 0,
        media_url TEXT,
        media_thumbnail TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (conversation_id) REFERENCES conversations(conversation_id)
      )`,

      // Message reactions table
      `CREATE TABLE IF NOT EXISTS reactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        message_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        emoji TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (message_id) REFERENCES messages(message_id)
      )`,

      // Media cache table
      `CREATE TABLE IF NOT EXISTS media_cache (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        media_id TEXT UNIQUE NOT NULL,
        media_url TEXT NOT NULL,
        local_path TEXT,
        media_type TEXT,
        file_size INTEGER,
        cached_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Message queue for offline messages
      `CREATE TABLE IF NOT EXISTS message_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        message_data TEXT NOT NULL,
        retry_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    ];

    // Create indexes for performance
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, timestamp)',
      'CREATE INDEX IF NOT EXISTS idx_messages_status ON messages(status)',
      'CREATE INDEX IF NOT EXISTS idx_conversations_last_message ON conversations(last_message_time DESC)',
      'CREATE INDEX IF NOT EXISTS idx_contacts_user_id ON contacts(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_reactions_message ON reactions(message_id)'
    ];

    try {
      // Create tables
      for (const table of tables) {
        await this.database.executeSql(table);
      }

      // Create indexes
      for (const index of indexes) {
        await this.database.executeSql(index);
      }

      console.log('All tables and indexes created successfully');
    } catch (error) {
      console.error('Error creating tables:', error);
      throw error;
    }
  }

  // Contact operations
  async insertContact(contact) {
    try {
      const query = `
        INSERT OR REPLACE INTO contacts 
        (user_id, name, phone, avatar_url, status, last_seen, is_online) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;
      const params = [
        contact.user_id,
        contact.name,
        contact.phone,
        contact.avatar_url,
        contact.status,
        contact.last_seen,
        contact.is_online ? 1 : 0
      ];
      
      await this.database.executeSql(query, params);
      return true;
    } catch (error) {
      console.error('Error inserting contact:', error);
      throw error;
    }
  }

  async getContacts() {
    try {
      const query = 'SELECT * FROM contacts ORDER BY name ASC';
      const [results] = await this.database.executeSql(query);
      
      const contacts = [];
      for (let i = 0; i < results.rows.length; i++) {
        contacts.push(results.rows.item(i));
      }
      
      return contacts;
    } catch (error) {
      console.error('Error getting contacts:', error);
      throw error;
    }
  }

  // Conversation operations
  async insertConversation(conversation) {
    try {
      const query = `
        INSERT OR REPLACE INTO conversations 
        (conversation_id, type, name, avatar_url, last_message, last_message_time, unread_count, is_pinned, is_muted) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const params = [
        conversation.conversation_id,
        conversation.type,
        conversation.name,
        conversation.avatar_url,
        conversation.last_message,
        conversation.last_message_time,
        conversation.unread_count || 0,
        conversation.is_pinned ? 1 : 0,
        conversation.is_muted ? 1 : 0
      ];
      
      await this.database.executeSql(query, params);
      return true;
    } catch (error) {
      console.error('Error inserting conversation:', error);
      throw error;
    }
  }

  async getConversations() {
    try {
      const query = `
        SELECT c.*, cont.name as contact_name, cont.avatar_url as contact_avatar 
        FROM conversations c 
        LEFT JOIN contacts cont ON c.conversation_id = cont.user_id 
        ORDER BY c.is_pinned DESC, c.last_message_time DESC
      `;
      const [results] = await this.database.executeSql(query);
      
      const conversations = [];
      for (let i = 0; i < results.rows.length; i++) {
        const row = results.rows.item(i);
        conversations.push({
          ...row,
          is_pinned: row.is_pinned === 1,
          is_muted: row.is_muted === 1
        });
      }
      
      return conversations;
    } catch (error) {
      console.error('Error getting conversations:', error);
      throw error;
    }
  }

  // Message operations
  async insertMessage(message) {
    try {
      const query = `
        INSERT INTO messages 
        (message_id, conversation_id, sender_id, content, type, status, reply_to_message_id, media_url, media_thumbnail, timestamp) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const params = [
        message.message_id,
        message.conversation_id,
        message.sender_id,
        message.content,
        message.type,
        message.status || 'sending',
        message.reply_to_message_id,
        message.media_url,
        message.media_thumbnail,
        message.timestamp || new Date().toISOString()
      ];
      
      await this.database.executeSql(query, params);
      
      // Update conversation's last message
      await this.updateConversationLastMessage(message.conversation_id, message.content, message.timestamp);
      
      return true;
    } catch (error) {
      console.error('Error inserting message:', error);
      throw error;
    }
  }

  async getMessages(conversationId, limit = 50, offset = 0) {
    try {
      const query = `
        SELECT m.*, c.name as sender_name, c.avatar_url as sender_avatar,
               rm.content as reply_content, rm.sender_id as reply_sender_id
        FROM messages m 
        LEFT JOIN contacts c ON m.sender_id = c.user_id 
        LEFT JOIN messages rm ON m.reply_to_message_id = rm.message_id
        WHERE m.conversation_id = ? AND m.is_deleted = 0
        ORDER BY m.timestamp DESC 
        LIMIT ? OFFSET ?
      `;
      const [results] = await this.database.executeSql(query, [conversationId, limit, offset]);
      
      const messages = [];
      for (let i = 0; i < results.rows.length; i++) {
        const row = results.rows.item(i);
        messages.push({
          ...row,
          is_edited: row.is_edited === 1,
          is_deleted: row.is_deleted === 1
        });
      }
      
      return messages.reverse(); // Return in chronological order
    } catch (error) {
      console.error('Error getting messages:', error);
      throw error;
    }
  }

  async updateMessageStatus(messageId, status) {
    try {
      const query = 'UPDATE messages SET status = ? WHERE message_id = ?';
      await this.database.executeSql(query, [status, messageId]);
      return true;
    } catch (error) {
      console.error('Error updating message status:', error);
      throw error;
    }
  }

  async updateConversationLastMessage(conversationId, lastMessage, timestamp) {
    try {
      const query = `
        UPDATE conversations 
        SET last_message = ?, last_message_time = ? 
        WHERE conversation_id = ?
      `;
      await this.database.executeSql(query, [lastMessage, timestamp, conversationId]);
      return true;
    } catch (error) {
      console.error('Error updating conversation last message:', error);
      throw error;
    }
  }

  // Reaction operations
  async addReaction(messageId, userId, emoji) {
    try {
      const query = `
        INSERT OR REPLACE INTO reactions 
        (message_id, user_id, emoji) 
        VALUES (?, ?, ?)
      `;
      await this.database.executeSql(query, [messageId, userId, emoji]);
      return true;
    } catch (error) {
      console.error('Error adding reaction:', error);
      throw error;
    }
  }

  async getReactions(messageId) {
    try {
      const query = `
        SELECT r.*, c.name as user_name 
        FROM reactions r 
        LEFT JOIN contacts c ON r.user_id = c.user_id 
        WHERE r.message_id = ?
      `;
      const [results] = await this.database.executeSql(query, [messageId]);
      
      const reactions = [];
      for (let i = 0; i < results.rows.length; i++) {
        reactions.push(results.rows.item(i));
      }
      
      return reactions;
    } catch (error) {
      console.error('Error getting reactions:', error);
      throw error;
    }
  }

  // Message queue operations (for offline support)
  async addToMessageQueue(messageData) {
    try {
      const query = 'INSERT INTO message_queue (message_data) VALUES (?)';
      await this.database.executeSql(query, [JSON.stringify(messageData)]);
      return true;
    } catch (error) {
      console.error('Error adding to message queue:', error);
      throw error;
    }
  }

  async getMessageQueue() {
    try {
      const query = 'SELECT * FROM message_queue ORDER BY created_at ASC';
      const [results] = await this.database.executeSql(query);
      
      const queuedMessages = [];
      for (let i = 0; i < results.rows.length; i++) {
        const row = results.rows.item(i);
        queuedMessages.push({
          ...row,
          message_data: JSON.parse(row.message_data)
        });
      }
      
      return queuedMessages;
    } catch (error) {
      console.error('Error getting message queue:', error);
      throw error;
    }
  }

  async removeFromMessageQueue(id) {
    try {
      const query = 'DELETE FROM message_queue WHERE id = ?';
      await this.database.executeSql(query, [id]);
      return true;
    } catch (error) {
      console.error('Error removing from message queue:', error);
      throw error;
    }
  }

  // Search operations
  async searchMessages(searchTerm) {
    try {
      const query = `
        SELECT m.*, c.name as sender_name, conv.name as conversation_name
        FROM messages m 
        LEFT JOIN contacts c ON m.sender_id = c.user_id 
        LEFT JOIN conversations conv ON m.conversation_id = conv.conversation_id
        WHERE m.content LIKE ? AND m.is_deleted = 0
        ORDER BY m.timestamp DESC 
        LIMIT 100
      `;
      const [results] = await this.database.executeSql(query, [`%${searchTerm}%`]);
      
      const messages = [];
      for (let i = 0; i < results.rows.length; i++) {
        messages.push(results.rows.item(i));
      }
      
      return messages;
    } catch (error) {
      console.error('Error searching messages:', error);
      throw error;
    }
  }

  // Close database connection
  async closeDatabase() {
    if (this.database) {
      await this.database.close();
      console.log('Database connection closed');
    }
  }
}

export default new DatabaseService();
