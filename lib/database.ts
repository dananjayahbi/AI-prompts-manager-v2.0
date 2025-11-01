/**
 * Database utility for Next.js
 * Uses better-sqlite3 for server-side operations
 * Uses fetch API for client-side operations (calls Next.js API routes)
 */

import { Prompt } from '@/types';

const API_BASE_URL = '/api';

export class Database {
  private isServer = typeof window === 'undefined';

  /**
   * Initialize database
   */
  async init(): Promise<void> {
    if (this.isServer) {
      // Server-side: database is initialized in API routes
      return;
    }
    
    // Client-side: check API connection
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      if (!response.ok) {
        throw new Error('API server not reachable');
      }
      console.log('✅ Connected to API server');
    } catch (error) {
      console.error('❌ Failed to connect to API server:', error);
      throw error;
    }
  }

  /**
   * Migrate data from localStorage to backend
   */
  async migrateFromLocalStorage(): Promise<boolean> {
    if (this.isServer) return false;
    
    try {
      const localData = localStorage.getItem('ai-prompt-manager-prompts');
      if (!localData) return false;

      const prompts: Prompt[] = JSON.parse(localData);
      if (!Array.isArray(prompts) || prompts.length === 0) return false;

      // Check if we already have data in backend
      const existingPrompts = await this.getAllPrompts();
      if (existingPrompts.length > 0) {
        console.log('Backend already has data, skipping migration');
        return false;
      }

      // Migrate each prompt
      let migrated = 0;
      for (const prompt of prompts) {
        try {
          await this.addPrompt({
            ...prompt,
            tags: prompt.tags || [],
            isFavorite: prompt.isFavorite || false,
            usageCount: prompt.usageCount || 0,
            updatedAt: prompt.updatedAt || prompt.createdAt,
          });
          migrated++;
        } catch (error) {
          console.error(`Failed to migrate prompt ${prompt.id}:`, error);
        }
      }

      console.log(`✅ Successfully migrated ${migrated} prompts from localStorage to database`);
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
    const response = await fetch(`${API_BASE_URL}/prompts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(prompt),
    });

    if (!response.ok) {
      throw new Error(`Failed to add prompt: ${response.statusText}`);
    }
  }

  /**
   * Update an existing prompt
   */
  async updatePrompt(prompt: Prompt): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/prompts/${prompt.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(prompt),
    });

    if (!response.ok) {
      throw new Error(`Failed to update prompt: ${response.statusText}`);
    }
  }

  /**
   * Delete a prompt by ID
   */
  async deletePrompt(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/prompts/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error(`Failed to delete prompt: ${response.statusText}`);
    }
  }

  /**
   * Get a prompt by ID
   */
  async getPrompt(id: string): Promise<Prompt | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/prompts/${id}`);
      if (response.status === 404) {
        return null;
      }
      if (!response.ok) {
        throw new Error(`Failed to get prompt: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error getting prompt:', error);
      return null;
    }
  }

  /**
   * Get all prompts
   */
  async getAllPrompts(): Promise<Prompt[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/prompts`);
      if (!response.ok) {
        throw new Error(`Failed to get prompts: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error getting prompts:', error);
      return [];
    }
  }

  /**
   * Search prompts by text (title or content)
   */
  async searchPrompts(query: string): Promise<Prompt[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/prompts/search/${encodeURIComponent(query)}`);
      if (!response.ok) {
        throw new Error(`Failed to search prompts: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error searching prompts:', error);
      return [];
    }
  }

  /**
   * Get prompts by tag
   */
  async getPromptsByTag(tag: string): Promise<Prompt[]> {
    const allPrompts = await this.getAllPrompts();
    return allPrompts.filter(p => p.tags?.includes(tag));
  }

  /**
   * Get favorite prompts
   */
  async getFavoritePrompts(): Promise<Prompt[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/prompts/filter/favorites`);
      if (!response.ok) {
        throw new Error(`Failed to get favorites: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error getting favorites:', error);
      return [];
    }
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
   * Get prompts by folder
   */
  async getPromptsByFolder(folderId: string): Promise<Prompt[]> {
    const allPrompts = await this.getAllPrompts();
    return allPrompts.filter(p => p.folderId === folderId);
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
      await this.addPrompt(prompt);
    }
  }
}

// Export singleton instance
export const db = new Database();
