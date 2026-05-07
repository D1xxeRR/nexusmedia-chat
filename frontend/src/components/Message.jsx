import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuthStore } from "../zustand/useAuthStore.js";

// ── Audio player ────────────────────────────────────────────────────────────
const AudioPlayer = ({ src }) => {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  // MediaRecorder WebM often has Infinity duration — fix via seek trick
  const durationFixRef = useRef(false);

  // Generate a visually consistent waveform from the src URL
  const bars = useMemo(() => {
    let h = 0;
    for (let i = 0; i < src.length; i++) h = (h * 31 + src.charCodeAt(i)) | 0;
    return Array.from({ length: 30 }, (_, i) => {
      const v = Math.abs(
        Math.sin(h * 0.1 + i * 0.72) * 0.45 +
        Math.cos(i * 1.17 + h * 0.05) * 0.3 +
        0.45
      );
      return Math.max(0.12, Math.min(1, v));
    });
  }, [src]);

  const fmt = (t) => {
    if (!t || !isFinite(t)) return "0:00";
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const progress = duration > 0 ? currentTime / duration : 0;

  const togglePlay = () => {
    if (!audioRef.current) return;
    playing ? audioRef.current.pause() : audioRef.current.play();
  };

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isFinite(audio.duration)) {
      setDuration(audio.duration);
    } else {
      // Seek to a huge value to force the browser to compute the real duration
      durationFixRef.current = true;
      audio.currentTime = 1e101;
    }
  };

  const handleSeeked = () => {
    const audio = audioRef.current;
    if (!audio || !durationFixRef.current) return;
    durationFixRef.current = false;
    if (isFinite(audio.duration)) setDuration(audio.duration);
    audio.currentTime = 0;
  };

  const handleTimeUpdate = () => {
    if (!durationFixRef.current) {
      setCurrentTime(audioRef.current?.currentTime || 0);
    }
  };

  const handleEnded = () => {
    setPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) audioRef.current.currentTime = 0;
  };

  const handleBarClick = (idx) => {
    if (!duration || !audioRef.current) return;
    audioRef.current.currentTime = (idx / bars.length) * duration;
  };

  const displayTime = (playing || currentTime > 0) ? fmt(currentTime) : fmt(duration);

  return (
    <div className="flex items-center gap-2 py-1 w-[220px]">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onSeeked={handleSeeked}
        onEnded={handleEnded}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />

      {/* Circular play/pause button */}
      <button
        type="button"
        onClick={togglePlay}
        className="w-10 h-10 rounded-full bg-primary flex-shrink-0 flex items-center justify-center hover:opacity-90 transition-opacity"
        aria-label={playing ? "Pause" : "Play"}
      >
        {playing ? (
          <svg className="w-[14px] h-[14px] text-primary-content" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
          </svg>
        ) : (
          <svg className="w-[14px] h-[14px] text-primary-content translate-x-px" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>

      {/* Waveform bars */}
      <div className="flex items-center gap-[2px] h-8 flex-1">
        {bars.map((h, i) => {
          const filled = (i / bars.length) < progress;
          return (
            <div
              key={i}
              className={`flex-1 rounded-full cursor-pointer transition-colors duration-75 ${
                filled ? "bg-primary" : "bg-base-content/20"
              }`}
              style={{ height: `${Math.round(h * 100)}%`, minHeight: "3px" }}
              onClick={() => handleBarClick(i)}
            />
          );
        })}
      </div>

      {/* Time */}
      <span className="text-[10px] opacity-45 tabular-nums flex-shrink-0 w-7 text-right">
        {displayTime}
      </span>
    </div>
  );
};
// ────────────────────────────────────────────────────────────────────────────
import { useConversationStore } from "../zustand/useConversationStore.js";
import { useEmoteStore } from "../zustand/useEmoteStore.js";
import { useLightboxStore } from "../zustand/useLightboxStore.js";
import axiosInstance from "../lib/axios.js";
import toast from "react-hot-toast";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

const FILE_COLORS = {
  pdf:        { bg: "bg-red-500/15",        text: "text-red-500",         label: "PDF" },
  word:       { bg: "bg-blue-500/15",       text: "text-blue-500",        label: "DOC" },
  excel:      { bg: "bg-green-500/15",      text: "text-green-500",       label: "XLS" },
  powerpoint: { bg: "bg-orange-500/15",     text: "text-orange-500",      label: "PPT" },
  text:       { bg: "bg-base-content/10",   text: "text-base-content/50", label: "TXT" },
  archive:    { bg: "bg-yellow-500/15",     text: "text-yellow-600",      label: "ZIP" },
  document:   { bg: "bg-base-content/10",   text: "text-base-content/50", label: "FILE" },
};

const FileTypeIcon = ({ type }) => {
  const c = FILE_COLORS[type] || FILE_COLORS.document;
  return (
    <div className={`w-9 h-9 rounded-lg ${c.bg} flex items-center justify-center flex-shrink-0`}>
      <span className={`text-[9px] font-bold ${c.text}`}>{c.label}</span>
    </div>
  );
};

const formatTime = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
};

const URL_RE = /^https?:\/\/[^\s]+$/i;

const renderMessageText = (text, emoteMap) => {
  if (!text) return null;
  const words = text.split(/(\s+)/);
  return words.map((word, i) => {
    const trimmed = word.trim();
    if (trimmed && emoteMap[trimmed]) {
      return (
        <img
          key={i}
          src={emoteMap[trimmed]}
          alt={trimmed}
          title={trimmed}
          className="inline-block h-8 w-auto align-middle"
        />
      );
    }
    if (URL_RE.test(trimmed)) {
      return (
        <a
          key={i}
          href={trimmed}
          target="_blank"
          rel="noreferrer noopener"
          className="underline underline-offset-2 opacity-90 hover:opacity-100 break-all"
          onClick={(e) => e.stopPropagation()}
        >
          {word}
        </a>
      );
    }
    return <span key={i}>{word}</span>;
  });
};

const Message = ({ message }) => {
  const { authUser } = useAuthStore();
  const { selectedConversation, messages, setMessages, setReplyTo } =
    useConversationStore();
  const { getEmoteMap } = useEmoteStore();
  const emoteMap = getEmoteMap();
  const { openLightbox } = useLightboxStore();

  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.message || "");
  const [loading, setLoading] = useState(false);
  const [ctxMenu, setCtxMenu] = useState(null); // { x, y }
  const ctxRef = useRef(null);

  // senderId may be a populated object (group messages) or plain string (1:1)
  const senderIdStr =
    typeof message.senderId === "object"
      ? message.senderId?._id?.toString()
      : message.senderId?.toString();
  const isMine = senderIdStr === authUser._id?.toString();

  const profilePic = isMine
    ? authUser.profilePic
    : typeof message.senderId === "object"
    ? message.senderId?.profilePic
    : selectedConversation?.profilePic;

  const senderName =
    !isMine && selectedConversation?.isGroup && typeof message.senderId === "object"
      ? message.senderId?.fullName
      : null;

  // --- Context menu ---
  const handleContextMenu = (e) => {
    e.preventDefault();
    setCtxMenu({ x: e.clientX, y: e.clientY });
  };

  useEffect(() => {
    if (!ctxMenu) return;
    const close = (e) => {
      if (ctxRef.current && !ctxRef.current.contains(e.target)) setCtxMenu(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [ctxMenu]);

  useLayoutEffect(() => {
    if (!ctxMenu || !ctxRef.current) return;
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
  }, [ctxMenu]);

  // --- Actions ---
  const handleEdit = async () => {
    if (!editText.trim()) return;
    setLoading(true);
    try {
      const res = await axiosInstance.put(`/messages/edit/${message._id}`, {
        message: editText.trim(),
      });
      setMessages(
        messages.map((m) =>
          m._id === message._id ? { ...m, message: res.data.message } : m
        )
      );
      setIsEditing(false);
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to edit");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setCtxMenu(null);
    setLoading(true);
    try {
      await axiosInstance.delete(`/messages/delete/${message._id}`);
      setMessages(messages.filter((m) => m._id !== message._id));
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to delete");
    } finally {
      setLoading(false);
    }
  };

  const handleReact = async (emoji) => {
    setCtxMenu(null);
    try {
      const res = await axiosInstance.post(`/messages/react/${message._id}`, {
        emoji,
      });
      setMessages(
        messages.map((m) =>
          m._id === message._id ? { ...m, reactions: res.data.reactions } : m
        )
      );
    } catch (error) {
      toast.error("Failed to react");
    }
  };

  const handleReply = () => {
    setCtxMenu(null);
    setReplyTo(message);
  };

  const handleCopy = () => {
    setCtxMenu(null);
    const text = message.message || "";
    navigator.clipboard.writeText(text);
    toast.success("Copied");
  };

  const handlePin = async () => {
    setCtxMenu(null);
    try {
      const res = await axiosInstance.put(`/messages/pin/${message._id}`);
      setMessages(
        messages.map((m) =>
          m._id === message._id ? { ...m, pinned: res.data.pinned } : m
        )
      );
    } catch (error) {
      toast.error("Failed to pin");
    }
  };

  const handleForward = async () => {
    setCtxMenu(null);
    toast.error("Select a user to forward to (coming soon)");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleEdit();
    if (e.key === "Escape") {
      setIsEditing(false);
      setEditText(message.message || "");
    }
  };

  // --- Grouped reactions ---
  const groupedReactions = {};
  (message.reactions || []).forEach((r) => {
    if (!groupedReactions[r.emoji]) groupedReactions[r.emoji] = [];
    groupedReactions[r.emoji].push(r.userId);
  });

  return (
    <div
      id={message._id}
      className={`chat ${isMine ? "chat-end" : "chat-start"} relative group`}
      onContextMenu={handleContextMenu}
    >
      <div className="chat-image avatar">
        <div className="w-8 rounded-full">
          <img src={profilePic} alt="avatar" />
        </div>
      </div>

      <div className="chat-header mb-1 text-xs flex items-center gap-1">
        {senderName && (
          <span className="font-medium text-primary opacity-90">{senderName}</span>
        )}
        <span className="opacity-50">{formatTime(message.createdAt)}</span>
        {message.pinned && (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-warning" viewBox="0 0 20 20" fill="currentColor">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        )}
      </div>

      <div className="chat-bubble flex flex-col gap-1 max-w-xs relative">
        {/* Forwarded label */}
        {message.forwarded && (
          <div className="text-[10px] italic opacity-60 mb-1">Forwarded</div>
        )}

        {/* Reply preview */}
        {message.replyTo && (
          <div className="bg-base-content/10 rounded px-2 py-1 mb-1 text-xs border-l-2 border-primary truncate max-w-full">
            {message.replyTo.file ? (
              <span className="italic opacity-60">📎 {message.replyTo.fileName || "File"}</span>
            ) : message.replyTo.image ? (
              <span className="italic opacity-60">Photo</span>
            ) : (
              <span className="opacity-70">
                {message.replyTo.message?.slice(0, 60)}
                {message.replyTo.message?.length > 60 ? "..." : ""}
              </span>
            )}
          </div>
        )}

        {/* Image */}
        {message.image && (
          <img
            src={`http://localhost:5001${message.image}`}
            alt="attachment"
            className="rounded-lg max-w-full max-h-60 object-contain cursor-pointer"
            onClick={() => {
              const photoMessages = messages.filter((m) => m.image);
              const photos = photoMessages.map((m) => {
                const mineMsg = typeof m.senderId === "string"
                  ? m.senderId === authUser._id?.toString()
                  : m.senderId?._id?.toString() === authUser._id?.toString();
                return {
                  src: `http://localhost:5001${m.image}`,
                  caption: m.message || null,
                  senderName: mineMsg
                    ? authUser.fullName
                    : typeof m.senderId === "object"
                    ? m.senderId?.fullName
                    : selectedConversation?.fullName,
                  senderAvatar: mineMsg
                    ? authUser.profilePic
                    : typeof m.senderId === "object"
                    ? m.senderId?.profilePic
                    : selectedConversation?.profilePic,
                  time: formatTime(m.createdAt),
                };
              });
              const currentIndex = photoMessages.findIndex((m) => m._id === message._id);
              openLightbox({
                src: `http://localhost:5001${message.image}`,
                caption: message.message || null,
                senderName: isMine
                  ? authUser.fullName
                  : typeof message.senderId === "object"
                  ? message.senderId?.fullName
                  : selectedConversation?.fullName,
                senderAvatar: profilePic,
                time: formatTime(message.createdAt),
                photos,
                currentIndex: currentIndex >= 0 ? currentIndex : 0,
              });
            }}
          />
        )}

        {/* Voice message */}
        {message.audio && (
          <AudioPlayer src={`http://localhost:5001${message.audio}`} />
        )}

        {/* File attachment */}
        {message.file && (
          <a
            href={`http://localhost:5001${message.file}`}
            target="_blank"
            rel="noopener noreferrer"
            download={message.fileName}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl transition-colors border max-w-[220px] no-underline ${
              isMine
                ? "bg-white/10 hover:bg-white/15 border-white/15"
                : "bg-white/5 hover:bg-white/10 border-white/8"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <FileTypeIcon type={message.fileType} />
            <div className="flex flex-col min-w-0 flex-1">
              <span className={`text-xs font-medium truncate leading-tight ${isMine ? "text-white" : "text-white/90"}`}>
                {message.fileName}
              </span>
              <span className={`text-[10px] uppercase mt-0.5 ${isMine ? "text-white/60" : "text-white/45"}`}>
                {message.fileType}
              </span>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 flex-shrink-0 ${isMine ? "text-white/50" : "text-white/35"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </a>
        )}

        {/* Tags */}
        {message.imageTags && message.imageTags.length > 0 && (
          <div className="flex flex-wrap gap-x-2 gap-y-0.5 mt-1">
            {message.imageTags.slice(0, 5).map((tag, i) => (
              <span key={i} className={`text-[11px] font-medium ${isMine ? "text-white/60" : "text-white/35"}`}>
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Text / edit */}
        {isEditing ? (
          <div className="flex items-center gap-1">
            <input
              type="text"
              className="input input-xs input-bordered flex-1 bg-transparent"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
            />
            <button
              className="btn btn-xs btn-success"
              onClick={handleEdit}
              disabled={loading}
            >
              OK
            </button>
            <button
              className="btn btn-xs btn-ghost"
              onClick={() => {
                setIsEditing(false);
                setEditText(message.message || "");
              }}
            >
              X
            </button>
          </div>
        ) : (
          message.message && (
            <span className="leading-relaxed">
              {renderMessageText(message.message, emoteMap)}
            </span>
          )
        )}

        {/* Reactions under bubble */}
        {Object.keys(groupedReactions).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {Object.entries(groupedReactions).map(([emoji, users]) => (
              <button
                key={emoji}
                className={`badge badge-sm gap-0.5 cursor-pointer select-none ${
                  users.includes(authUser._id)
                    ? "badge-primary"
                    : "badge-ghost"
                }`}
                onClick={() => handleReact(emoji)}
              >
                {emoji} {users.length > 1 && users.length}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* --- Context menu --- */}
      {ctxMenu && (
        <div
          ref={ctxRef}
          className="fixed z-50 bg-base-100 border border-base-300 rounded-xl shadow-lg py-1 min-w-[180px]"
          style={{ left: ctxMenu.x, top: ctxMenu.y, visibility: "hidden" }}
        >
          {/* Quick reactions row */}
          <div className="flex gap-1 px-3 py-2 border-b border-base-300">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                className="text-lg hover:scale-125 transition-transform"
                onClick={() => handleReact(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>

          <CtxItem
            label="Reply"
            icon="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
            onClick={handleReply}
          />
          {message.message && (
            <CtxItem
              label="Copy"
              icon="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              onClick={handleCopy}
            />
          )}
          <CtxItem
            label={message.pinned ? "Unpin" : "Pin"}
            icon="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
            onClick={handlePin}
          />
          {isMine && !message.image && !message.file && message.message && (
            <CtxItem
              label="Edit"
              icon="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              onClick={() => {
                setCtxMenu(null);
                setIsEditing(true);
              }}
            />
          )}
          {isMine && (
            <CtxItem
              label="Delete"
              icon="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              onClick={handleDelete}
              danger
            />
          )}
        </div>
      )}
    </div>
  );
};

// --- helper for context menu items ---
const CtxItem = ({ label, icon, onClick, danger }) => (
  <button
    className={`flex items-center gap-2 w-full px-3 py-1.5 text-sm hover:bg-base-200 transition-colors ${
      danger ? "text-error" : ""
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
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d={icon}
      />
    </svg>
    {label}
  </button>
);

export default Message;
