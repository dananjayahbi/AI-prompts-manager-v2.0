
export interface Prompt {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
  tags?: string[];
  isFavorite?: boolean;
  usageCount?: number;
  lastUsedAt?: string;
  folderId?: string;
  color?: string;
}

export interface PromptFolder {
  id: string;
  name: string;
  createdAt: string;
  order: number;
}
