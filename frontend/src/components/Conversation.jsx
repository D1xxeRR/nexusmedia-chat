import { useLayoutEffect, useRef, useState } from "react";
import { useConversationStore } from "../zustand/useConversationStore.js";
import { useSocketStore } from "../zustand/useSocketStore.js";
import { formatLastSeen } from "../lib/formatLastSeen.js";
import axiosInstance from "../lib/axios.js";
import toast from "react-hot-toast";

const GroupIcon = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
    />
  </svg>
);

const Conversation = ({ conversation }) => {
  const {
    selectedConversation,
    setSelectedConversation,
    setMessages,
    conversations,
    setConversations,
    setSelectedConversation: setSelected,
  } = useConversationStore();
  const { onlineUsers } = useSocketStore();

  const [ctxMenu, setCtxMenu] = useState(null);
  const ctxRef = useRef(null);

  const isGroup = !!conversation.isGroup;
  const isSelected = selectedConversation?._id === conversation._id;
  const isOnline = !isGroup && onlineUsers.includes(conversation._id);

  const displayName = isGroup ? conversation.groupName : conversation.fullName;
  const displayPic = isGroup ? conversation.groupAvatar : conversation.profilePic;
  const memberCount = isGroup ? conversation.participants?.length : null;

  const handleContextMenu = (e) => {
    e.preventDefault();
    setCtxMenu({ x: e.clientX, y: e.clientY });
  };

  const handleMouseDown = (e) => {
    if (ctxRef.current && !ctxRef.current.contains(e.target)) setCtxMenu(null);
  };

  useLayoutEffect(() => {
    if (!ctxMenu) {
      document.removeEventListener("mousedown", handleMouseDown);
      return;
    }
    document.addEventListener("mousedown", handleMouseDown);

    if (!ctxRef.current) return;
    const menu = ctxRef.current;
    const menuW = menu.offsetWidth;
    const menuH = menu.offsetHeight;
    let x = ctxMenu.x;
    let y = ctxMenu.y;
    if (x + menuW > window.innerWidth) x = x - menuW;
    if (y + menuH > window.innerHeight) y = y - menuH;
    if (x < 0) x = 0;
    if (y < 0) y = 0;
    menu.style.left = x + "px";
    menu.style.top = y + "px";
    menu.style.visibility = "visible";

    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [ctxMenu]);

  const handlePin = async () => {
    setCtxMenu(null);
    try {
      const res = await axiosInstance.put(`/users/pin/${conversation._id}`);
      const { isPinned } = res.data;
      const updated = conversations.map((c) =>
        c._id === conversation._id ? { ...c, isPinned } : c
      );
      // Re-sort: pinned first (stable), then unpinned users, then unpinned groups
      const pinned        = updated.filter((c) => c.isPinned);
      const unpinnedUsers = updated.filter((c) => !c.isPinned && !c.isGroup);
      const unpinnedGroups = updated.filter((c) => !c.isPinned && c.isGroup);
      setConversations([...pinned, ...unpinnedUsers, ...unpinnedGroups]);
    } catch {
      toast.error("Failed to pin chat");
    }
  };

  const handleClear = async () => {
    setCtxMenu(null);
    if (!window.confirm("Clear all messages in this chat?")) return;
    try {
      await axiosInstance.delete(`/messages/clear/${conversation._id}`);
      if (selectedConversation?._id === conversation._id) setMessages([]);
      toast.success("Chat history cleared");
    } catch {
      toast.error("Failed to clear chat");
    }
  };

  const handleLeaveGroup = async () => {
    setCtxMenu(null);
    if (!window.confirm("Leave this group?")) return;
    try {
      await axiosInstance.post(`/groups/${conversation._id}/leave`);
      if (selectedConversation?._id === conversation._id) {
        setSelected(null);
        setMessages([]);
      }
      setConversations(conversations.filter((c) => c._id !== conversation._id));
      toast.success("Left group");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to leave group");
    }
  };

  return (
    <div
      className={`relative flex items-center gap-3 p-2.5 cursor-pointer rounded-xl transition-all ${
        isSelected
          ? "text-white"
          : "text-white/90 hover:bg-white/5"
      }`}
      style={
        isSelected
          ? {
              background:
                "linear-gradient(135deg, rgba(168,85,247,0.22), rgba(236,72,153,0.15))",
              border: "1px solid rgba(168,85,247,0.35)",
              boxShadow: "0 6px 20px -8px rgba(168,85,247,0.45)",
            }
          : { border: "1px solid transparent" }
      }
      onClick={() => setSelectedConversation(conversation)}
      onContextMenu={handleContextMenu}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <div className="w-10 h-10 rounded-full overflow-hidden bg-base-300 flex items-center justify-center">
          {isGroup ? (
            displayPic ? (
              <img
                src={`http://localhost:5001${displayPic}`}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <GroupIcon className="w-5 h-5 text-base-content/40" />
            )
          ) : (
            <img
              src={conversation.profilePic}
              alt={displayName}
              className="w-full h-full object-cover"
            />
          )}
        </div>
        {isOnline && (
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-base-100" />
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col min-w-0 flex-1">
        <span className="font-medium text-sm truncate">{displayName}</span>
        <span className="text-xs text-white/45">
          {isGroup ? `${memberCount} members` : formatLastSeen(conversation.lastSeen, isOnline)}
        </span>
      </div>

      {/* Pin indicator */}
      {conversation.isPinned && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-3.5 w-3.5 text-aurora-pink flex-shrink-0"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
      )}

      {/* Context menu */}
      {ctxMenu && (
        <div
          ref={ctxRef}
          className="fixed z-50 glass-strong rounded-xl shadow-2xl py-1.5 min-w-[180px]"
          style={{ left: ctxMenu.x, top: ctxMenu.y, visibility: "hidden" }}
          onClick={(e) => e.stopPropagation()}
        >
          <CtxItem
            label={conversation.isPinned ? "Unpin" : "Pin"}
            icon={
              conversation.isPinned
                ? "M6 18L18 6M6 6l12 12"
                : "M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
            }
            onClick={handlePin}
          />
          {!isGroup && (
            <CtxItem
              label="Clear history"
              icon="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              onClick={handleClear}
              danger
            />
          )}
          {isGroup && (
            <CtxItem
              label="Leave group"
              icon="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              onClick={handleLeaveGroup}
              danger
            />
          )}
        </div>
      )}
    </div>
  );
};

const CtxItem = ({ label, icon, onClick, danger }) => (
  <button
    className={`flex items-center gap-2 w-full px-3 py-1.5 text-sm transition-colors hover:bg-white/5 ${
      danger ? "text-aurora-coral" : "text-white/80 hover:text-white"
    }`}
    onClick={onClick}
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
    </svg>
    {label}
  </button>
);

export default Conversation;
