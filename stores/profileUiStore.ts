import { create } from 'zustand';

/** Flags only; profile fields are loaded via React Query from SQLite. */
type State = {
  profileModalDirty: boolean;
  setProfileModalDirty: (v: boolean) => void;
};

export const useProfileUiStore = create<State>((set) => ({
  profileModalDirty: false,
  setProfileModalDirty: (v) => set({ profileModalDirty: v }),
}));
