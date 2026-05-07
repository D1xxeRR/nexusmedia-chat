import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useUIStore = create(
  persist(
    (set) => ({
      glassMode: false,
      toggleGlassMode: () => set((s) => ({ glassMode: !s.glassMode })),
    }),
    { name: "unik-ui-prefs" }
  )
);
