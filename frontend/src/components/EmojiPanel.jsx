import { useEffect, useRef, useState } from "react";
import EmojiPickerReact, { Theme } from "emoji-picker-react";
import { useEmoteStore } from "../zustand/useEmoteStore.js";

const EmojiPanel = ({ onEmojiClick, onEmoteClick, onClose }) => {
  const [tab, setTab] = useState("emoji");
  const [search, setSearch] = useState("");
  const { emotes, isLoading, fetchEmotes } = useEmoteStore();
  const panelRef = useRef(null);

  useEffect(() => {
    if (tab === "7tv") fetchEmotes();
  }, [tab, fetchEmotes]);

  // Закрити по кліку поза панеллю
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const filtered = search
    ? emotes.filter((e) => e.name.toLowerCase().includes(search.toLowerCase()))
    : emotes;

  return (
    <div
      ref={panelRef}
      className="absolute bottom-16 left-0 z-50 bg-base-100 border border-base-300 rounded-xl shadow-xl overflow-hidden"
      style={{ width: 352 }}
    >
      {/* Tabs */}
      <div className="flex border-b border-base-300">
        <button
          className={`flex-1 py-2 text-sm font-medium transition-colors ${tab === "emoji" ? "border-b-2 border-primary text-primary" : "text-base-content/60 hover:text-base-content"}`}
          onClick={() => setTab("emoji")}
        >
          Emoji
        </button>
        <button
          className={`flex-1 py-2 text-sm font-medium transition-colors ${tab === "7tv" ? "border-b-2 border-primary text-primary" : "text-base-content/60 hover:text-base-content"}`}
          onClick={() => setTab("7tv")}
        >
          7TV
        </button>
      </div>

      {tab === "emoji" && (
        <EmojiPickerReact
          onEmojiClick={(emojiData) => {
            onEmojiClick(emojiData.emoji);
          }}
          skinTonesDisabled
          searchPlaceholder="Search emoji..."
          height={400}
          width={352}
          theme={Theme.DARK}
          previewConfig={{ showPreview: false }}
        />
      )}

      {tab === "7tv" && (
        <div className="flex flex-col" style={{ height: 400 }}>
          <div className="p-2 border-b border-base-300">
            <input
              type="text"
              className="input input-bordered input-xs w-full"
              placeholder="Search 7TV emotes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <span className="loading loading-spinner" />
              </div>
            ) : filtered.length === 0 ? (
              <p className="text-center text-base-content/40 text-sm mt-8">
                {emotes.length === 0 ? "Failed to load 7TV emotes" : "No results"}
              </p>
            ) : (
              <div className="grid grid-cols-6 gap-1">
                {filtered.map((emote) => (
                  <button
                    key={emote.id}
                    className="flex flex-col items-center gap-0.5 p-1 rounded hover:bg-base-200 transition-colors group"
                    onClick={() => onEmoteClick(emote)}
                    title={emote.name}
                  >
                    <img
                      src={emote.url}
                      alt={emote.name}
                      className="w-8 h-8 object-contain"
                    />
                    <span className="text-[9px] text-base-content/50 truncate w-full text-center group-hover:text-base-content">
                      {emote.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmojiPanel;
