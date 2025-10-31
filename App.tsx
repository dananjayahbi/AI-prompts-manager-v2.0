import React, { useState, useEffect, useCallback, useRef } from 'react';
import SideNav from './components/SideNav';
import PromptEditor from './components/PromptEditor';
import { Prompt } from './types';
import Toast from './components/Toast';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { db } from './utils/database';

interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

const App: React.FC = () => {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [dirtyPromptIds, setDirtyPromptIds] = useState<Set<string>>(new Set());
  const [lastSaveTime, setLastSaveTime] = useState<Date | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isRefining, setIsRefining] = useState(false);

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
          const response = await fetch('./data/prompts.json');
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
      localStorage.setItem('ai-prompt-manager-prompts', JSON.stringify(newPrompts));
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

    const apiKey = process.env.API_KEY;
    if (!apiKey || apiKey === 'your_api_key_here') {
        showToast('Please set your GEMINI_API_KEY in .env.local file', 'error');
        return;
    }

    setIsRefining(true);
    showToast('Refining prompt with AI...', 'info');

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        // Try gemini-1.5-flash first (free tier friendly), fallback to pro if needed
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });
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
    <>
      <div className="flex h-screen font-sans text-gray-800 dark:text-gray-200">
        <SideNav
          prompts={prompts}
          activePromptId={activePromptId}
          onSelectPrompt={setActivePromptId}
          onAddPrompt={handleAddPrompt}
        />
        <main className="flex-1 flex flex-col bg-white dark:bg-gray-800">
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
      <div className="absolute top-0 right-0 p-4 space-y-2 overflow-hidden w-full max-w-xs">
        {toasts.map(toast => (
          <Toast key={toast.id} message={toast.message} type={toast.type} />
        ))}
      </div>
    </>
  );
};

export default App;