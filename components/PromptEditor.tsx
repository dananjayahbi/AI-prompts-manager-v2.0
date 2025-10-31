import React, { useState } from 'react';
import { Prompt } from '../types';
import { CopyIcon } from './icons/CopyIcon';
import { SaveIcon } from './icons/SaveIcon';
import { TrashIcon } from './icons/TrashIcon';
import { ClockIcon } from './icons/ClockIcon';
import { SparklesIcon } from './icons/SparklesIcon';
import { TagIcon } from './icons/TagIcon';

interface PromptEditorProps {
  prompt: Prompt | null;
  onUpdate: (promptId: string, newValues: Partial<Omit<Prompt, 'id' | 'createdAt'>>) => void;
  onDelete: (id: string) => void;
  onSaveAll: () => void;
  onRefine: (id: string) => void;
  isRefining: boolean;
  draftCount: number;
  unsavedCount: number;
  lastSaveTime: Date | null;
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

const PromptEditor: React.FC<PromptEditorProps> = ({ 
    prompt, onUpdate, onDelete, onSaveAll, onRefine, isRefining,
    draftCount, unsavedCount, lastSaveTime, showToast
}) => {
  const staticCommand = "python /e/My_GitHub_Repos/flow/flow.py";
  const [newTag, setNewTag] = useState('');
  
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if(prompt) onUpdate(prompt.id, { title: e.target.value });
  };
  
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if(prompt) onUpdate(prompt.id, { content: e.target.value });
  };

  const handleCopy = (text: string, successMessage: string) => {
    navigator.clipboard.writeText(text);
    showToast(successMessage, 'success');
  };

  const handleDelete = () => {
    if (prompt && window.confirm(`Are you sure you want to delete "${prompt.title}"?`)) {
      onDelete(prompt.id);
    }
  };

  const handleAddTag = () => {
    if (!prompt || !newTag.trim()) return;
    
    const tags = prompt.tags || [];
    const tag = newTag.trim().toLowerCase();
    
    if (!tags.includes(tag)) {
      onUpdate(prompt.id, { tags: [...tags, tag] });
      showToast('Tag added', 'success');
    }
    setNewTag('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    if (!prompt) return;
    const tags = prompt.tags || [];
    onUpdate(prompt.id, { tags: tags.filter(t => t !== tagToRemove) });
    showToast('Tag removed', 'success');
  };

  const handleTagKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  if (!prompt) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
        <p>Select a prompt from the list or create a new one.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col p-6 overflow-hidden">
      <header className="flex-shrink-0 mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-start justify-between">
          <div>
            <input
              type="text"
              value={prompt.title || ''}
              onChange={handleTitleChange}
              placeholder="Prompt Title"
              className="text-3xl font-bold bg-transparent focus:outline-none w-full text-gray-900 dark:text-white mb-2"
            />
            
            {/* Tags Section */}
            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                <TagIcon />
                <span>Tags:</span>
              </div>
              <div className="flex flex-wrap gap-1.5 items-center">
                {(prompt.tags || []).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-md bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
                  >
                    {tag}
                    <button
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-blue-600 dark:hover:text-blue-200"
                    >
                      ×
                    </button>
                  </span>
                ))}
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyPress={handleTagKeyPress}
                    placeholder="Add tag..."
                    className="text-xs px-2 py-0.5 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white dark:bg-gray-800 w-24"
                  />
                  <button
                    onClick={handleAddTag}
                    className="text-xs px-2 py-0.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

             <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 gap-4">
               <div className="flex items-center gap-1.5">
                <ClockIcon />
                <span>Last auto-save: {lastSaveTime ? lastSaveTime.toLocaleTimeString() : 'N/A'}</span>
               </div>
               <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full dark:bg-blue-900 dark:text-blue-300">{draftCount} drafts</span>
               {unsavedCount > 0 && <span className="bg-yellow-100 text-yellow-800 text-xs font-medium px-2.5 py-0.5 rounded-full dark:bg-yellow-900 dark:text-yellow-300">Unsaved changes</span>}
            </div>
          </div>
          <button
            onClick={onSaveAll}
            className="px-4 py-2 text-sm flex items-center gap-2 font-medium text-blue-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-blue-300 dark:hover:bg-gray-600 dark:focus:ring-offset-gray-800 transition-colors"
            >
            <SaveIcon />
            Save All
          </button>
        </div>
      </header>
      
      <div className="my-4 p-3 bg-gray-100 dark:bg-gray-900/50 rounded-lg flex items-center justify-between">
        <code className="text-sm text-gray-700 dark:text-gray-300">{staticCommand}</code>
        <button
            onClick={() => handleCopy(staticCommand, 'Command copied!')}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Copy command"
        >
            <CopyIcon />
        </button>
      </div>

      <div className="relative flex-1 flex flex-col">
        <div className="flex-shrink-0 flex items-center gap-2 mb-2">
            <button
                onClick={() => onRefine(prompt.id)}
                disabled={isRefining}
                className="px-3 py-1.5 text-sm flex items-center gap-2 font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-gray-800 transition-colors disabled:bg-indigo-400 disabled:cursor-not-allowed"
                title="Refine with AI"
            >
                <SparklesIcon />
                {isRefining ? 'Refining...' : 'Refine with AI'}
            </button>
            <button
                onClick={() => handleCopy(prompt.content || '', 'Prompt copied!')}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Copy prompt"
            >
                <CopyIcon />
            </button>
             <button
                onClick={handleDelete}
                className="p-2 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 rounded-lg transition-colors"
                title="Delete prompt"
            >
                <TrashIcon />
            </button>
        </div>
        <textarea
          value={prompt.content || ''}
          onChange={handleContentChange}
          placeholder="Write your prompt here..."
          className="w-full h-full p-4 text-base bg-transparent resize-none focus:outline-none rounded-lg text-gray-800 dark:text-gray-300 leading-relaxed border border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-indigo-500"
        />
      </div>
    </div>
  );
};

export default PromptEditor;