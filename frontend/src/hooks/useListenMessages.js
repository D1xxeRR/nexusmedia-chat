import { useEffect } from "react";
import { useSocketStore } from "../zustand/useSocketStore.js";
import { useConversationStore } from "../zustand/useConversationStore.js";
import { useAuthStore } from "../zustand/useAuthStore.js";

const useListenMessages = () => {
  const { socket } = useSocketStore();
  const { authUser } = useAuthStore();
  const {
    messages,
    setMessages,
    selectedConversation,
    conversations,
    setConversations,
    setSelectedConversation,
  } = useConversationStore();

  useEffect(() => {
    if (!socket || !selectedConversation) return;

    const handleNewMessage = (newMessage) => {
      let isRelevant = false;
      if (selectedConversation.isGroup) {
        isRelevant =
          newMessage.conversationId?.toString() === selectedConversation._id?.toString();
      } else {
        isRelevant =
          newMessage.senderId === selectedConversation._id ||
          newMessage.senderId?._id === selectedConversation._id ||
          newMessage.receiverId === selectedConversation._id;
      }
      if (isRelevant) {
        setMessages([...messages, newMessage]);
      }
    };

    const handleMessageEdited = ({ _id, message }) => {
      setMessages(messages.map((msg) => (msg._id === _id ? { ...msg, message } : msg)));
    };

    const handleMessageDeleted = ({ _id }) => {
      setMessages(messages.filter((msg) => msg._id !== _id));
    };

    const handleMessageReaction = ({ _id, reactions }) => {
      setMessages(
        messages.map((msg) => (msg._id === _id ? { ...msg, reactions } : msg))
      );
    };

    const handleMessagePinned = ({ _id, pinned }) => {
      setMessages(
        messages.map((msg) => (msg._id === _id ? { ...msg, pinned } : msg))
      );
    };

    const handleConversationCleared = ({ userId }) => {
      if (selectedConversation._id === userId) {
        setMessages([]);
      }
    };

    // --- Group management events ---
    const handleGroupUpdated = ({ _id, groupName, groupAvatar, description }) => {
      const update = {};
      if (groupName !== undefined) update.groupName = groupName;
      if (groupAvatar !== undefined) update.groupAvatar = groupAvatar;
      if (description !== undefined) update.description = description;

      setConversations(
        conversations.map((c) => (c._id === _id ? { ...c, ...update } : c))
      );
      if (selectedConversation._id === _id) {
        setSelectedConversation({ ...selectedConversation, ...update });
      }
    };

    const handleGroupMemberAdded = ({ _id, member }) => {
      setConversations(
        conversations.map((c) =>
          c._id === _id
            ? { ...c, participants: [...(c.participants || []), member] }
            : c
        )
      );
      if (selectedConversation._id === _id) {
        setSelectedConversation({
          ...selectedConversation,
          participants: [...(selectedConversation.participants || []), member],
        });
      }
    };

    const handleGroupMemberRemoved = ({ _id, userId }) => {
      // If current user was removed, deselect and remove from sidebar
      if (userId === authUser?._id) {
        if (selectedConversation._id === _id) setSelectedConversation(null);
        setConversations(conversations.filter((c) => c._id !== _id));
        return;
      }
      const updateParticipants = (conv) => ({
        ...conv,
        participants: (conv.participants || []).filter(
          (p) => (p._id || p) !== userId
        ),
        admins: (conv.admins || []).filter((a) => (a._id || a) !== userId),
      });
      setConversations(
        conversations.map((c) => (c._id === _id ? updateParticipants(c) : c))
      );
      if (selectedConversation._id === _id) {
        setSelectedConversation(updateParticipants(selectedConversation));
      }
    };

    const handleGroupMemberLeft = ({ _id, userId }) => {
      // Same handling as removed
      handleGroupMemberRemoved({ _id, userId });
    };

    const handleGroupDeleted = ({ _id }) => {
      if (selectedConversation._id === _id) setSelectedConversation(null);
      setConversations(conversations.filter((c) => c._id !== _id));
    };

    const handleGroupAdminChanged = ({ _id, userId: targetId, isAdmin }) => {
      const updateAdmins = (conv) => {
        const admins = (conv.admins || []).map((a) => a._id || a);
        const next = isAdmin
          ? [...new Set([...admins, targetId])]
          : admins.filter((a) => a !== targetId);
        return { ...conv, admins: next };
      };
      setConversations(
        conversations.map((c) => (c._id === _id ? updateAdmins(c) : c))
      );
      if (selectedConversation._id === _id) {
        setSelectedConversation(updateAdmins(selectedConversation));
      }
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("messageEdited", handleMessageEdited);
    socket.on("messageDeleted", handleMessageDeleted);
    socket.on("messageReaction", handleMessageReaction);
    socket.on("messagePinned", handleMessagePinned);
    socket.on("conversationCleared", handleConversationCleared);
    socket.on("groupUpdated", handleGroupUpdated);
    socket.on("groupMemberAdded", handleGroupMemberAdded);
    socket.on("groupMemberRemoved", handleGroupMemberRemoved);
    socket.on("groupMemberLeft", handleGroupMemberLeft);
    socket.on("groupDeleted", handleGroupDeleted);
    socket.on("groupAdminChanged", handleGroupAdminChanged);

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("messageEdited", handleMessageEdited);
      socket.off("messageDeleted", handleMessageDeleted);
      socket.off("messageReaction", handleMessageReaction);
      socket.off("messagePinned", handleMessagePinned);
      socket.off("conversationCleared", handleConversationCleared);
      socket.off("groupUpdated", handleGroupUpdated);
      socket.off("groupMemberAdded", handleGroupMemberAdded);
      socket.off("groupMemberRemoved", handleGroupMemberRemoved);
      socket.off("groupMemberLeft", handleGroupMemberLeft);
      socket.off("groupDeleted", handleGroupDeleted);
      socket.off("groupAdminChanged", handleGroupAdminChanged);
    };
  }, [socket, messages, setMessages, selectedConversation, conversations, authUser]);
};

export default useListenMessages;
