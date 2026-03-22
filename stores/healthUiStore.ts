import { create } from 'zustand';

type State = {
  lastHealthMessage: string | null;
  setLastHealthMessage: (m: string | null) => void;
};

export const useHealthUiStore = create<State>((set) => ({
  lastHealthMessage: null,
  setLastHealthMessage: (m) => set({ lastHealthMessage: m }),
}));
