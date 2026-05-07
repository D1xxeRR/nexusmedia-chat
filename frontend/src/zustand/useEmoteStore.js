import { create } from "zustand";

export const useEmoteStore = create((set, get) => ({
  emotes: [], // [{ name, id, url }]
  isLoading: false,
  loaded: false,

  fetchEmotes: async () => {
    if (get().loaded || get().isLoading) return;
    set({ isLoading: true });
    try {
      const res = await fetch("https://7tv.io/v3/emote-sets/global");
      const data = await res.json();
      const emotes = (data.emotes || []).map((e) => ({
        name: e.name,
        id: e.id,
        url: `https://cdn.7tv.app/emote/${e.id}/2x.webp`,
      }));
      set({ emotes, loaded: true });
    } catch {
      // API недоступний — просто нічого не показуємо
    } finally {
      set({ isLoading: false });
    }
  },

  // map name→url для швидкого пошуку при рендері повідомлень
  getEmoteMap: () => {
    const map = {};
    for (const e of get().emotes) map[e.name] = e.url;
    return map;
  },
}));
