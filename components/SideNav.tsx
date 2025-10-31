import React from 'react';
import { Prompt } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { BrainIcon } from './icons/BrainIcon';

interface SideNavProps {
  prompts: Prompt[];
  activePromptId: string | null;
  onSelectPrompt: (id: string) => void;
  onAddPrompt: () => void;
}

const SideNav: React.FC<SideNavProps> = ({
  prompts,
  activePromptId,
  onSelectPrompt,
  onAddPrompt,
}) => {
  const sortedPrompts = [...prompts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <aside className="w-80 bg-gray-50 dark:bg-gray-900/50 border-r border-gray-200 dark:border-gray-700/50 flex flex-col">
      <div className="p-4 flex items-center gap-3 border-b border-gray-200 dark:border-gray-700/50">
        <div className="bg-blue-600 p-2 rounded-lg">
          <BrainIcon />
        </div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Multi Draft Prompts</h1>
      </div>
      <div className="p-4">
        <button
          onClick={onAddPrompt}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800 transition-colors"
        >
          <PlusIcon />
          Add New Prompt
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-4 pb-4">
        <ul>
          {sortedPrompts.map((prompt) => (
            <li key={prompt.id} className="mb-1">
              <button
                onClick={() => onSelectPrompt(prompt.id)}
                className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                  activePromptId === prompt.id
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300'
                    : 'text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700'
                }`}
              >
                <p className="font-semibold truncate">{prompt.title || 'Untitled Prompt'}</p>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};

export default SideNav;