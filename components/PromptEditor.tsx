'use client';

import React, { useState } from 'react';
import { Prompt } from '@/types';
import { CopyIcon } from './icons/CopyIcon';
import { SaveIcon } from './icons/SaveIcon';
import { TrashIcon } from './icons/TrashIcon';
import { ClockIcon } from './icons/ClockIcon';
import { SparklesIcon } from './icons/SparklesIcon';
import ConfirmModal from './ConfirmModal';
import ColorPicker from './ColorPicker';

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
      <div className="h-full w-full flex items-center justify-center p-8 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900">
        <div className="text-center max-w-md">
          <div className="mb-6 text-7xl animate-bounce">📝</div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-3">
            No Prompt Selected
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            Select a prompt from the sidebar or create a new one to get started.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col overflow-hidden">
      {/* Header Section - Fixed */}
      <div className="shrink-0 px-6 pt-6 pb-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="flex items-start justify-between gap-4">
          {/* Title and Metadata */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-3">
              {/* Color Picker */}
              <div className="relative shrink-0">
                <button
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className="w-10 h-10 rounded-full border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 hover:scale-110 transition-all flex items-center justify-center shadow-sm"
                  style={{ backgroundColor: prompt.color || '#E5E7EB' }}
                  title="Change prompt color"
                >
                  {!prompt.color && (
                    <span className="text-sm">🎨</span>
                  )}
                </button>

                {/* Color Picker Component */}
                {showColorPicker && (
                  <ColorPicker
                    currentColor={prompt.color}
                    onColorSelect={handleColorSelect}
                    onRemoveColor={handleRemoveColor}
                    onClose={() => setShowColorPicker(false)}
                  />
                )}
              </div>

              {/* Title Input */}
              <input
                type="text"
                value={prompt.title || ''}
                onChange={handleTitleChange}
                placeholder="Prompt Title"
                className="flex-1 text-3xl font-bold bg-transparent focus:outline-none text-gray-900 dark:text-white min-w-0 placeholder-gray-400 dark:placeholder-gray-600"
              />
            </div>

            {/* Metadata Row */}
            <div className="flex items-center flex-wrap text-sm text-gray-500 dark:text-gray-400 gap-4">
              <div className="flex items-center gap-2">
                <ClockIcon />
                <span className="text-xs">
                  Auto-save: <span className="font-medium">{lastSaveTime ? lastSaveTime.toLocaleTimeString() : 'Never'}</span>
                </span>
              </div>
              <span className="px-2.5 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full dark:bg-blue-900/30 dark:text-blue-300">
                {draftCount} draft{draftCount !== 1 ? 's' : ''}
              </span>
              {unsavedCount > 0 && (
                <span className="px-2.5 py-1 bg-yellow-100 text-yellow-800 text-xs font-semibold rounded-full dark:bg-yellow-900/30 dark:text-yellow-300 animate-pulse">
                  {unsavedCount} unsaved
                </span>
              )}
            </div>
          </div>

          {/* Save Button */}
          <button
            onClick={onSaveAll}
            className="shrink-0 px-5 py-2.5 text-sm flex items-center gap-2 font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 hover:shadow-lg active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800 transition-all shadow-md"
          >
            <SaveIcon />
            Save All
          </button>
        </div>
      </div>

      {/* Command Display - Fixed */}
      <div className="shrink-0 mx-6 mt-4 p-4 bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-900/50 dark:to-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3 shadow-sm">
        <code className="text-sm text-gray-700 dark:text-gray-300 flex-1 overflow-x-auto whitespace-nowrap font-mono">
          {staticCommand}
        </code>
        <button
          onClick={() => handleCopy(staticCommand, 'Command copied!')}
          className="shrink-0 p-2.5 text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-white dark:hover:bg-gray-700 rounded-lg transition-all hover:scale-110 active:scale-95"
          title="Copy command"
        >
          <CopyIcon />
        </button>
      </div>

      {/* Editor Area - Scrollable */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden px-6 pb-6">
        {/* Action Buttons - Fixed */}
        <div className="shrink-0 flex items-center gap-2 my-4">
          <button
            onClick={() => onRefine(prompt.id)}
            disabled={isRefining}
            className="px-4 py-2 text-sm flex items-center gap-2 font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg hover:from-indigo-700 hover:to-purple-700 hover:shadow-lg active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-gray-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            title="Refine with AI"
          >
            <SparklesIcon />
            {isRefining ? 'Refining...' : 'Refine with AI'}
          </button>
          <button
            onClick={() => handleCopy(prompt.content || '', 'Prompt copied!')}
            className="p-2.5 text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all hover:scale-110 active:scale-95"
            title="Copy prompt content"
          >
            <CopyIcon />
          </button>
          <button
            onClick={handleDelete}
            className="p-2.5 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all hover:scale-110 active:scale-95"
            title="Delete prompt"
          >
            <TrashIcon />
          </button>
        </div>

        {/* Text Editor - Flexible & Scrollable */}
        <div className="flex-1 min-h-0 relative">
          <textarea
            value={prompt.content || ''}
            onChange={handleContentChange}
            placeholder="Write your prompt here...&#10;&#10;💡 Tip: Use Ctrl+Enter to save quickly"
            className="absolute inset-0 w-full h-full p-5 text-base bg-white dark:bg-gray-900/30 resize-none focus:outline-none rounded-xl text-gray-800 dark:text-gray-300 leading-relaxed border-2 border-gray-200 dark:border-gray-700 focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/20 overflow-y-auto transition-all placeholder-gray-400 dark:placeholder-gray-600 shadow-inner"
          />
        </div>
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
