'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Prompt } from '@/types';
import { SearchIcon } from './icons/SearchIcon';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  prompts: Prompt[];
  onSelectPrompt: (id: string) => void;
  onAddPrompt: () => void;
  onSaveAll: () => void;
}

interface Command {
  id: string;
  title: string;
  subtitle?: string;
  action: () => void;
  icon?: string;
}

const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  prompts,
  onSelectPrompt,
  onAddPrompt,
  onSaveAll,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const commands: Command[] = [
    {
      id: 'new-prompt',
      title: 'New Prompt',
      subtitle: 'Create a new prompt',
      action: () => {
        onAddPrompt();
        onClose();
      },
      icon: '➕',
    },
    {
      id: 'save-all',
      title: 'Save All',
      subtitle: 'Save all changes',
      action: () => {
        onSaveAll();
        onClose();
      },
      icon: '💾',
    },
    ...prompts.map((prompt) => ({
      id: prompt.id,
      title: prompt.title || 'Untitled Prompt',
      subtitle: prompt.content.substring(0, 60) + (prompt.content.length > 60 ? '...' : ''),
      action: () => {
        onSelectPrompt(prompt.id);
        onClose();
      },
      icon: prompt.isFavorite ? '⭐' : '📄',
    })),
  ];

  const filteredCommands = commands.filter(
    (cmd) =>
      cmd.title.toLowerCase().includes(query.toLowerCase()) ||
      cmd.subtitle?.toLowerCase().includes(query.toLowerCase())
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, filteredCommands.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && filteredCommands[selectedIndex]) {
      e.preventDefault();
      filteredCommands[selectedIndex].action();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-20 z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[32rem] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 p-4 border-b border-gray-200 dark:border-gray-700">
          <SearchIcon />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command or search prompts..."
            className="flex-1 text-lg bg-transparent focus:outline-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
          />
          <kbd className="px-2 py-1 text-xs bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded font-mono">ESC</kbd>
        </div>
        <div className="overflow-y-auto max-h-96">
          {filteredCommands.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              <div className="text-4xl mb-2">🔍</div>
              <p>No results found</p>
            </div>
          ) : (
            <ul>
              {filteredCommands.map((cmd, index) => (
                <li key={cmd.id}>
                  <button
                    onClick={cmd.action}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                      index === selectedIndex
                        ? 'bg-blue-100 dark:bg-blue-500/20'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700/50'
                    }`}
                  >
                    <span className="text-2xl shrink-0">{cmd.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white truncate">
                        {cmd.title}
                      </p>
                      {cmd.subtitle && (
                        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                          {cmd.subtitle}
                        </p>
                      )}
                    </div>
                    {index === selectedIndex && (
                      <kbd className="shrink-0 px-2 py-1 text-xs bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded font-mono">
                        ⏎
                      </kbd>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
