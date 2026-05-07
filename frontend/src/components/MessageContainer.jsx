import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useConversationStore } from "../zustand/useConversationStore.js";
import { useSocketStore } from "../zustand/useSocketStore.js";
import { useAuthStore } from "../zustand/useAuthStore.js";
import useGetMessages from "../hooks/useGetMessages.js";
import useListenMessages from "../hooks/useListenMessages.js";
import Message from "./Message.jsx";
import MessageInput from "./MessageInput.jsx";
import MessageSkeleton from "./skeletons/MessageSkeleton.jsx";
import GroupProfile from "./GroupProfile.jsx";
import UserProfile from "./UserProfile.jsx";
import { formatLastSeen } from "../lib/formatLastSeen.js";

// ── Photo Gallery panel ──────────────────────────────────────────────────────
const PhotoGallery = ({ messages, onClose, onJumpTo }) => {
  const [tagSearch, setTagSearch] = useState("");
  const inputRef = useRef(null);

  const q = tagSearch.trim().toLowerCase();

  const photoMessages = messages.filter((m) => m.image);
  const allTags = [...new Set(photoMessages.flatMap((m) => m.imageTags || []))].sort();

  // Tags visible in cloud — filtered by what user typed
  const visibleTags = q ? allTags.filter((t) => t.includes(q)) : allTags;

  // Photos filtered by search query
  const filtered = q
    ? photoMessages.filter((m) => (m.imageTags || []).some((t) => t.includes(q)))
    : photoMessages;

  // Clicking a tag fills the input with that tag name
  const handleTagClick = (tag) => {
    setTagSearch(tagSearch === tag ? "" : tag);
    inputRef.current?.focus();
  };

  return (
    <div
      className="flex flex-col w-72 border-l border-white/8 overflow-hidden"
      style={{
        background: "linear-gradient(180deg, rgba(14,9,26,0.45) 0%, rgba(8,5,18,0.50) 100%)",
        backdropFilter: "blur(32px) saturate(180%)",
        WebkitBackdropFilter: "blur(32px) saturate(180%)",
        boxShadow: "inset 1px 0 0 rgba(255,255,255,0.06)",
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-white/5 flex-shrink-0">
        <span className="font-semibold text-sm flex-shrink-0 gradient-text">
          Photos
          <span className="ml-1.5 text-xs font-normal text-white/40">
            {filtered.length}
          </span>
        </span>
        <div className="flex-1 relative">
          <input
            ref={inputRef}
            type="text"
            value={tagSearch}
            onChange={(e) => setTagSearch(e.target.value)}
            placeholder="Search tags…"
            className="input-aurora !py-1.5 !text-xs"
          />
          {tagSearch && (
            <button
              onClick={() => { setTagSearch(""); inputRef.current?.focus(); }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 rounded-lg grid place-items-center text-white/50 hover:text-white hover:bg-white/5 transition-colors flex-shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Tag cloud */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-3 py-2.5 border-b border-white/5 flex-shrink-0 max-h-28 overflow-y-auto">
          {!q && (
            <button
              onClick={() => setTagSearch("")}
              className="text-[11px] px-2.5 py-0.5 rounded-full border transition-colors"
              style={{ background: "linear-gradient(135deg,rgba(168,85,247,0.3),rgba(236,72,153,0.2))", borderColor: "rgba(168,85,247,0.4)", color: "#c4b5fd" }}
            >
              all
            </button>
          )}
          {visibleTags.map((tag) => (
            <button
              key={tag}
              onClick={() => handleTagClick(tag)}
              className="text-[11px] px-2.5 py-0.5 rounded-full border transition-colors"
              style={
                tagSearch === tag
                  ? { background: "linear-gradient(135deg,rgba(168,85,247,0.3),rgba(236,72,153,0.2))", borderColor: "rgba(168,85,247,0.4)", color: "#c4b5fd" }
                  : { background: "transparent", borderColor: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.45)" }
              }
            >
              #{tag}
            </button>
          ))}
          {q && visibleTags.length === 0 && (
            <span className="text-[11px] text-white/30 italic">no matching tags</span>
          )}
        </div>
      )}

      {/* Photo grid */}
      <div className="flex-1 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <p className="text-center text-sm text-base-content/40 mt-10">
            {q ? `No photos with tag "${q}"` : "No photos yet"}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-1">
            {[...filtered].reverse().map((m) => (
              <button
                key={m._id}
                onClick={() => onJumpTo(m._id)}
                className="aspect-square overflow-hidden rounded-md hover:opacity-75 transition-opacity focus:outline-none"
                title={(m.imageTags || []).map((t) => `#${t}`).join(" ")}
              >
                <img
                  src={`http://localhost:5001${m.image}`}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const GroupIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-base-content/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const NoChatSelected = () => (
  <div className="flex flex-1 items-center justify-center flex-col gap-4 text-base-content/40">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
    <p className="text-lg font-medium">Select a chat to start messaging</p>
  </div>
);

const MessageContainer = () => {
  const { selectedConversation, messages, conversations, setSelectedConversation } = useConversationStore();
  const { onlineUsers, socket } = useSocketStore();
  const { authUser } = useAuthStore();
  const { isLoading } = useGetMessages();
  useListenMessages();

  const containerRef = useRef(null);
  const bottomRef = useRef(null);
  const isInitialLoad = useRef(true);
  const openUserProfileOnSwitch = useRef(false);

  const [isTyping, setIsTyping] = useState(false);
  const [typingName, setTypingName] = useState("");
  const [showPinned, setShowPinned] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [showGroupProfile, setShowGroupProfile] = useState(false);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [showPhotoGallery, setShowPhotoGallery] = useState(false);

  const isGroup = !!selectedConversation?.isGroup;

  // Typing indicator
  useEffect(() => {
    if (!socket || !selectedConversation) return;
    const handleTyping = ({ senderId, conversationId }) => {
      if (isGroup) {
        if (conversationId === selectedConversation._id) {
          setIsTyping(true);
          // Find typer's name from participants
          const typer = (selectedConversation.participants || []).find(
            (p) => (p._id || p).toString() === senderId
          );
          setTypingName(
            typeof typer === "object" ? typer.fullName : "Someone"
          );
        }
      } else {
        if (senderId === selectedConversation._id) setIsTyping(true);
      }
    };
    const handleStopTyping = ({ senderId, conversationId }) => {
      if (isGroup) {
        if (conversationId === selectedConversation._id) setIsTyping(false);
      } else {
        if (senderId === selectedConversation._id) setIsTyping(false);
      }
    };
    socket.on("typing", handleTyping);
    socket.on("stopTyping", handleStopTyping);
    return () => {
      socket.off("typing", handleTyping);
      socket.off("stopTyping", handleStopTyping);
    };
  }, [socket, selectedConversation, isGroup]);

  // Reset state on conversation switch
  useEffect(() => {
    isInitialLoad.current = true;
    setIsTyping(false);
    setTypingName("");
    setShowPinned(false);
    setShowScrollBtn(false);
    setShowGroupProfile(false);
    setShowPhotoGallery(false);
    if (openUserProfileOnSwitch.current) {
      openUserProfileOnSwitch.current = false;
      setShowUserProfile(true);
    } else {
      setShowUserProfile(false);
    }
  }, [selectedConversation]);

  // Scroll logic — scroll the container directly to avoid side effects on ancestor scroll containers
  useEffect(() => {
    const container = containerRef.current;
    if (!container || isLoading) return;
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      container.scrollTop = container.scrollHeight;
      return;
    }
    const distFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    if (distFromBottom < 200) {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    }
  }, [messages, isTyping, isLoading]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    const distFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowScrollBtn(distFromBottom > 200);
  };

  const scrollToBottom = () => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  };

  if (!selectedConversation) {
    return (
      <div className="flex flex-1 flex-col">
        <NoChatSelected />
      </div>
    );
  }

  const isOnline = !isGroup && onlineUsers.includes(selectedConversation._id);
  const pinnedMessages = messages.filter((m) => m.pinned);

  // Group avatar
  const groupAvatarSrc = isGroup && selectedConversation.groupAvatar
    ? `http://localhost:5001${selectedConversation.groupAvatar}`
    : null;

  // Typing avatar for group
  const typingAvatarSrc = isGroup
    ? null
    : selectedConversation.profilePic;

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Main chat area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Header */}
        <div
          className="flex items-center gap-3 p-4 border-b border-base-300 cursor-pointer hover:bg-base-200/50 transition-colors"
          onClick={() => {
            if (isGroup) setShowGroupProfile((v) => !v);
            else setShowUserProfile((v) => !v);
          }}
          title={isGroup ? "Group info" : "User info"}
        >
          <div className="relative">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-base-300 flex items-center justify-center">
              {isGroup ? (
                groupAvatarSrc ? (
                  <img src={groupAvatarSrc} alt={selectedConversation.groupName} className="w-full h-full object-cover" />
                ) : (
                  <GroupIcon />
                )
              ) : (
                <img
                  src={selectedConversation.profilePic}
                  alt={selectedConversation.fullName}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            {isOnline && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-base-100" />
            )}
          </div>
          <div className="flex-1">
            <p className="font-semibold">
              {isGroup ? selectedConversation.groupName : selectedConversation.fullName}
            </p>
            <p className="text-xs text-base-content/50">
              {isGroup
                ? `${selectedConversation.participants?.length || 0} members`
                : formatLastSeen(selectedConversation.lastSeen, isOnline)}
            </p>
          </div>

          {/* Photo search button */}
          <button
            className={`btn btn-ghost btn-sm btn-circle ${showPhotoGallery ? "text-primary" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              setShowPhotoGallery((v) => !v);
            }}
            title="Search photos by tags"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
            </svg>
          </button>

          {/* Pin counter button */}
          {pinnedMessages.length > 0 && (
            <button
              className="btn btn-ghost btn-sm gap-1"
              onClick={(e) => {
                e.stopPropagation();
                setShowPinned((v) => !v);
              }}
              title="Pinned messages"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
              <span className="text-xs">{pinnedMessages.length}</span>
            </button>
          )}

          {/* Info panel chevron */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-4 w-4 text-base-content/30 transition-transform ${
              (isGroup ? showGroupProfile : showUserProfile) ? "rotate-180" : ""
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>

        {/* Pinned messages drawer */}
        {showPinned && pinnedMessages.length > 0 && (
          <div className="border-b border-base-300 bg-base-200/50 max-h-32 overflow-y-auto px-4 py-2">
            <p className="text-xs font-semibold text-base-content/60 mb-1">
              Pinned messages
            </p>
            {pinnedMessages.map((m) => (
              <div key={m._id} className="text-xs text-base-content/80 truncate py-0.5">
                {m.file
                  ? `📎 ${m.fileName || "File"}`
                  : m.image
                  ? "Photo"
                  : m.message?.slice(0, 80)}
              </div>
            ))}
          </div>
        )}

        {/* Messages + scroll button */}
        <div className="flex-1 relative overflow-hidden">
          <div
            ref={containerRef}
            className="h-full overflow-y-auto p-4 flex flex-col"
            onScroll={handleScroll}
          >
            <div className="mt-auto">
            {isLoading ? (
              <MessageSkeleton />
            ) : messages.length === 0 ? (
              <div className="flex items-center justify-center h-full text-base-content/40 text-sm">
                No messages yet. Say hello!
              </div>
            ) : (
              messages.map((msg) => <Message key={msg._id} message={msg} />)
            )}

            {isTyping && (
              <div className="chat chat-start">
                <div className="chat-image avatar">
                  <div className="w-8 rounded-full overflow-hidden">
                    {typingAvatarSrc ? (
                      <img src={typingAvatarSrc} alt="avatar" />
                    ) : (
                      <div className="w-full h-full bg-base-300 flex items-center justify-center text-xs text-base-content/40">
                        {typingName?.[0]}
                      </div>
                    )}
                  </div>
                </div>
                <div className="chat-bubble bg-base-300 text-base-content flex flex-col gap-0.5 py-2 px-3">
                  {isGroup && typingName && (
                    <span className="text-[10px] text-primary font-medium">{typingName}</span>
                  )}
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:300ms]" />
                  </div>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
            </div>
          </div>

          {/* Scroll-to-bottom button */}
          {showScrollBtn && (
            <button
              className="absolute bottom-4 right-4 w-9 h-9 rounded-full bg-base-100 border border-base-300 shadow-md flex items-center justify-center hover:bg-base-200 transition-colors"
              onClick={scrollToBottom}
              title="Scroll to bottom"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-base-content/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          )}
        </div>

        {/* Input */}
        <MessageInput />
      </div>

      {/* Group profile panel */}
      <AnimatePresence initial={false}>
        {isGroup && showGroupProfile && (
          <motion.div
            key="group-profile"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex-shrink-0 overflow-hidden"
          >
            <motion.div
              initial={{ x: 40 }}
              animate={{ x: 0 }}
              exit={{ x: 40 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="h-full"
            >
              <GroupProfile
                onClose={() => setShowGroupProfile(false)}
                onOpenUserDm={(userId) => {
                  const user = conversations.find((c) => !c.isGroup && c._id === userId);
                  if (!user) return;
                  openUserProfileOnSwitch.current = true;
                  setSelectedConversation(user);
                  setShowGroupProfile(false);
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* User profile panel */}
      <AnimatePresence initial={false}>
        {!isGroup && showUserProfile && (
          <motion.div
            key="user-profile"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex-shrink-0 overflow-hidden"
          >
            <motion.div
              initial={{ x: 40 }}
              animate={{ x: 0 }}
              exit={{ x: 40 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="h-full"
            >
              <UserProfile onClose={() => setShowUserProfile(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo gallery panel */}
      <AnimatePresence initial={false}>
        {showPhotoGallery && (
          <motion.div
            key="photo-gallery"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex-shrink-0 overflow-hidden"
          >
            <motion.div
              initial={{ x: 40 }}
              animate={{ x: 0 }}
              exit={{ x: 40 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="h-full"
            >
              <PhotoGallery
                messages={messages}
                onClose={() => setShowPhotoGallery(false)}
                onJumpTo={(messageId) => {
                  setShowPhotoGallery(false);
                  setTimeout(() => {
                    const el = document.getElementById(messageId);
                    if (!el) return;
                    el.scrollIntoView({ behavior: "smooth", block: "center" });
                    el.style.transition = "background-color 0.3s";
                    el.style.backgroundColor = "oklch(var(--p)/0.12)";
                    setTimeout(() => { el.style.backgroundColor = ""; }, 1500);
                  }, 80);
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MessageContainer;
