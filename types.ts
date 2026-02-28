
export interface TranslationRecord {
  id: string;
  timestamp: number;
  text: string;
  confidence: number;
}

export interface GestureInfo {
  name: string;
  description: string;
  category: 'Alphabet' | 'Number' | 'Common Word';
  imageUrl?: string;
}

export enum AppState {
  IDLE = 'IDLE',
  TRANSLATING = 'TRANSLATING',
  ERROR = 'ERROR'
}
