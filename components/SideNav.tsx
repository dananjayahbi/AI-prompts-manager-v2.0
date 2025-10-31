import React, { useState, useMemo } from 'react';
import { Prompt } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { BrainIcon } from './icons/BrainIcon';
import { SearchIcon } from './icons/SearchIcon';
import { StarIcon } from './icons/StarIcon';
import { FilterIcon } from './icons/FilterIcon';

interface SideNavProps {
  prompts: Prompt[];
  activePromptId: string | null;
  onSelectPrompt: (id: string) => void;
  onAddPrompt: () => void;
  onToggleFavorite: (id: string) => void;
  searchFocusTrigger?: number;
}

type FilterType = 'all' | 'favorites' | 'today' | 'week' | 'month';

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
      case 'week':
        filtered = filtered.filter(p => {
          const created = new Date(p.createdAt);
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return created >= weekAgo;
        });
        break;
      case 'month':
        filtered = filtered.filter(p => {
          const created = new Date(p.createdAt);
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          return created >= monthAgo;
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
    <aside className="w-80 bg-gray-50 dark:bg-gray-900/50 border-r border-gray-200 dark:border-gray-700/50 flex flex-col">
      {/* Header */}
      <div className="p-4 flex items-center gap-3 border-b border-gray-200 dark:border-gray-700/50">
        <div className="bg-blue-600 p-2 rounded-lg">
          <BrainIcon />
        </div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Multi Draft Prompts</h1>
      </div>

      {/* New Prompt Button */}
      <div className="p-4">
        <button
          onClick={onAddPrompt}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800 transition-colors"
        >
          <PlusIcon />
          Add New Prompt
        </button>
      </div>

      {/* Search Bar */}
      <div className="px-4 pb-3">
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
            className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
        </div>
      </div>

      {/* Filter Buttons */}
      <div className="px-4 pb-3">
        <div className="flex items-center gap-1 mb-2 text-xs">
          <FilterIcon />
          <span className="text-gray-600 dark:text-gray-400 font-medium">Filter:</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'favorites', 'today', 'week', 'month'] as FilterType[]).map((filter) => (
            <button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                selectedFilter === filter
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Prompts List */}
      <nav className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400">
            All Prompts ({filteredPrompts.length})
          </h3>
        </div>
        <ul className="space-y-1">
          {filteredPrompts.map((prompt) => (
            <li key={prompt.id}>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onSelectPrompt(prompt.id)}
                  className={`flex-1 text-left px-3 py-2 rounded-md text-sm transition-colors ${
                    activePromptId === prompt.id
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300'
                      : 'text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <p className="font-semibold truncate flex-1">{prompt.title || 'Untitled Prompt'}</p>
                    {prompt.isFavorite && (
                      <StarIcon filled />
                    )}
                  </div>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(prompt.id);
                  }}
                  className={`p-1.5 rounded-md transition-colors ${
                    prompt.isFavorite
                      ? 'text-yellow-500 hover:text-yellow-600'
                      : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                  }`}
                  title={prompt.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <StarIcon filled={prompt.isFavorite} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};

export default SideNav;