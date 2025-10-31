import React, { useState } from 'react';
import { Prompt } from '../types';
import { CopyIcon } from './icons/CopyIcon';
import { SaveIcon } from './icons/SaveIcon';
import { TrashIcon } from './icons/TrashIcon';
import { ClockIcon } from './icons/ClockIcon';
import { SparklesIcon } from './icons/SparklesIcon';
import ConfirmModal from './ConfirmModal';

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
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  const colors = [
    { name: 'Red', value: '#EF4444' },
    { name: 'Orange', value: '#F97316' },
    { name: 'Yellow', value: '#EAB308' },
    { name: 'Green', value: '#10B981' },
    { name: 'Blue', value: '#3B82F6' },
    { name: 'Indigo', value: '#6366F1' },
    { name: 'Purple', value: '#A855F7' },
    { name: 'Pink', value: '#EC4899' },
    { name: 'Gray', value: '#6B7280' },
  ];
  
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
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (prompt) {
      onDelete(prompt.id);
      setShowDeleteModal(false);
    }
  };

  const handleColorSelect = (color: string) => {
    if (prompt) {
      onUpdate(prompt.id, { color });
      setShowColorPicker(false);
      showToast('Color updated', 'success');
    }
  };

  const handleRemoveColor = () => {
    if (prompt) {
      onUpdate(prompt.id, { color: undefined });
      setShowColorPicker(false);
      showToast('Color removed', 'success');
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
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              {/* Color Indicator and Picker */}
              <div className="relative">
                <button
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className="w-8 h-8 rounded-full border-2 border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 transition-colors flex items-center justify-center"
                  style={{ backgroundColor: prompt.color || '#E5E7EB' }}
                  title="Change prompt color"
                >
                  {!prompt.color && (
                    <span className="text-xs text-gray-500">🎨</span>
                  )}
                </button>

                {/* Color Picker Dropdown */}
                {showColorPicker && (
                  <div className="absolute top-10 left-0 z-10 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-3 w-48">
                    <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Choose Color
                    </h4>
                    <div className="grid grid-cols-3 gap-2">
                      {colors.map((color) => (
                        <button
                          key={color.value}
                          onClick={() => handleColorSelect(color.value)}
                          className="w-12 h-12 rounded-full border-2 border-gray-200 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-400 transition-all hover:scale-110"
                          style={{ backgroundColor: color.value }}
                          title={color.name}
                        />
                      ))}
                    </div>
                    {prompt.color && (
                      <button
                        onClick={handleRemoveColor}
                        className="mt-2 w-full px-2 py-1 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                      >
                        Remove Color
                      </button>
                    )}
                  </div>
                )}
              </div>

              <input
                type="text"
                value={prompt.title || ''}
                onChange={handleTitleChange}
                placeholder="Prompt Title"
                className="flex-1 text-3xl font-bold bg-transparent focus:outline-none text-gray-900 dark:text-white"
              />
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

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete Prompt"
        message={`Are you sure you want to delete "${prompt.title}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        onConfirm={confirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
};

export default PromptEditor;