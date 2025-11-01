/**
 * Server-side SQLite database utility
 * Uses better-sqlite3 for persistent storage
 */

import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { Prompt } from '@/types';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'prompts.db');

class ServerDatabase {
  private db: Database.Database | null = null;

  /**
   * Initialize the database
   */
  init(): void {
    // Ensure data directory exists
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }

    // Create or open database
    this.db = new Database(DB_PATH);
    
    // Create tables if they don't exist
    this.createTables();
    
    console.log(`✅ Database initialized at: ${DB_PATH}`);
  }

  /**
   * Create database tables
   */
  private createTables(): void {
    if (!this.db) throw new Error('Database not initialized');

    this.db.exec(`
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
        folderId TEXT,
        color TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_title ON prompts(title);
      CREATE INDEX IF NOT EXISTS idx_createdAt ON prompts(createdAt);
      CREATE INDEX IF NOT EXISTS idx_isFavorite ON prompts(isFavorite);
    `);
  }

  /**
   * Convert database row to Prompt object
   */
  private rowToPrompt(row: any): Prompt {
    return {
      ...row,
      tags: row.tags ? JSON.parse(row.tags) : [],
      isFavorite: Boolean(row.isFavorite),
    };
  }

  /**
   * Add a new prompt
   */
  addPrompt(prompt: Prompt): void {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare(`
      INSERT INTO prompts (id, title, content, createdAt, updatedAt, tags, isFavorite, usageCount, lastUsedAt, folderId, color)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      prompt.id,
      prompt.title,
      prompt.content,
      prompt.createdAt,
      prompt.updatedAt || prompt.createdAt,
      JSON.stringify(prompt.tags || []),
      prompt.isFavorite ? 1 : 0,
      prompt.usageCount || 0,
      prompt.lastUsedAt || null,
      prompt.folderId || null,
      prompt.color || null
    );
  }

  /**
   * Update an existing prompt
   */
  updatePrompt(prompt: Prompt): void {
    if (!this.db) throw new Error('Database not initialized');

    const updatedAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE prompts 
      SET title = ?, content = ?, updatedAt = ?, tags = ?, isFavorite = ?, usageCount = ?, lastUsedAt = ?, folderId = ?, color = ?
      WHERE id = ?
    `);

    stmt.run(
      prompt.title,
      prompt.content,
      updatedAt,
      JSON.stringify(prompt.tags || []),
      prompt.isFavorite ? 1 : 0,
      prompt.usageCount || 0,
      prompt.lastUsedAt || null,
      prompt.folderId || null,
      prompt.color || null,
      prompt.id
    );
  }

  /**
   * Delete a prompt by ID
   */
  deletePrompt(id: string): void {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('DELETE FROM prompts WHERE id = ?');
    stmt.run(id);
  }

  /**
   * Get a prompt by ID
   */
  getPrompt(id: string): Prompt | null {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM prompts WHERE id = ?');
    const row = stmt.get(id);
    
    return row ? this.rowToPrompt(row) : null;
  }

  /**
   * Get all prompts
   */
  getAllPrompts(): Prompt[] {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM prompts ORDER BY createdAt DESC');
    const rows = stmt.all();
    
    return rows.map(row => this.rowToPrompt(row));
  }

  /**
   * Search prompts by text
   */
  searchPrompts(query: string): Prompt[] {
    if (!this.db) throw new Error('Database not initialized');

    const searchQuery = `%${query.toLowerCase()}%`;
    const stmt = this.db.prepare(`
      SELECT * FROM prompts 
      WHERE LOWER(title) LIKE ? OR LOWER(content) LIKE ? OR LOWER(tags) LIKE ?
      ORDER BY createdAt DESC
    `);
    
    const rows = stmt.all(searchQuery, searchQuery, searchQuery);
    return rows.map(row => this.rowToPrompt(row));
  }

  /**
   * Get favorite prompts
   */
  getFavoritePrompts(): Prompt[] {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare('SELECT * FROM prompts WHERE isFavorite = 1 ORDER BY createdAt DESC');
    const rows = stmt.all();
    
    return rows.map(row => this.rowToPrompt(row));
  }

  /**
   * Get recently used prompts
   */
  getRecentlyUsedPrompts(limit: number = 10): Prompt[] {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare(`
      SELECT * FROM prompts 
      WHERE lastUsedAt IS NOT NULL 
      ORDER BY lastUsedAt DESC 
      LIMIT ?
    `);
    
    const rows = stmt.all(limit);
    return rows.map(row => this.rowToPrompt(row));
  }

  /**
   * Close the database connection
   */
  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

// Export singleton instance
let serverDb: ServerDatabase | null = null;

export function getServerDb(): ServerDatabase {
  if (!serverDb) {
    serverDb = new ServerDatabase();
    serverDb.init();
  }
  return serverDb;
}
