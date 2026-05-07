import { create } from "zustand";
import { io } from "socket.io-client";
import { useConversationStore } from "./useConversationStore.js";

export const useSocketStore = create((set, get) => ({
  socket: null,
  onlineUsers: [],

  connectSocket: (authUser) => {
    const existingSocket = get().socket;
    if (existingSocket?.connected) return;

    const socket = io("http://localhost:5001", {
      query: { userId: authUser._id },
      withCredentials: true,
    });

    socket.connect();

    socket.on("getOnlineUsers", (userIds) => {
      set({ onlineUsers: userIds });
    });

    socket.on("userLastSeen", ({ userId, lastSeen }) => {
      const {
        conversations,
        setConversations,
        selectedConversation,
        setSelectedConversation,
      } = useConversationStore.getState();

      setConversations(
        conversations.map((c) =>
          c._id === userId ? { ...c, lastSeen } : c
        )
      );

      if (selectedConversation?._id === userId) {
        setSelectedConversation({ ...selectedConversation, lastSeen });
      }
    });

    set({ socket });
  },

  disconnectSocket: () => {
    const socket = get().socket;
    if (socket?.connected) {
      socket.disconnect();
    }
    set({ socket: null, onlineUsers: [] });
  },
}));
