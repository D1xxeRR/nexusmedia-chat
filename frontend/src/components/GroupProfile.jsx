import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import axiosInstance from "../lib/axios.js";
import toast from "react-hot-toast";
import { useAuthStore } from "../zustand/useAuthStore.js";
import { useConversationStore } from "../zustand/useConversationStore.js";
import { useSocketStore } from "../zustand/useSocketStore.js";
import { useLightboxStore } from "../zustand/useLightboxStore.js";

const TABS = ["Members", "Media", "Files", "Links", "Voice"];

// ── Compact voice message row player ────────────────────────────────────────
const VoiceRow = ({ message, currentUserId, authUser }) => {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const durationFixRef = useRef(false);

  const src = `http://localhost:5001${message.audio}`;
  const senderIdStr = (message.senderId?._id || message.senderId)?.toString();
  const isMe = senderIdStr === currentUserId;
  const senderName = isMe ? authUser.fullName : message.senderId?.fullName || "Unknown";
  const senderPic  = isMe ? authUser.profilePic : message.senderId?.profilePic;
  const sentAt = new Date(message.createdAt).toLocaleString("en-US", {
    month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false,
  });

  const fmt = (t) => {
    if (!t || !isFinite(t)) return "0:00";
    return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  };

  const bars = useMemo(() => {
    let h = 0;
    for (let i = 0; i < src.length; i++) h = (h * 31 + src.charCodeAt(i)) | 0;
    return Array.from({ length: 20 }, (_, i) => {
      const v = Math.abs(Math.sin(h * 0.1 + i * 0.72) * 0.45 + Math.cos(i * 1.17 + h * 0.05) * 0.3 + 0.45);
      return Math.max(0.12, Math.min(1, v));
    });
  }, [src]);

  const handleLoadedMetadata = () => {
    const a = audioRef.current;
    if (!a) return;
    if (isFinite(a.duration)) { setDuration(a.duration); }
    else { durationFixRef.current = true; a.currentTime = 1e101; }
  };
  const handleSeeked = () => {
    const a = audioRef.current;
    if (!a || !durationFixRef.current) return;
    durationFixRef.current = false;
    if (isFinite(a.duration)) setDuration(a.duration);
    a.currentTime = 0;
  };
  const handleTimeUpdate = () => {
    if (!durationFixRef.current) setCurrentTime(audioRef.current?.currentTime || 0);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    playing ? audioRef.current.pause() : audioRef.current.play();
  };

  const progress = duration > 0 ? currentTime / duration : 0;
  const displayTime = (playing || currentTime > 0) ? fmt(currentTime) : fmt(duration);

  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-white/4 transition-colors">
      {/* Sender avatar */}
      <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
        <img src={senderPic} alt={senderName} className="w-full h-full object-cover" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium truncate">{senderName}</span>
          <span className="text-[10px] text-white/40 flex-shrink-0 ml-2">{sentAt}</span>
        </div>

        {/* Player row */}
        <div className="flex items-center gap-2">
          <audio
            ref={audioRef}
            src={src}
            preload="metadata"
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onSeeked={handleSeeked}
            onEnded={() => { setPlaying(false); setCurrentTime(0); }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
          <button
            onClick={togglePlay}
            className="w-8 h-8 rounded-full bg-aurora-violet flex-shrink-0 flex items-center justify-center hover:opacity-90 transition-opacity"
          >
            {playing ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-white translate-x-px" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            )}
          </button>

          {/* Waveform */}
          <div className="flex items-center gap-[2px] h-6 flex-1">
            {bars.map((h, i) => (
              <div
                key={i}
                className={`flex-1 rounded-full transition-colors duration-75 ${
                  (i / bars.length) < progress ? "bg-aurora-violet" : "bg-white/20"
                }`}
                style={{ height: `${Math.round(h * 100)}%`, minHeight: "2px" }}
              />
            ))}
          </div>

          <span className="text-[10px] opacity-45 tabular-nums flex-shrink-0">{displayTime}</span>
        </div>
      </div>
    </div>
  );
};

const URL_REGEX = /https?:\/\/[^\s<>"]+/g;
const extractUrls = (text) => {
  if (!text) return [];
  return [...text.matchAll(URL_REGEX)].map((m) => m[0]);
};

const FILE_COLORS = {
  pdf:        { bg: "bg-red-500/15",       text: "text-red-500",         label: "PDF" },
  word:       { bg: "bg-blue-500/15",      text: "text-blue-500",        label: "DOC" },
  excel:      { bg: "bg-green-500/15",     text: "text-green-500",       label: "XLS" },
  powerpoint: { bg: "bg-orange-500/15",    text: "text-orange-500",      label: "PPT" },
  text:       { bg: "bg-white/8",  text: "text-white/50", label: "TXT" },
  archive:    { bg: "bg-yellow-500/15",    text: "text-yellow-600",      label: "ZIP" },
  document:   { bg: "bg-white/8",  text: "text-white/50", label: "FILE" },
};

const GroupIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const EmptyState = ({ label }) => (
  <div className="flex flex-col items-center justify-center py-12 text-white/30">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
    </svg>
    <p className="text-sm">{label}</p>
  </div>
);

const GroupProfile = ({ onClose, onOpenUserDm }) => {
  const { authUser } = useAuthStore();
  const {
    selectedConversation,
    setSelectedConversation,
    conversations,
    setConversations,
    setMessages,
    messages,
  } = useConversationStore();
  const { onlineUsers } = useSocketStore();
  const { openLightbox } = useLightboxStore();

  const [tab, setTab] = useState("Members");
  const [editingName, setEditingName] = useState(false);
  const [editingDesc, setEditingDesc] = useState(false);
  const [nameVal, setNameVal] = useState(selectedConversation?.groupName || "");
  const [descVal, setDescVal] = useState(selectedConversation?.description || "");
  const [memberMenuId, setMemberMenuId] = useState(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [addSearch, setAddSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const avatarInputRef = useRef(null);

  const group = selectedConversation;
  if (!group?.isGroup) return null;

  const creatorId =
    typeof group.createdBy === "object"
      ? group.createdBy?._id?.toString()
      : group.createdBy?.toString();
  const adminIds = (group.admins || []).map((a) =>
    typeof a === "object" ? a._id?.toString() : a?.toString()
  );

  const currentUserId = authUser?._id?.toString();
  const isCreator = creatorId === currentUserId;
  const isAdmin = isCreator || adminIds.includes(currentUserId);

  const applyGroupUpdate = (update) => {
    setSelectedConversation({ ...group, ...update });
    setConversations(
      conversations.map((c) => (c._id === group._id ? { ...c, ...update } : c))
    );
  };

  // --- Handlers ---
  const handleSaveName = async () => {
    if (!nameVal.trim()) return;
    try {
      await axiosInstance.put(`/groups/${group._id}`, { groupName: nameVal.trim() });
      applyGroupUpdate({ groupName: nameVal.trim() });
      setEditingName(false);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update");
    }
  };

  const handleSaveDesc = async () => {
    try {
      await axiosInstance.put(`/groups/${group._id}`, { description: descVal.trim() });
      applyGroupUpdate({ description: descVal.trim() });
      setEditingDesc(false);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update");
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("groupAvatar", file);
    try {
      const res = await axiosInstance.put(`/groups/${group._id}/avatar`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      applyGroupUpdate({ groupAvatar: res.data.groupAvatar });
      toast.success("Avatar updated");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update avatar");
    }
  };

  const handleLeave = async () => {
    if (!window.confirm("Leave this group?")) return;
    setLoading(true);
    try {
      await axiosInstance.post(`/groups/${group._id}/leave`);
      setSelectedConversation(null);
      setMessages([]);
      setConversations(conversations.filter((c) => c._id !== group._id));
      onClose();
      toast.success("Left group");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to leave group");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this group for everyone? This cannot be undone.")) return;
    setLoading(true);
    try {
      await axiosInstance.delete(`/groups/${group._id}`);
      setSelectedConversation(null);
      setMessages([]);
      setConversations(conversations.filter((c) => c._id !== group._id));
      onClose();
      toast.success("Group deleted");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to delete group");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    setMemberMenuId(null);
    try {
      await axiosInstance.delete(`/groups/${group._id}/members/${memberId}`);
      applyGroupUpdate({
        participants: group.participants.filter(
          (p) => (p._id || p).toString() !== memberId
        ),
        admins: (group.admins || []).filter(
          (a) => (a._id || a).toString() !== memberId
        ),
      });
      toast.success("Member removed");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to remove member");
    }
  };

  const handleToggleAdmin = async (memberId) => {
    setMemberMenuId(null);
    try {
      const res = await axiosInstance.post(`/groups/${group._id}/admins/${memberId}`);
      const updatedAdminIds = res.data.isAdmin
        ? [...adminIds, memberId]
        : adminIds.filter((a) => a !== memberId);
      applyGroupUpdate({ admins: updatedAdminIds });
      toast.success(res.data.isAdmin ? "Made admin" : "Removed admin");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update admin");
    }
  };

  const allMemberIds = new Set(
    (group.participants || []).map((p) => (p._id || p).toString())
  );
  const nonMembers = conversations.filter(
    (c) =>
      !c.isGroup &&
      !allMemberIds.has(c._id.toString()) &&
      c._id !== currentUserId &&
      (addSearch === "" ||
        c.fullName.toLowerCase().includes(addSearch.toLowerCase()) ||
        c.username?.toLowerCase().includes(addSearch.toLowerCase()))
  );

  const handleAddMember = async (userId) => {
    try {
      const res = await axiosInstance.post(`/groups/${group._id}/members`, { userId });
      applyGroupUpdate({
        participants: [...(group.participants || []), res.data],
      });
      toast.success(`${res.data.fullName} added`);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to add member");
    }
  };

  // --- Media / Files / Links / Voice from messages ---
  const mediaMessages = messages.filter((m) => m.image);
  const fileMessages  = messages.filter((m) => m.file);
  const linkMessages  = messages.filter((m) => extractUrls(m.message).length > 0);
  const voiceMessages = messages.filter((m) => m.audio);

  const avatarSrc = group.groupAvatar
    ? `http://localhost:5001${group.groupAvatar}`
    : null;

  return (
    <div
      className="w-80 border-l border-white/8 flex flex-col h-full overflow-hidden"
      style={{
        background: "linear-gradient(180deg, rgba(14,9,26,0.45) 0%, rgba(8,5,18,0.50) 100%)",
        backdropFilter: "blur(32px) saturate(180%)",
        WebkitBackdropFilter: "blur(32px) saturate(180%)",
        boxShadow: "inset 1px 0 0 rgba(255,255,255,0.06)",
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 flex-shrink-0">
        <button
          className="w-8 h-8 rounded-lg grid place-items-center text-white/60 hover:text-white hover:bg-white/5 transition-colors"
          onClick={onClose}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <span className="font-display font-semibold text-sm gradient-text">Group Info</span>
      </div>

      {/* Avatar + Name + Description — always visible */}
      <div className="flex flex-col items-center px-5 pt-5 pb-3 flex-shrink-0">
        <div className="relative mb-3">
          <div
            className="w-20 h-20 rounded-full overflow-hidden bg-white/5 flex items-center justify-center"
            style={{ boxShadow: "0 0 0 2px rgba(168,85,247,0.4), 0 10px 30px -10px rgba(168,85,247,0.4)" }}
          >
            {avatarSrc ? (
              <img src={avatarSrc} alt={group.groupName} className="w-full h-full object-cover" />
            ) : (
              <GroupIcon />
            )}
          </div>
          {isAdmin && (
            <button
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full flex items-center justify-center shadow-md hover:opacity-90 transition-opacity"
              style={{ background: "linear-gradient(135deg, #7b3fff, #ec4899)" }}
              onClick={() => avatarInputRef.current?.click()}
              title="Change photo"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          )}
          <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
        </div>

        {/* Group name */}
        {editingName ? (
          <div className="flex items-center gap-1 w-full">
            <input
              type="text"
              className="input-aurora !py-1.5 !text-sm flex-1 text-center"
              value={nameVal}
              onChange={(e) => setNameVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveName();
                if (e.key === "Escape") setEditingName(false);
              }}
              autoFocus
              maxLength={64}
            />
            <button className="px-2 py-1 rounded-lg text-xs text-aurora-mint border border-aurora-mint/40 hover:bg-aurora-mint/10 transition-colors" onClick={handleSaveName}>✓</button>
            <button className="px-2 py-1 rounded-lg text-xs text-white/60 hover:text-white hover:bg-white/5 transition-colors" onClick={() => setEditingName(false)}>✕</button>
          </div>
        ) : (
          <div
            className={`flex items-center gap-1 group ${isAdmin ? "cursor-pointer" : ""}`}
            onClick={() => isAdmin && setEditingName(true)}
          >
            <h2 className="text-lg font-bold text-center">{group.groupName}</h2>
            {isAdmin && (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-white/30 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            )}
          </div>
        )}

        <span className="text-xs text-white/45 mt-0.5">
          {group.participants?.length || 0} members
        </span>

        {/* Description */}
        <div className="w-full mt-2">
          {editingDesc ? (
            <div className="flex flex-col gap-1">
              <textarea
                className="input-aurora !py-2 !text-sm resize-none w-full"
                value={descVal}
                onChange={(e) => setDescVal(e.target.value)}
                rows={2}
                maxLength={200}
                autoFocus
              />
              <div className="flex gap-1 justify-end">
                <button className="px-2 py-1 rounded-lg text-xs text-aurora-mint border border-aurora-mint/40 hover:bg-aurora-mint/10 transition-colors" onClick={handleSaveDesc}>Save</button>
                <button className="px-2 py-1 rounded-lg text-xs text-white/60 hover:text-white hover:bg-white/5 transition-colors" onClick={() => setEditingDesc(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <div
              className={`text-sm text-center text-white/55 ${isAdmin ? "cursor-pointer hover:text-white/80 transition-colors" : ""}`}
              onClick={() => isAdmin && setEditingDesc(true)}
            >
              {group.description || (isAdmin ? (
                <span className="italic text-white/25">Add description...</span>
              ) : null)}
            </div>
          )}
        </div>
      </div>

      <div className="h-px bg-white/5 mx-4 flex-shrink-0" />

      {/* Tabs */}
      <div className="flex border-b border-white/5 flex-shrink-0">
        {TABS.map((t) => (
          <button
            key={t}
            className={`flex-1 py-2.5 text-[10px] font-semibold tracking-wide transition-colors border-b-2 ${
              tab === t
                ? "border-aurora-violet text-aurora-violet"
                : "border-transparent text-white/40 hover:text-white/70"
            }`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
        {/* ── Members ── */}
        {tab === "Members" && (
          <div className="px-4 py-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold text-white/45 uppercase tracking-wider">
                {group.participants?.length || 0} members
              </span>
              {isAdmin && (
                <button
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-aurora-cyan border border-aurora-cyan/30 hover:bg-aurora-cyan/10 transition-colors"
                  onClick={() => setShowAddMember((v) => !v)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                  Add
                </button>
              )}
            </div>

            {showAddMember && (
              <div className="mb-3 bg-white/4 rounded-xl p-2">
                <input
                  type="text"
                  placeholder="Search to add..."
                  className="input-aurora !py-1.5 !text-xs w-full mb-2"
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                  autoFocus
                />
                <div className="max-h-32 overflow-y-auto flex flex-col gap-0.5">
                  {nonMembers.length === 0 ? (
                    <p className="text-xs text-center text-white/40 py-2">No users to add</p>
                  ) : (
                    nonMembers.map((u) => (
                      <div
                        key={u._id}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/6 cursor-pointer transition-colors"
                        onClick={() => handleAddMember(u._id)}
                      >
                        <img src={u.profilePic} alt={u.fullName} className="w-6 h-6 rounded-full object-cover" />
                        <span className="text-xs truncate">{u.fullName}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-0.5">
              {(group.participants || []).map((member) => {
                const mId = (member._id || member).toString();
                const isMe = mId === currentUserId;
                const mIsCreator = mId === creatorId;
                const mIsAdmin = adminIds.includes(mId);
                const isOnline = onlineUsers.includes(mId);

                return (
                  <div
                    key={mId}
                    className={`flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-white/4 transition-colors relative group ${!isMe ? "cursor-pointer" : ""}`}
                    onClick={() => !isMe && onOpenUserDm?.(mId)}
                  >
                    <div className="relative flex-shrink-0">
                      <div className="w-8 h-8 rounded-full overflow-hidden">
                        <img
                          src={member.profilePic || `https://api.dicebear.com/7.x/initials/svg?seed=${member.fullName}`}
                          alt={member.fullName || mId}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {isOnline && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-base-100" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {member.fullName || mId}
                        {isMe && <span className="text-white/40 font-normal"> (you)</span>}
                      </p>
                      {member.username && (
                        <p className="text-xs text-white/40 truncate">@{member.username}</p>
                      )}
                    </div>

                    <div className="flex gap-1 flex-shrink-0">
                      {mIsCreator && <span className="badge badge-xs badge-warning">creator</span>}
                      {!mIsCreator && mIsAdmin && <span className="badge badge-xs badge-primary">admin</span>}
                    </div>

                    {!isMe && !mIsCreator && (isAdmin || isCreator) && (
                      <div className="relative">
                        <button
                          className="w-6 h-6 rounded-lg grid place-items-center text-white/50 hover:text-white hover:bg-white/6 opacity-0 group-hover:opacity-100 transition-all"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMemberMenuId(memberMenuId === mId ? null : mId);
                          }}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                          </svg>
                        </button>
                        {memberMenuId === mId && (
                          <div
                            className="absolute right-0 top-6 z-50 glass-strong rounded-xl shadow-2xl py-1.5 min-w-[160px]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isCreator && (
                              <button
                                className="flex items-center gap-2 w-full px-3 py-1.5 text-xs text-white/80 hover:text-white hover:bg-white/5 transition-colors"
                                onClick={() => handleToggleAdmin(mId)}
                              >
                                {mIsAdmin ? "Remove admin" : "Make admin"}
                              </button>
                            )}
                            <button
                              className="flex items-center gap-2 w-full px-3 py-1.5 text-xs text-aurora-coral hover:bg-white/5 transition-colors"
                              onClick={() => handleRemoveMember(mId)}
                            >
                              Remove from group
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Media ── */}
        {tab === "Media" && (
          mediaMessages.length === 0 ? (
            <EmptyState label="No media yet" />
          ) : (
            <div className="grid grid-cols-3 gap-0.5 p-0.5">
              {mediaMessages.map((m) => {
                const senderIdStr = (m.senderId?._id || m.senderId)?.toString();
                const isMe = senderIdStr === currentUserId;
                return (
                  <div
                    key={m._id}
                    className="aspect-square overflow-hidden bg-white/5 block cursor-pointer"
                    onClick={() =>
                      openLightbox({
                        src: `http://localhost:5001${m.image}`,
                        caption: m.message || null,
                        senderName: isMe
                          ? authUser.fullName
                          : m.senderId?.fullName || "Unknown",
                        senderAvatar: isMe
                          ? authUser.profilePic
                          : m.senderId?.profilePic,
                        time: new Date(m.createdAt).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                        }),
                      })
                    }
                  >
                    <img
                      src={`http://localhost:5001${m.image}`}
                      alt=""
                      className="w-full h-full object-cover hover:opacity-80 transition-opacity"
                    />
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* ── Files ── */}
        {tab === "Files" && (
          fileMessages.length === 0 ? (
            <EmptyState label="No files yet" />
          ) : (
            <div className="flex flex-col">
              {fileMessages.map((m) => {
                const c = FILE_COLORS[m.fileType] || FILE_COLORS.document;
                return (
                  <a
                    key={m._id}
                    href={`http://localhost:5001${m.file}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 px-4 py-3 hover:bg-white/4 transition-colors"
                  >
                    <div className={`w-10 h-10 rounded-xl ${c.bg} flex items-center justify-center flex-shrink-0`}>
                      <span className={`text-[9px] font-bold ${c.text}`}>{c.label}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{m.fileName || "File"}</p>
                      <p className="text-xs text-white/40">
                        {new Date(m.createdAt).toLocaleDateString("en-US")}
                      </p>
                    </div>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white/30 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </a>
                );
              })}
            </div>
          )
        )}

        {/* ── Links ── */}
        {tab === "Links" && (
          linkMessages.length === 0 ? (
            <EmptyState label="No links yet" />
          ) : (
            <div className="flex flex-col">
              {linkMessages.flatMap((m) =>
                extractUrls(m.message).map((url, i) => {
                  let domain = url;
                  try { domain = new URL(url).hostname; } catch {}
                  return (
                    <a
                      key={`${m._id}-${i}`}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 px-4 py-3 hover:bg-white/4 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-aurora-violet/10 flex items-center justify-center flex-shrink-0">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-aurora-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-aurora-violet truncate">{domain}</p>
                        <p className="text-xs text-white/40 truncate">{url}</p>
                      </div>
                    </a>
                  );
                })
              )}
            </div>
          )
        )}

        {/* ── Voice ── */}
        {tab === "Voice" && (
          voiceMessages.length === 0 ? (
            <EmptyState label="No voice messages yet" />
          ) : (
            <div className="flex flex-col divide-y divide-white/5">
              {[...voiceMessages].reverse().map((m) => (
                <VoiceRow
                  key={m._id}
                  message={m}
                  currentUserId={currentUserId}
                  authUser={authUser}
                />
              ))}
            </div>
          )
        )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="border-t border-white/5 p-3 flex flex-col gap-2 flex-shrink-0">
        {!isCreator && (
          <button
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold text-aurora-coral border border-aurora-coral/30 hover:bg-aurora-coral/10 transition-colors"
            onClick={handleLeave}
            disabled={loading}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Leave Group
          </button>
        )}
        {isCreator && (
          <button
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold text-white" style={{ background: "linear-gradient(135deg,rgba(251,113,133,0.9),rgba(239,68,68,0.85))", boxShadow: "0 6px 20px -8px rgba(251,113,133,0.6)" }}
            onClick={handleDelete}
            disabled={loading}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete Group
          </button>
        )}
      </div>
    </div>
  );
};

export default GroupProfile;
