'use client';

import React, { useState, useMemo } from 'react';
import { Prompt } from '@/types';
import { PlusIcon } from './icons/PlusIcon';
import { BrainIcon } from './icons/BrainIcon';
import { SearchIcon } from './icons/SearchIcon';
import { StarIcon } from './icons/StarIcon';

interface SideNavProps {
  prompts: Prompt[];
  activePromptId: string | null;
  onSelectPrompt: (id: string) => void;
  onAddPrompt: () => void;
  onToggleFavorite: (id: string) => void;
  searchFocusTrigger?: number;
}

type FilterType = 'all' | 'favorites' | 'today';

const SideNav: React.FC<SideNavProps> = ({
  prompts,
  activePromptId,
  onSelectPrompt,
  onAddPrompt,
  onToggleFavorite,
  searchFocusTrigger = 0,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  // Focus search input when trigger changes
  React.useEffect(() => {
    if (searchFocusTrigger > 0 && searchInputRef.current) {
      searchInputRef.current.focus();
      searchInputRef.current.select();
    }
  }, [searchFocusTrigger]);

  // Filter and sort prompts
  const filteredPrompts = useMemo(() => {
    let filtered = [...prompts];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p => 
        p.title.toLowerCase().includes(query) || 
        p.content.toLowerCase().includes(query)
      );
    }

    // Date filter
    const now = new Date();
    switch (selectedFilter) {
      case 'favorites':
        filtered = filtered.filter(p => p.isFavorite);
        break;
      case 'today':
        filtered = filtered.filter(p => {
          const created = new Date(p.createdAt);
          return created.toDateString() === now.toDateString();
        });
        break;
    }

    // Sort: favorites first, then by created date
    return filtered.sort((a, b) => {
      if (a.isFavorite && !b.isFavorite) return -1;
      if (!a.isFavorite && b.isFavorite) return 1;
      
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [prompts, searchQuery, selectedFilter]);

  return (
    <aside className="w-80 shrink-0 bg-gray-50 dark:bg-gray-900/50 border-r border-gray-200 dark:border-gray-700/50 flex flex-col overflow-hidden">
      {/* Header - Fixed */}
      <div className="shrink-0 p-4 flex items-center gap-3 border-b border-gray-200 dark:border-gray-700/50 bg-gray-50 dark:bg-gray-900/50">
        <div className="bg-blue-600 p-2 rounded-lg shrink-0">
          <BrainIcon />
        </div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white truncate">Multi Draft Prompts</h1>
      </div>

      {/* New Prompt Button - Fixed */}
      <div className="shrink-0 p-4 bg-gray-50 dark:bg-gray-900/50">
        <button
          onClick={onAddPrompt}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-900 transition-all shadow-sm hover:shadow-md"
        >
          <PlusIcon />
          Add New Prompt
        </button>
      </div>

      {/* Search Bar - Fixed */}
      <div className="shrink-0 px-4 pb-3 bg-gray-50 dark:bg-gray-900/50">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            <SearchIcon />
          </div>
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search prompts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 transition-all"
          />
        </div>
      </div>

      {/* Filter Buttons - Fixed */}
      <div className="shrink-0 px-4 pb-3 bg-gray-50 dark:bg-gray-900/50">
        <div className="flex flex-wrap gap-2">
          {(['all', 'favorites', 'today'] as FilterType[]).map((filter) => (
            <button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                selectedFilter === filter
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Prompts List - Scrollable */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 pb-4 bg-gray-50 dark:bg-gray-900/50">
        <div className="sticky top-0 bg-gray-50 dark:bg-gray-900/50 py-2 mb-2 z-10">
          <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
            All Prompts ({filteredPrompts.length})
          </h3>
        </div>
        {filteredPrompts.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <div className="text-4xl mb-3">📝</div>
            <p className="text-sm">No prompts found</p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {filteredPrompts.map((prompt) => (
              <li key={prompt.id}>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onSelectPrompt(prompt.id)}
                    className={`flex-1 text-left px-3 py-2.5 rounded-lg text-sm transition-all min-w-0 group ${
                      activePromptId === prompt.id
                        ? 'bg-blue-100 text-blue-900 dark:bg-blue-500/20 dark:text-blue-200 shadow-sm'
                        : 'text-gray-700 hover:bg-gray-200/70 dark:text-gray-300 dark:hover:bg-gray-700/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {/* Color Dot */}
                      {prompt.color && (
                        <div
                          className="w-3 h-3 rounded-full shrink-0 border-2 border-white dark:border-gray-800 shadow-sm"
                          style={{ backgroundColor: prompt.color }}
                        />
                      )}
                      <p className="font-semibold truncate flex-1 min-w-0">
                        {prompt.title || 'Untitled Prompt'}
                      </p>
                      {prompt.isFavorite && (
                        <div className="shrink-0 text-yellow-500">
                          <StarIcon filled />
                        </div>
                      )}
                    </div>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(prompt.id);
                    }}
                    className={`shrink-0 p-2 rounded-lg transition-all hover:scale-110 active:scale-95 ${
                      prompt.isFavorite
                        ? 'text-yellow-500 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
                        : 'text-gray-400 hover:text-yellow-500 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                    title={prompt.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <StarIcon filled={prompt.isFavorite} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
};

export default SideNav;
