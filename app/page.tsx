'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import SideNav from '@/components/SideNav';
import PromptEditor from '@/components/PromptEditor';
import CommandPalette from '@/components/CommandPalette';
import KeyboardShortcutsHelp from '@/components/KeyboardShortcutsHelp';
import { Prompt } from '@/types';
import Toast from '@/components/Toast';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { db } from '@/lib/database';

interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function Home() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [dirtyPromptIds, setDirtyPromptIds] = useState<Set<string>>(new Set());
  const [lastSaveTime, setLastSaveTime] = useState<Date | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isRefining, setIsRefining] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isShortcutsHelpOpen, setIsShortcutsHelpOpen] = useState(false);
  const [searchFocusTrigger, setSearchFocusTrigger] = useState(0);

  const promptsRef = useRef(prompts);
  const dirtyPromptIdsRef = useRef(dirtyPromptIds);

  useEffect(() => {
    promptsRef.current = prompts;
    dirtyPromptIdsRef.current = dirtyPromptIds;
  }, [prompts, dirtyPromptIds]);

  const showToast = useCallback((message: string, type: ToastMessage['type']) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  useEffect(() => {
    const loadPrompts = async () => {
      try {
        // Initialize database
        await db.init();
        
        // Migrate from localStorage if needed
        await db.migrateFromLocalStorage();
        
        // Load prompts from database
        const loadedPrompts = await db.getAllPrompts();
        
        if (loadedPrompts.length > 0) {
          setPrompts(loadedPrompts);
          // Set active prompt to the most recent one
          const sorted = [...loadedPrompts].sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setActivePromptId(sorted[0].id);
        } else {
          // Load initial data from JSON if database is empty
          const response = await fetch('/data/prompts.json');
          if (!response.ok) throw new Error('Failed to fetch initial prompts');
          const initialPrompts = await response.json();
          
          // Save to database
          for (const prompt of initialPrompts) {
            await db.addPrompt(prompt);
          }
          
          setPrompts(initialPrompts);
          if (initialPrompts.length > 0) setActivePromptId(initialPrompts[0].id);
        }
      } catch (error) {
        console.error("Failed to load prompts:", error);
        setPrompts([]);
        showToast('Could not load prompts.', 'error');
      }
    };
    loadPrompts();
  }, [showToast]);
  
  const savePromptsToStorage = useCallback(async (newPrompts: Prompt[]) => {
    try {
      // Save all prompts to database
      for (const prompt of newPrompts) {
        await db.updatePrompt(prompt);
      }
      
      // Keep localStorage as backup
      if (typeof window !== 'undefined') {
        localStorage.setItem('ai-prompt-manager-prompts', JSON.stringify(newPrompts));
      }
    } catch (error) {
      console.error("Failed to save prompts:", error);
      showToast('Failed to save prompts.', 'error');
    }
  }, [showToast]);

  const handleSaveAll = useCallback(async () => {
    await savePromptsToStorage(promptsRef.current);
    setDirtyPromptIds(new Set());
    setLastSaveTime(new Date());
    showToast('All changes saved!', 'success');
  }, [savePromptsToStorage, showToast]);

  useEffect(() => {
    const interval = setInterval(async () => {
      if (dirtyPromptIdsRef.current.size > 0) {
        await savePromptsToStorage(promptsRef.current);
        setDirtyPromptIds(new Set());
        setLastSaveTime(new Date());
        showToast('Changes auto-saved', 'info');
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [savePromptsToStorage, showToast]);

  const handleAddPrompt = useCallback(async () => {
    const newPrompt: Prompt = {
      id: `prompt_${Date.now()}`,
      title: 'Untitled Prompt',
      content: '',
      createdAt: new Date().toISOString(),
      tags: [],
      isFavorite: false,
      usageCount: 0,
    };
    
    await db.addPrompt(newPrompt);
    setPrompts(prev => [newPrompt, ...prev]);
    setActivePromptId(newPrompt.id);
    setDirtyPromptIds(prev => new Set(prev).add(newPrompt.id));
  }, []);

  const handleUpdatePrompt = useCallback(async (promptId: string, newValues: Partial<Omit<Prompt, 'id' | 'createdAt'>>) => {
    setPrompts(prompts => prompts.map(p => (p.id === promptId ? { ...p, ...newValues } : p)));
    setDirtyPromptIds(prev => new Set(prev).add(promptId));
    
    // Update in database
    const prompt = promptsRef.current.find(p => p.id === promptId);
    if (prompt) {
      await db.updatePrompt({ ...prompt, ...newValues });
    }
  }, []);

  const handleToggleFavorite = useCallback(async (promptId: string) => {
    const prompt = promptsRef.current.find(p => p.id === promptId);
    if (prompt) {
      const newValue = !prompt.isFavorite;
      await handleUpdatePrompt(promptId, { isFavorite: newValue });
      showToast(newValue ? 'Added to favorites' : 'Removed from favorites', 'success');
    }
  }, [handleUpdatePrompt, showToast]);

  const handleSelectPrompt = useCallback(async (promptId: string) => {
    setActivePromptId(promptId);
  }, []);

  const handleDuplicatePrompt = useCallback(async () => {
    if (!activePromptId) {
      showToast('No prompt selected to duplicate', 'error');
      return;
    }

    const promptToDuplicate = promptsRef.current.find(p => p.id === activePromptId);
    if (!promptToDuplicate) return;

    const newPrompt: Prompt = {
      ...promptToDuplicate,
      id: `prompt_${Date.now()}`,
      title: `${promptToDuplicate.title} (Copy)`,
      createdAt: new Date().toISOString(),
      lastUsedAt: undefined,
    };

    await db.addPrompt(newPrompt);
    setPrompts(prev => [newPrompt, ...prev]);
    setActivePromptId(newPrompt.id);
    setDirtyPromptIds(prev => new Set(prev).add(newPrompt.id));
    showToast('Prompt duplicated', 'success');
  }, [activePromptId, showToast]);

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in input/textarea (except for specific shortcuts)
      const target = e.target as HTMLElement;
      const isInputField = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';

      // Command Palette - Ctrl+K
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        e.stopPropagation();
        setIsCommandPaletteOpen(true);
        return;
      }

      // Help - ?
      if (e.key === '?' && !isInputField) {
        e.preventDefault();
        setIsShortcutsHelpOpen(true);
        return;
      }

      // Close modals - Escape
      if (e.key === 'Escape') {
        setIsCommandPaletteOpen(false);
        setIsShortcutsHelpOpen(false);
        return;
      }

      // New Prompt - Ctrl+N
      if ((e.ctrlKey || e.metaKey) && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        e.stopPropagation();
        handleAddPrompt();
        return;
      }

      // Save All - Ctrl+S
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        e.stopPropagation();
        handleSaveAll();
        return;
      }

      // Focus Search - Ctrl+F
      if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        e.stopPropagation();
        setSearchFocusTrigger(prev => prev + 1);
        return;
      }

      // Duplicate - Ctrl+D
      if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        e.stopPropagation();
        handleDuplicatePrompt();
        return;
      }

      // Quick switch - Ctrl+1-9
      if ((e.ctrlKey || e.metaKey) && e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        const index = parseInt(e.key) - 1;
        const sorted = [...promptsRef.current].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        if (sorted[index]) {
          handleSelectPrompt(sorted[index].id);
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleAddPrompt, handleSaveAll, handleDuplicatePrompt, handleSelectPrompt]);

  const handleDeletePrompt = useCallback(async (id: string) => {
    // Delete from database
    await db.deletePrompt(id);
    
    setPrompts(prevPrompts => {
        const updatedPrompts = prevPrompts.filter(p => p.id !== id);
        savePromptsToStorage(updatedPrompts);
        
        setActivePromptId(prevActiveId => {
            if (prevActiveId === id) {
                // Determine the next active prompt based on sorted order
                const sorted = [...updatedPrompts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                return sorted.length > 0 ? sorted[0].id : null;
            }
            return prevActiveId;
        });
        
        return updatedPrompts;
    });

    setDirtyPromptIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
    });

    showToast('Prompt deleted.', 'success');
  }, [savePromptsToStorage, showToast]);

  const handleRefinePrompt = useCallback(async (promptId: string) => {
    const promptToRefine = promptsRef.current.find(p => p.id === promptId);
    if (!promptToRefine || !promptToRefine.content) {
        showToast('Cannot refine an empty prompt.', 'error');
        return;
    }

    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_api_key_here') {
        showToast('Please set your NEXT_PUBLIC_GEMINI_API_KEY in .env.local file', 'error');
        return;
    }

    setIsRefining(true);
    showToast('Refining prompt with AI...', 'info');

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
        const fullPrompt = `You are an expert in crafting effective AI prompts. Your task is to refine the following user-provided prompt to make it clearer, more concise, and optimized for generating high-quality code. Do not add any conversational fluff or explanations, just return the refined prompt text.\n\nOriginal Prompt:\n---\n${promptToRefine.content}`;
        
        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        const refinedContent = response.text();
        handleUpdatePrompt(promptId, { content: refinedContent });
        showToast('Prompt refined successfully!', 'success');

    } catch (error: any) {
        console.error("Failed to refine prompt:", error);
        
        // Provide more specific error messages
        if (error.message?.includes('quota') || error.message?.includes('RATE_LIMIT')) {
            showToast('API quota exceeded. Please wait a moment or check your API key limits.', 'error');
        } else if (error.message?.includes('API_KEY_INVALID')) {
            showToast('Invalid API key. Please check your .env.local file.', 'error');
        } else if (error.message?.includes('fetch')) {
            showToast('Network error. Please check your connection.', 'error');
        } else {
            showToast('Failed to refine prompt. Check console for details.', 'error');
        }
    } finally {
        setIsRefining(false);
    }
  }, [handleUpdatePrompt, showToast]);

  const activePrompt = prompts.find(p => p.id === activePromptId) || null;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-gray-100 dark:bg-gray-900">
      {/* Main Application Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar - Fixed Width */}
        <SideNav
          prompts={prompts}
          activePromptId={activePromptId}
          onSelectPrompt={handleSelectPrompt}
          onAddPrompt={handleAddPrompt}
          onToggleFavorite={handleToggleFavorite}
          searchFocusTrigger={searchFocusTrigger}
        />
        
        {/* Main Content Area - Flexible */}
        <main className="flex-1 flex flex-col overflow-hidden bg-white dark:bg-gray-800">
          <PromptEditor
            key={activePrompt?.id || 'empty'}
            prompt={activePrompt}
            onUpdate={handleUpdatePrompt}
            onDelete={handleDeletePrompt}
            onSaveAll={handleSaveAll}
            onRefine={handleRefinePrompt}
            isRefining={isRefining}
            draftCount={prompts.length}
            unsavedCount={dirtyPromptIds.size}
            lastSaveTime={lastSaveTime}
            showToast={showToast}
          />
        </main>
      </div>
      
      {/* Overlays and Modals */}
      {isCommandPaletteOpen && (
        <CommandPalette
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
          prompts={prompts}
          onSelectPrompt={handleSelectPrompt}
          onAddPrompt={handleAddPrompt}
          onSaveAll={handleSaveAll}
        />
      )}

      {isShortcutsHelpOpen && (
        <KeyboardShortcutsHelp
          isOpen={isShortcutsHelpOpen}
          onClose={() => setIsShortcutsHelpOpen(false)}
        />
      )}

      {/* Toast Notifications - Top Right */}
      {toasts.length > 0 && (
        <div className="fixed top-4 right-4 z-[60] pointer-events-none">
          <div className="flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
            {toasts.map(toast => (
              <div key={toast.id} className="pointer-events-auto animate-in slide-in-from-right duration-300">
                <Toast message={toast.message} type={toast.type} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Help Button - Bottom Right */}
      <button
        onClick={() => setIsShortcutsHelpOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-xl hover:shadow-2xl hover:bg-blue-700 hover:scale-110 active:scale-95 focus:outline-none focus:ring-4 focus:ring-blue-500/50 transition-all duration-200 flex items-center justify-center text-xl font-bold z-40"
        title="Keyboard Shortcuts (Press ?)"
        aria-label="Show keyboard shortcuts"
      >
        ?
      </button>
    </div>
  );
}
