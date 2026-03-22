import { create } from 'zustand';
import { localDateString } from '@/utils/date';

type State = {
  selectedLocalDate: string;
  setSelectedLocalDate: (d: string) => void;
  resetToToday: () => void;
};

export const useDateStore = create<State>((set) => ({
  selectedLocalDate: localDateString(),
  setSelectedLocalDate: (d) => set({ selectedLocalDate: d }),
  resetToToday: () => set({ selectedLocalDate: localDateString() }),
}));
