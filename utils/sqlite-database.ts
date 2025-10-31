/**
 * SQLite Database utility using sql.js
 * Stores database file in /data folder for persistence
 */

import initSqlJs from 'sql.js';

type Database = any;

export interface Prompt {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
  tags?: string[];
  isFavorite?: boolean;
  usageCount?: number;
  lastUsedAt?: string;
  folderId?: string;
}

const DB_PATH = '/data/prompts.db';

class SQLiteDatabase {
  private db: Database | null = null;
  private SQL: any = null;

  /**
   * Initialize the SQLite database
   */
  async init(): Promise<void> {
    try {
      // Initialize sql.js
      this.SQL = await initSqlJs({
        locateFile: (file) => `https://sql.js.org/dist/${file}`
      });

      // Try to load existing database
      try {
        const response = await fetch(DB_PATH);
        if (response.ok) {
          const buffer = await response.arrayBuffer();
          this.db = new this.SQL.Database(new Uint8Array(buffer));
          console.log('Loaded existing database from', DB_PATH);
        } else {
          throw new Error('Database file not found');
        }
      } catch (error) {
        // Create new database if file doesn't exist
        this.db = new this.SQL.Database();
        console.log('Created new database');
        await this.createTables();
      }
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  }

  /**
   * Create database tables
   */
  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    this.db.run(`
      CREATE TABLE IF NOT EXISTS prompts (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT,
        tags TEXT,
        isFavorite INTEGER DEFAULT 0,
        usageCount INTEGER DEFAULT 0,
        lastUsedAt TEXT,
        folderId TEXT
      );
    `);

    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_title ON prompts(title);
    `);

    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_createdAt ON prompts(createdAt);
    `);

    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_isFavorite ON prompts(isFavorite);
    `);

    console.log('Database tables created');
  }

  /**
   * Save database to file
   */
  async saveToFile(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const data = this.db.export();
      const blob = new Blob([data], { type: 'application/x-sqlite3' });
      
      // For browser: trigger download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'prompts.db';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      console.log('Database saved to downloads');
    } catch (error) {
      console.error('Failed to save database:', error);
      throw error;
    }
  }

  /**
   * Migrate data from localStorage
   */
  async migrateFromLocalStorage(): Promise<boolean> {
    try {
      const localData = localStorage.getItem('ai-prompt-manager-prompts');
      if (!localData) return false;

      const prompts: Prompt[] = JSON.parse(localData);
      if (!Array.isArray(prompts) || prompts.length === 0) return false;

      // Check if we already have data
      const existingPrompts = await this.getAllPrompts();
      if (existingPrompts.length > 0) {
        console.log('Database already has data, skipping migration');
        return false;
      }

      // Migrate each prompt
      for (const prompt of prompts) {
        await this.addPrompt({
          ...prompt,
          tags: prompt.tags || [],
          isFavorite: prompt.isFavorite || false,
          usageCount: prompt.usageCount || 0,
          updatedAt: prompt.updatedAt || prompt.createdAt,
        });
      }

      await this.saveToFile();
      console.log(`Successfully migrated ${prompts.length} prompts from localStorage`);
      return true;
    } catch (error) {
      console.error('Migration error:', error);
      return false;
    }
  }

  /**
   * Add a new prompt
   */
  async addPrompt(prompt: Prompt): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const tagsJson = JSON.stringify(prompt.tags || []);
    
    this.db.run(
      `INSERT INTO prompts (id, title, content, createdAt, updatedAt, tags, isFavorite, usageCount, lastUsedAt, folderId)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        prompt.id,
        prompt.title,
        prompt.content,
        prompt.createdAt,
        prompt.updatedAt || prompt.createdAt,
        tagsJson,
        prompt.isFavorite ? 1 : 0,
        prompt.usageCount || 0,
        prompt.lastUsedAt || null,
        prompt.folderId || null,
      ]
    );

    await this.saveToFile();
  }

  /**
   * Update an existing prompt
   */
  async updatePrompt(prompt: Prompt): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const tagsJson = JSON.stringify(prompt.tags || []);
    const updatedAt = new Date().toISOString();

    this.db.run(
      `UPDATE prompts 
       SET title = ?, content = ?, updatedAt = ?, tags = ?, isFavorite = ?, usageCount = ?, lastUsedAt = ?, folderId = ?
       WHERE id = ?`,
      [
        prompt.title,
        prompt.content,
        updatedAt,
        tagsJson,
        prompt.isFavorite ? 1 : 0,
        prompt.usageCount || 0,
        prompt.lastUsedAt || null,
        prompt.folderId || null,
        prompt.id,
      ]
    );

    await this.saveToFile();
  }

  /**
   * Delete a prompt by ID
   */
  async deletePrompt(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    this.db.run('DELETE FROM prompts WHERE id = ?', [id]);
    await this.saveToFile();
  }

  /**
   * Get a prompt by ID
   */
  async getPrompt(id: string): Promise<Prompt | null> {
    if (!this.db) throw new Error('Database not initialized');

    const result = this.db.exec('SELECT * FROM prompts WHERE id = ?', [id]);
    
    if (result.length === 0 || result[0].values.length === 0) {
      return null;
    }

    return this.rowToPrompt(result[0].columns, result[0].values[0]);
  }

  /**
   * Get all prompts
   */
  async getAllPrompts(): Promise<Prompt[]> {
    if (!this.db) throw new Error('Database not initialized');

    const result = this.db.exec('SELECT * FROM prompts ORDER BY createdAt DESC');
    
    if (result.length === 0) {
      return [];
    }

    return result[0].values.map((row) => this.rowToPrompt(result[0].columns, row));
  }

  /**
   * Search prompts by text
   */
  async searchPrompts(query: string): Promise<Prompt[]> {
    if (!this.db) throw new Error('Database not initialized');

    const searchQuery = `%${query.toLowerCase()}%`;
    const result = this.db.exec(
      `SELECT * FROM prompts 
       WHERE LOWER(title) LIKE ? OR LOWER(content) LIKE ? OR LOWER(tags) LIKE ?
       ORDER BY createdAt DESC`,
      [searchQuery, searchQuery, searchQuery]
    );

    if (result.length === 0) {
      return [];
    }

    return result[0].values.map((row) => this.rowToPrompt(result[0].columns, row));
  }

  /**
   * Get favorite prompts
   */
  async getFavoritePrompts(): Promise<Prompt[]> {
    if (!this.db) throw new Error('Database not initialized');

    const result = this.db.exec('SELECT * FROM prompts WHERE isFavorite = 1 ORDER BY createdAt DESC');
    
    if (result.length === 0) {
      return [];
    }

    return result[0].values.map((row) => this.rowToPrompt(result[0].columns, row));
  }

  /**
   * Get recently used prompts
   */
  async getRecentlyUsedPrompts(limit: number = 10): Promise<Prompt[]> {
    if (!this.db) throw new Error('Database not initialized');

    const result = this.db.exec(
      'SELECT * FROM prompts WHERE lastUsedAt IS NOT NULL ORDER BY lastUsedAt DESC LIMIT ?',
      [limit]
    );

    if (result.length === 0) {
      return [];
    }

    return result[0].values.map((row) => this.rowToPrompt(result[0].columns, row));
  }

  /**
   * Toggle favorite status
   */
  async toggleFavorite(id: string): Promise<void> {
    const prompt = await this.getPrompt(id);
    if (prompt) {
      prompt.isFavorite = !prompt.isFavorite;
      await this.updatePrompt(prompt);
    }
  }

  /**
   * Record usage
   */
  async recordUsage(id: string): Promise<void> {
    const prompt = await this.getPrompt(id);
    if (prompt) {
      prompt.usageCount = (prompt.usageCount || 0) + 1;
      prompt.lastUsedAt = new Date().toISOString();
      await this.updatePrompt(prompt);
    }
  }

  /**
   * Get all unique tags
   */
  async getAllTags(): Promise<string[]> {
    const allPrompts = await this.getAllPrompts();
    const tagsSet = new Set<string>();
    allPrompts.forEach((prompt) => {
      prompt.tags?.forEach((tag) => tagsSet.add(tag));
    });
    return Array.from(tagsSet).sort();
  }

  /**
   * Backup to JSON
   */
  async backupToJSON(): Promise<string> {
    const prompts = await this.getAllPrompts();
    return JSON.stringify(prompts, null, 2);
  }

  /**
   * Restore from JSON
   */
  async restoreFromJSON(json: string): Promise<void> {
    const prompts: Prompt[] = JSON.parse(json);
    for (const prompt of prompts) {
      await this.addPrompt(prompt);
    }
  }

  /**
   * Convert database row to Prompt object
   */
  private rowToPrompt(columns: string[], row: any[]): Prompt {
    const prompt: any = {};
    columns.forEach((col, i) => {
      if (col === 'tags') {
        try {
          prompt[col] = JSON.parse(row[i] as string);
        } catch {
          prompt[col] = [];
        }
      } else if (col === 'isFavorite') {
        prompt[col] = row[i] === 1;
      } else {
        prompt[col] = row[i];
      }
    });
    return prompt as Prompt;
  }
}

// Export singleton instance
export const db = new SQLiteDatabase();
