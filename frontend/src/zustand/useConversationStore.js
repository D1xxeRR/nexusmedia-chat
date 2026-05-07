import { create } from "zustand";

export const useConversationStore = create((set) => ({
  conversations: [],
  setConversations: (conversations) => set({ conversations }),
  // Increment to trigger a refetch in useGetConversations
  conversationsVersion: 0,
  bumpConversations: () =>
    set((s) => ({ conversationsVersion: s.conversationsVersion + 1 })),

  selectedConversation: null,
  setSelectedConversation: (conversation) =>
    set({ selectedConversation: conversation }),

  messages: [],
  setMessages: (messages) => set({ messages }),

  replyTo: null,
  setReplyTo: (msg) => set({ replyTo: msg }),
}));
