import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useConversationStore } from "../zustand/useConversationStore.js";
import { useSocketStore } from "../zustand/useSocketStore.js";
import { useAuthStore } from "../zustand/useAuthStore.js";
import { useLightboxStore } from "../zustand/useLightboxStore.js";
import { formatLastSeen } from "../lib/formatLastSeen.js";

const TABS = ["Media", "Files", "Links", "Voice", "Groups"];

const VoiceRow = ({ message, currentUserId, authUser, otherUser }) => {
  const audioRef = useRef(null);
  const [playing, setPlaying]       = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration]     = useState(0);
  const durationFixRef              = useRef(false);

  const src        = `http://localhost:5001${message.audio}`;
  const senderIdStr = (message.senderId?._id || message.senderId)?.toString();
  const isMe       = senderIdStr === currentUserId;
  const senderName = isMe ? authUser.fullName : otherUser?.fullName || "Unknown";
  const senderPic  = isMe ? authUser.profilePic : otherUser?.profilePic;
  const sentAt     = new Date(message.createdAt).toLocaleString("en-US", {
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
    if (isFinite(a.duration)) setDuration(a.duration);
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

  const progress    = duration > 0 ? currentTime / duration : 0;
  const displayTime = (playing || currentTime > 0) ? fmt(currentTime) : fmt(duration);

  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-white/4 transition-colors">
      <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
        <img src={senderPic} alt={senderName} className="w-full h-full object-cover" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium truncate">{senderName}</span>
          <span className="text-[10px] text-white/40 flex-shrink-0 ml-2">{sentAt}</span>
        </div>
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
            className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center hover:opacity-90 transition-opacity"
            style={{ background: "linear-gradient(135deg, #7b3fff, #ec4899)" }}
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
          <div className="flex items-center gap-[2px] h-6 flex-1">
            {bars.map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-full transition-colors duration-75"
                style={{
                  height: `${Math.round(h * 100)}%`,
                  minHeight: "2px",
                  background: (i / bars.length) < progress
                    ? "linear-gradient(to top, #7b3fff, #ec4899)"
                    : "rgba(255,255,255,0.18)",
                }}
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
  pdf:        { bg: "bg-red-500/15",      text: "text-red-400",        label: "PDF" },
  word:       { bg: "bg-blue-500/15",     text: "text-blue-400",       label: "DOC" },
  excel:      { bg: "bg-green-500/15",    text: "text-green-400",      label: "XLS" },
  powerpoint: { bg: "bg-orange-500/15",   text: "text-orange-400",     label: "PPT" },
  text:       { bg: "bg-white/8",         text: "text-white/50",       label: "TXT" },
  archive:    { bg: "bg-yellow-500/15",   text: "text-yellow-400",     label: "ZIP" },
  document:   { bg: "bg-white/8",         text: "text-white/50",       label: "FILE" },
};

const GroupIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white/35" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const EmptyState = ({ label }) => (
  <div className="flex flex-col items-center justify-center py-12 text-white/25">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
    </svg>
    <p className="text-sm">{label}</p>
  </div>
);

const UserProfile = ({ onClose }) => {
  const { selectedConversation, messages, conversations, setSelectedConversation } = useConversationStore();
  const { onlineUsers } = useSocketStore();
  const { authUser } = useAuthStore();
  const { openLightbox } = useLightboxStore();
  const [tab, setTab] = useState("Media");

  const user = selectedConversation;
  if (!user || user.isGroup) return null;

  const isOnline = onlineUsers.includes(user._id);
  const avatarSrc = user.profilePic?.startsWith("/")
    ? `http://localhost:5001${user.profilePic}`
    : user.profilePic;

  const mediaMessages = messages.filter((m) => m.image);
  const fileMessages  = messages.filter((m) => m.file);
  const linkMessages  = messages.filter((m) => extractUrls(m.message).length > 0);
  const voiceMessages = messages.filter((m) => m.audio);
  const mutualGroups = conversations.filter(
    (c) =>
      c.isGroup &&
      (c.participants || []).some((p) => (p._id || p).toString() === user._id)
  );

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
        <span className="font-display font-semibold text-sm gradient-text">User Info</span>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col">
        {/* Avatar + name */}
        <div className="flex flex-col items-center px-5 pt-6 pb-4">
          <div
            className="w-20 h-20 rounded-full overflow-hidden mb-3"
            style={{
              boxShadow: "0 0 0 2px rgba(168,85,247,0.4), 0 10px 30px -10px rgba(168,85,247,0.5)",
            }}
          >
            <img src={avatarSrc} alt={user.fullName} className="w-full h-full object-cover" />
          </div>
          <h2 className="text-base font-display font-bold">{user.fullName}</h2>
          <p className={`text-xs mt-0.5 font-medium ${isOnline ? "text-aurora-mint" : "text-white/40"}`}>
            {formatLastSeen(user.lastSeen, isOnline)}
          </p>
        </div>

        {/* Info rows */}
        <div className="px-4 pb-3 flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <span className="text-aurora-violet text-sm mt-0.5 w-5 flex-shrink-0 text-center font-bold">@</span>
            <div>
              <p className="text-sm">{user.username}</p>
              <p className="text-xs text-white/40">Username</p>
            </div>
          </div>
          {user.bio && (
            <div className="flex items-start gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-aurora-cyan mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-sm leading-relaxed">{user.bio}</p>
                <p className="text-xs text-white/40">Bio</p>
              </div>
            </div>
          )}
        </div>

        <div className="h-px bg-white/5 mx-4 mb-0" />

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
        <div className="flex-1 relative overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
          {tab === "Media" && (
            mediaMessages.length === 0 ? (
              <EmptyState label="No media yet" />
            ) : (
              <div className="grid grid-cols-3 gap-0.5 p-0.5">
                {mediaMessages.map((m) => {
                  const senderIdStr = (m.senderId?._id || m.senderId)?.toString();
                  const isMe = senderIdStr === authUser._id?.toString();
                  return (
                    <div
                      key={m._id}
                      className="aspect-square overflow-hidden bg-white/5 block cursor-pointer"
                      onClick={() =>
                        openLightbox({
                          src: `http://localhost:5001${m.image}`,
                          caption: m.message || null,
                          senderName: isMe ? authUser.fullName : user.fullName,
                          senderAvatar: isMe ? authUser.profilePic : user.profilePic,
                          time: new Date(m.createdAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }),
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
                        <p className="text-xs text-white/40">{new Date(m.createdAt).toLocaleDateString("en-US")}</p>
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
                          <p className="text-sm text-aurora-cyan truncate">{domain}</p>
                          <p className="text-xs text-white/35 truncate">{url}</p>
                        </div>
                      </a>
                    );
                  })
                )}
              </div>
            )
          )}

          {tab === "Voice" && (
            voiceMessages.length === 0 ? (
              <EmptyState label="No voice messages yet" />
            ) : (
              <div className="flex flex-col divide-y divide-white/5">
                {[...voiceMessages].reverse().map((m) => (
                  <VoiceRow
                    key={m._id}
                    message={m}
                    currentUserId={authUser._id?.toString()}
                    authUser={authUser}
                    otherUser={user}
                  />
                ))}
              </div>
            )
          )}

          {tab === "Groups" && (
            mutualGroups.length === 0 ? (
              <EmptyState label="No mutual groups" />
            ) : (
              <div className="flex flex-col">
                {mutualGroups.map((g) => {
                  const gAvatarSrc = g.groupAvatar ? `http://localhost:5001${g.groupAvatar}` : null;
                  return (
                    <div
                      key={g._id}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-white/4 cursor-pointer transition-colors"
                      onClick={() => { setSelectedConversation(g); onClose(); }}
                    >
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-white/5 flex items-center justify-center flex-shrink-0">
                        {gAvatarSrc ? (
                          <img src={gAvatarSrc} alt={g.groupName} className="w-full h-full object-cover" />
                        ) : (
                          <GroupIcon />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{g.groupName}</p>
                        <p className="text-xs text-white/40">{g.participants?.length || 0} members</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
