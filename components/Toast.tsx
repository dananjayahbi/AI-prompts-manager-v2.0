'use client';

import React from 'react';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
}

const Toast: React.FC<ToastProps> = ({ message, type }) => {
  const baseClasses = "w-full p-4 rounded-lg shadow-xl text-white font-medium transform transition-all duration-300 ease-in-out animate-in slide-in-from-right";
  const typeClasses = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-blue-500',
  };

  const icons = {
    success: '✓',
    error: '✕',
    info: 'ℹ',
  };

  return (
    <div className={`${baseClasses} ${typeClasses[type]} flex items-center gap-3`}>
      <span className="text-2xl shrink-0">{icons[type]}</span>
      <span className="flex-1">{message}</span>
    </div>
  );
};

export default Toast;
