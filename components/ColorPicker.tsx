'use client';

import React, { useState } from 'react';

interface ColorPickerProps {
  currentColor?: string;
  onColorSelect: (color: string) => void;
  onRemoveColor: () => void;
  onClose: () => void;
}

const ColorPicker: React.FC<ColorPickerProps> = ({
  currentColor,
  onColorSelect,
  onRemoveColor,
  onClose,
}) => {
  const [selectedTab, setSelectedTab] = useState<'presets' | 'custom'>('presets');
  const [customColor, setCustomColor] = useState(currentColor || '#3B82F6');

  // Comprehensive color presets organized by hue
  const colorPresets = {
    'Reds': [
      '#FEE2E2', '#FECACA', '#FCA5A5', '#F87171', '#EF4444', '#DC2626', '#B91C1C', '#991B1B', '#7F1D1D',
    ],
    'Oranges': [
      '#FFEDD5', '#FED7AA', '#FDBA74', '#FB923C', '#F97316', '#EA580C', '#C2410C', '#9A3412', '#7C2D12',
    ],
    'Yellows': [
      '#FEF3C7', '#FDE68A', '#FCD34D', '#FBBF24', '#F59E0B', '#D97706', '#B45309', '#92400E', '#78350F',
    ],
    'Greens': [
      '#D1FAE5', '#A7F3D0', '#6EE7B7', '#34D399', '#10B981', '#059669', '#047857', '#065F46', '#064E3B',
    ],
    'Teals': [
      '#CCFBF1', '#99F6E4', '#5EEAD4', '#2DD4BF', '#14B8A6', '#0D9488', '#0F766E', '#115E59', '#134E4A',
    ],
    'Blues': [
      '#DBEAFE', '#BFDBFE', '#93C5FD', '#60A5FA', '#3B82F6', '#2563EB', '#1D4ED8', '#1E40AF', '#1E3A8A',
    ],
    'Indigos': [
      '#E0E7FF', '#C7D2FE', '#A5B4FC', '#818CF8', '#6366F1', '#4F46E5', '#4338CA', '#3730A3', '#312E81',
    ],
    'Purples': [
      '#F3E8FF', '#E9D5FF', '#D8B4FE', '#C084FC', '#A855F7', '#9333EA', '#7E22CE', '#6B21A8', '#581C87',
    ],
    'Pinks': [
      '#FCE7F3', '#FBCFE8', '#F9A8D4', '#F472B6', '#EC4899', '#DB2777', '#BE185D', '#9D174D', '#831843',
    ],
    'Grays': [
      '#F9FAFB', '#F3F4F6', '#E5E7EB', '#D1D5DB', '#9CA3AF', '#6B7280', '#4B5563', '#374151', '#1F2937',
    ],
  };

  const handleCustomColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomColor(e.target.value);
  };

  const handleCustomColorSubmit = () => {
    onColorSelect(customColor);
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-10" 
        onClick={onClose}
      />
      
      {/* Color Picker Dropdown */}
      <div className="absolute top-12 left-0 z-20 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 w-80 max-h-[32rem] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header with Tabs */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-3">
            Choose Color
          </h4>
          <div className="flex gap-2">
            <button
              onClick={() => setSelectedTab('presets')}
              className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                selectedTab === 'presets'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              Presets
            </button>
            <button
              onClick={() => setSelectedTab('custom')}
              className={`flex-1 px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
                selectedTab === 'custom'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              Custom
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-80">
          {selectedTab === 'presets' ? (
            <div className="p-4 space-y-4">
              {Object.entries(colorPresets).map(([category, colors]) => (
                <div key={category}>
                  <h5 className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2 uppercase tracking-wide">
                    {category}
                  </h5>
                  <div className="grid grid-cols-9 gap-1.5">
                    {colors.map((color) => (
                      <button
                        key={color}
                        onClick={() => onColorSelect(color)}
                        className={`w-7 h-7 rounded-md border-2 transition-all hover:scale-110 active:scale-95 ${
                          currentColor === color
                            ? 'border-blue-600 ring-2 ring-blue-600 ring-offset-1 dark:ring-offset-gray-800'
                            : 'border-gray-200 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-400'
                        }`}
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {/* Color Preview */}
              <div className="flex items-center gap-3">
                <div
                  className="w-20 h-20 rounded-xl border-2 border-gray-300 dark:border-gray-600 shadow-inner"
                  style={{ backgroundColor: customColor }}
                />
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Hex Color
                  </label>
                  <input
                    type="text"
                    value={customColor}
                    onChange={handleCustomColorChange}
                    placeholder="#3B82F6"
                    className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono"
                    maxLength={7}
                  />
                </div>
              </div>

              {/* HTML5 Color Picker */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Pick Color
                </label>
                <input
                  type="color"
                  value={customColor}
                  onChange={handleCustomColorChange}
                  className="w-full h-12 rounded-lg border-2 border-gray-300 dark:border-gray-600 cursor-pointer"
                />
              </div>

              {/* Apply Button */}
              <button
                onClick={handleCustomColorSubmit}
                className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-all shadow-sm"
              >
                Apply Color
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        {currentColor && (
          <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
            <button
              onClick={onRemoveColor}
              className="w-full px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all font-medium"
            >
              Remove Color
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default ColorPicker;
