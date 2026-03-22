import { create } from 'zustand';

/** Ephemeral UI state for the routine module (data lives in SQLite + React Query). */
type State = {
  routineFilterPeriod: string | null;
  setRoutineFilterPeriod: (p: string | null) => void;
};

export const useTaskUiStore = create<State>((set) => ({
  routineFilterPeriod: null,
  setRoutineFilterPeriod: (p) => set({ routineFilterPeriod: p }),
}));
