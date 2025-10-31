/**
 * Database utility using IndexedDB for browser-based SQLite-like storage
 * Provides a clean API for managing prompts with support for tags, search, and metadata
 */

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

export interface PromptFolder {
  id: string;
  name: string;
  createdAt: string;
  order: number;
}

const DB_NAME = 'AIPromptManagerDB';
const DB_VERSION = 1;
const PROMPTS_STORE = 'prompts';
const FOLDERS_STORE = 'folders';

class PromptDatabase {
  private db: IDBDatabase | null = null;

  /**
   * Initialize the database and create object stores
   */
  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create prompts store
        if (!db.objectStoreNames.contains(PROMPTS_STORE)) {
          const promptStore = db.createObjectStore(PROMPTS_STORE, { keyPath: 'id' });
          promptStore.createIndex('title', 'title', { unique: false });
          promptStore.createIndex('createdAt', 'createdAt', { unique: false });
          promptStore.createIndex('updatedAt', 'updatedAt', { unique: false });
          promptStore.createIndex('isFavorite', 'isFavorite', { unique: false });
          promptStore.createIndex('lastUsedAt', 'lastUsedAt', { unique: false });
          promptStore.createIndex('folderId', 'folderId', { unique: false });
          promptStore.createIndex('tags', 'tags', { unique: false, multiEntry: true });
        }

        // Create folders store
        if (!db.objectStoreNames.contains(FOLDERS_STORE)) {
          const folderStore = db.createObjectStore(FOLDERS_STORE, { keyPath: 'id' });
          folderStore.createIndex('order', 'order', { unique: false });
        }
      };
    });
  }

  /**
   * Migrate data from localStorage to IndexedDB
   */
  async migrateFromLocalStorage(): Promise<boolean> {
    try {
      const localData = localStorage.getItem('ai-prompt-manager-prompts');
      if (!localData) return false;

      const prompts: Prompt[] = JSON.parse(localData);
      if (!Array.isArray(prompts) || prompts.length === 0) return false;

      // Check if we already have data in IndexedDB
      const existingPrompts = await this.getAllPrompts();
      if (existingPrompts.length > 0) {
        console.log('IndexedDB already has data, skipping migration');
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

      console.log(`Successfully migrated ${prompts.length} prompts from localStorage`);
      
      // Keep localStorage as backup for now
      // localStorage.removeItem('ai-prompt-manager-prompts');
      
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

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROMPTS_STORE], 'readwrite');
      const store = transaction.objectStore(PROMPTS_STORE);
      const request = store.add(prompt);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Update an existing prompt
   */
  async updatePrompt(prompt: Prompt): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROMPTS_STORE], 'readwrite');
      const store = transaction.objectStore(PROMPTS_STORE);
      const request = store.put({ ...prompt, updatedAt: new Date().toISOString() });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Delete a prompt by ID
   */
  async deletePrompt(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROMPTS_STORE], 'readwrite');
      const store = transaction.objectStore(PROMPTS_STORE);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get a prompt by ID
   */
  async getPrompt(id: string): Promise<Prompt | null> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROMPTS_STORE], 'readonly');
      const store = transaction.objectStore(PROMPTS_STORE);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get all prompts
   */
  async getAllPrompts(): Promise<Prompt[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROMPTS_STORE], 'readonly');
      const store = transaction.objectStore(PROMPTS_STORE);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Search prompts by text (title or content)
   */
  async searchPrompts(query: string): Promise<Prompt[]> {
    const allPrompts = await this.getAllPrompts();
    const lowerQuery = query.toLowerCase();

    return allPrompts.filter(
      (prompt) =>
        prompt.title.toLowerCase().includes(lowerQuery) ||
        prompt.content.toLowerCase().includes(lowerQuery) ||
        prompt.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery))
    );
  }

  /**
   * Get prompts by tag
   */
  async getPromptsByTag(tag: string): Promise<Prompt[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROMPTS_STORE], 'readonly');
      const store = transaction.objectStore(PROMPTS_STORE);
      const index = store.index('tags');
      const request = index.getAll(tag);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Get favorite prompts
   */
  async getFavoritePrompts(): Promise<Prompt[]> {
    const allPrompts = await this.getAllPrompts();
    return allPrompts.filter((p) => p.isFavorite === true);
  }

  /**
   * Get recently used prompts
   */
  async getRecentlyUsedPrompts(limit: number = 10): Promise<Prompt[]> {
    const allPrompts = await this.getAllPrompts();
    return allPrompts
      .filter((p) => p.lastUsedAt)
      .sort((a, b) => new Date(b.lastUsedAt!).getTime() - new Date(a.lastUsedAt!).getTime())
      .slice(0, limit);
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
   * Increment usage count and update last used time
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
   * Get prompts by folder
   */
  async getPromptsByFolder(folderId: string): Promise<Prompt[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([PROMPTS_STORE], 'readonly');
      const store = transaction.objectStore(PROMPTS_STORE);
      const index = store.index('folderId');
      const request = index.getAll(folderId);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * Backup all data to JSON
   */
  async backupToJSON(): Promise<string> {
    const prompts = await this.getAllPrompts();
    return JSON.stringify(prompts, null, 2);
  }

  /**
   * Restore data from JSON
   */
  async restoreFromJSON(json: string): Promise<void> {
    const prompts: Prompt[] = JSON.parse(json);
    for (const prompt of prompts) {
      await this.updatePrompt(prompt);
    }
  }
}

// Export singleton instance
export const db = new PromptDatabase();
