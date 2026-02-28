
import { GestureInfo } from './types';

// Alphabet (subset for MNIST compatibility, plus custom additions)
export const ISL_ALPHABETS: GestureInfo[] = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y'
].map(letter => ({
  name: letter,
  description: `Standard sign for letter ${letter}`,
  category: 'Alphabet',
}));

// Numbers 0-9 supported by the new sequential heuristic/neural engine
export const ISL_NUMBERS: GestureInfo[] = Array.from({ length: 10 }).map((_, i) => ({
  name: i.toString(),
  description: `Numeral representation for ${i}`,
  category: 'Number',
}));

// Common dynamic words supported by the sequential LSTM / heuristic buffer
export const ISL_WORDS: GestureInfo[] = [
  { name: 'Hello', description: 'Open right hand, wave side to side', category: 'Common Word' },
  { name: 'Thanks', description: 'Flat hand from chin, swept forward', category: 'Common Word' },
  { name: 'ILoveYou', description: 'Thumb, index, and pinky extended', category: 'Common Word', imageUrl: '/assets/iloveyou.png' },
  { name: 'IMissYou', description: 'Hand moves from side of face to chest', category: 'Common Word', imageUrl: '/assets/imissyou.png' },
  { name: 'Yes', description: 'Closed fist nods up and down', category: 'Common Word' },
  { name: 'No', description: 'Index finger wag side to side', category: 'Common Word' },
  { name: 'Help', description: 'Thumb-up fist lifts off flat palm', category: 'Common Word' },
  { name: 'Please', description: 'Flat hand circles on chest', category: 'Common Word' },
  { name: 'Sorry', description: 'Fist circles on chest', category: 'Common Word' },
  { name: 'Good', description: 'Thumbs up gesture', category: 'Common Word' },
  { name: 'Bad', description: 'Thumbs down gesture', category: 'Common Word' },
  { name: 'Namaste', description: 'Hands pressed together at chest', category: 'Common Word' },
  { name: 'Food', description: 'Fingertips touching, moves to mouth', category: 'Common Word' },
  { name: 'Stop', description: 'Flat palm facing forward, raised', category: 'Common Word' },
  { name: 'Bye', description: 'Fast wave away from body', category: 'Common Word' },
  { name: 'Friend', description: 'Hooking index fingers together', category: 'Common Word' },
  { name: 'Happy', description: 'Hands patting chest upward', category: 'Common Word' },
];

export const SYSTEM_INSTRUCTION = `
You are an expert Sign Language interpreter.
Your task is to analyze images of hand gestures and accurately identify the meaning.
Response format (JSON): {"text": "...", "confidence": 0.95}
`;
