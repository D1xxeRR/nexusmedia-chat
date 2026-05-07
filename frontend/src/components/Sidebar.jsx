import { useRef, useState } from "react";
import useGetConversations from "../hooks/useGetConversations.js";
import { useAuthStore } from "../zustand/useAuthStore.js";
import { useConversationStore } from "../zustand/useConversationStore.js";
import axiosInstance from "../lib/axios.js";
import toast from "react-hot-toast";
import Conversation from "./Conversation.jsx";
import SidebarSkeleton from "./skeletons/SidebarSkeleton.jsx";
import ProfileModal from "./ProfileModal.jsx";
import CreateGroupModal from "./CreateGroupModal.jsx";

const Sidebar = () => {
  const { isLoading } = useGetConversations();
  const { conversations, setConversations } = useConversationStore();
  const { authUser, logout } = useAuthStore();
  const [search, setSearch] = useState("");
  const [showProfile, setShowProfile] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);

  // Drag-and-drop state
  const [dragId, setDragId]       = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const dragNode = useRef(null);

  const filtered = conversations.filter((c) => {
    const name = c.isGroup ? c.groupName : c.fullName;
    return name?.toLowerCase().includes(search.toLowerCase());
  });

  const allUsers = conversations.filter((c) => !c.isGroup);

  // ── Drag handlers ────────────────────────────────────────────────────────
  const handleDragStart = (e, convId) => {
    dragNode.current = e.currentTarget;
    setDragId(convId);
    e.dataTransfer.effectAllowed = "move";
    // Slight delay so the clone doesn't show the opacity change
    setTimeout(() => { if (dragNode.current) dragNode.current.style.opacity = "0.4"; }, 0);
  };

  const handleDragEnter = (e, convId) => {
    e.preventDefault();
    if (convId !== dragId) setDragOverId(convId);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragLeave = (e, convId) => {
    // Only clear if leaving the element itself (not a child)
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverId((prev) => (prev === convId ? null : prev));
    }
  };

  const handleDrop = async (e, targetId) => {
    e.preventDefault();
    if (!dragId || dragId === targetId) { resetDrag(); return; }

    const pinned   = conversations.filter((c) => c.isPinned);
    const unpinned = conversations.filter((c) => !c.isPinned);

    const fromIdx = pinned.findIndex((c) => c._id === dragId);
    const toIdx   = pinned.findIndex((c) => c._id === targetId);
    if (fromIdx === -1 || toIdx === -1) { resetDrag(); return; }

    const newPinned = [...pinned];
    const [moved] = newPinned.splice(fromIdx, 1);
    newPinned.splice(toIdx, 0, moved);

    setConversations([...newPinned, ...unpinned]);
    resetDrag();

    try {
      await axiosInstance.put("/users/pin-order", {
        order: newPinned.map((c) => c._id),
      });
    } catch {
      toast.error("Failed to save order");
    }
  };

  const handleDragEnd = () => resetDrag();

  const resetDrag = () => {
    if (dragNode.current) dragNode.current.style.opacity = "";
    dragNode.current = null;
    setDragId(null);
    setDragOverId(null);
  };

  return (
    <aside className="w-72 flex flex-col border-r border-white/5 h-full">
      {/* Header */}
      <div className="p-4 border-b border-white/5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-display font-bold tracking-tight">
            <span className="gradient-text">Chats</span>
          </h2>
          <button
            className="w-8 h-8 rounded-lg grid place-items-center text-white/70 hover:text-white transition-all hover:bg-white/5 border border-transparent hover:border-white/10"
            title="New Group"
            onClick={() => setShowCreateGroup(true)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zM7 10h2m4 0h2" />
            </svg>
          </button>
        </div>
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search chats..."
            className="input-aurora !py-2 !pl-9 !text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Conversations list */}
      <div className="flex-1 overflow-y-auto p-2">
        {isLoading ? (
          <SidebarSkeleton />
        ) : filtered.length === 0 ? (
          <p className="text-center text-base-content/50 text-sm mt-10">No chats found</p>
        ) : (
          filtered.map((conv) => {
            const isPinned   = conv.isPinned;
            const isDragging = dragId === conv._id;
            const isTarget   = dragOverId === conv._id && !isDragging;
            // Drag only when not searching and item is pinned
            const draggable  = isPinned && !search;

            return (
              <div
                key={conv._id}
                draggable={draggable}
                onDragStart={draggable ? (e) => handleDragStart(e, conv._id) : undefined}
                onDragEnter={draggable ? (e) => handleDragEnter(e, conv._id) : undefined}
                onDragOver={draggable ? handleDragOver : undefined}
                onDragLeave={draggable ? (e) => handleDragLeave(e, conv._id) : undefined}
                onDrop={draggable ? (e) => handleDrop(e, conv._id) : undefined}
                onDragEnd={draggable ? handleDragEnd : undefined}
                className={[
                  "rounded-lg transition-all",
                  isTarget  ? "border-t-2 border-primary" : "border-t-2 border-transparent",
                  draggable ? "cursor-grab active:cursor-grabbing" : "",
                ].join(" ")}
              >
                <Conversation conversation={conv} />
              </div>
            );
          })
        )}
      </div>

      {/* Current user footer */}
      <div className="p-3 border-t border-white/5 flex items-center gap-3">
        <button
          className="relative w-9 h-9 rounded-full overflow-hidden flex-shrink-0 transition-all hover:scale-105"
          onClick={() => setShowProfile(true)}
          title="Profile"
          style={{
            boxShadow: "0 0 0 2px rgba(168,85,247,0.3), 0 4px 14px -4px rgba(168,85,247,0.45)",
          }}
        >
          <img src={authUser?.profilePic} alt={authUser?.fullName} className="w-full h-full object-cover" />
        </button>
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-sm font-medium truncate">{authUser?.fullName}</span>
          <span className="text-xs text-white/40 truncate">@{authUser?.username}</span>
        </div>
        <button
          onClick={logout}
          className="w-8 h-8 rounded-lg grid place-items-center text-white/60 hover:text-aurora-coral transition-all hover:bg-white/5"
          title="Logout"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
      {showCreateGroup && (
        <CreateGroupModal users={allUsers} onClose={() => setShowCreateGroup(false)} />
      )}
    </aside>
  );
};

export default Sidebar;
