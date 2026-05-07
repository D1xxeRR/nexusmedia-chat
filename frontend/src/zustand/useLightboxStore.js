import { create } from "zustand";

export const useLightboxStore = create((set, get) => ({
  isOpen: false,
  src: null,
  caption: null,
  senderName: null,
  senderAvatar: null,
  time: null,
  photos: [],      // full list of { src, caption, senderName, senderAvatar, time }
  currentIndex: 0,

  openLightbox: (data) => set({ isOpen: true, ...data }),
  closeLightbox: () => set({ isOpen: false }),

  goNext: () => {
    const { photos, currentIndex } = get();
    if (currentIndex >= photos.length - 1) return;
    const next = photos[currentIndex + 1];
    set({ currentIndex: currentIndex + 1, ...next });
  },

  goPrev: () => {
    const { photos, currentIndex } = get();
    if (currentIndex <= 0) return;
    const prev = photos[currentIndex - 1];
    set({ currentIndex: currentIndex - 1, ...prev });
  },
}));
