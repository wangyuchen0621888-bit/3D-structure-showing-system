import { create } from 'zustand';

export interface HandData {
  x: number; // Screen normalized x: 0-1
  y: number; // Screen normalized y: 0-1
  z: number;
  isPinching: boolean;
  isOpen: boolean;
  isFist: boolean;
}

export interface AppState {
  hands: HandData[]; // Array of detected hands
  isExploded: boolean;
  isLocked: boolean;
  customModelSrc: string | null;
  targetRotation: { x: number, y: number };
  targetScale: number;
  selectedPart: string | null;
  hoveredPart: string | null;
  setHands: (hands: HandData[]) => void;
  setExploded: (exploded: boolean) => void;
  setLocked: (locked: boolean) => void;
  setCustomModelSrc: (src: string | null) => void;
  setTargetRotation: (rotation: { x: number, y: number }) => void;
  setTargetScale: (scale: number) => void;
  setSelectedPart: (part: string | null) => void;
  setHoveredPart: (part: string | null) => void;
}

export const useStore = create<AppState>((set) => ({
  hands: [],
  isExploded: false,
  isLocked: false,
  customModelSrc: null,
  targetRotation: { x: 0, y: 0 },
  targetScale: 1,
  selectedPart: null,
  hoveredPart: null,
  setHands: (hands) => set({ hands }),
  setExploded: (isExploded) => set({ isExploded }),
  setLocked: (isLocked) => set({ isLocked }),
  setCustomModelSrc: (customModelSrc) => set({ customModelSrc }),
  setTargetRotation: (targetRotation) => set({ targetRotation }),
  setTargetScale: (targetScale) => set({ targetScale }),
  setSelectedPart: (selectedPart) => set({ selectedPart }),
  setHoveredPart: (hoveredPart) => set({ hoveredPart }),
}));
