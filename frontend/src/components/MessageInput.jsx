import { useEffect, useRef, useState } from "react";
import useSendMessage from "../hooks/useSendMessage.js";
import { useSocketStore } from "../zustand/useSocketStore.js";
import { useConversationStore } from "../zustand/useConversationStore.js";
import EmojiPanel from "./EmojiPanel.jsx";
import toast from "react-hot-toast";

const getMimeType = () => {
  const types = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/ogg",
    "audio/mp4",
  ];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) || "";
};

const fmtTime = (s) => {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
};

const FILE_COLORS = {
  pdf:         { bg: "bg-red-500/15",           text: "text-red-500",           label: "PDF" },
  word:        { bg: "bg-blue-500/15",          text: "text-blue-500",          label: "DOC" },
  excel:       { bg: "bg-green-500/15",         text: "text-green-500",         label: "XLS" },
  powerpoint:  { bg: "bg-orange-500/15",        text: "text-orange-500",        label: "PPT" },
  text:        { bg: "bg-base-content/10",      text: "text-base-content/50",   label: "TXT" },
  archive:     { bg: "bg-yellow-500/15",        text: "text-yellow-600",        label: "ZIP" },
  document:    { bg: "bg-base-content/10",      text: "text-base-content/50",   label: "FILE" },
};

const getFileType = (mime = "", name = "") => {
  if (mime === "application/pdf") return "pdf";
  if (mime.includes("word") || /\.docx?$/i.test(name)) return "word";
  if (mime.includes("excel") || mime.includes("spreadsheet") || /\.xlsx?$/i.test(name)) return "excel";
  if (mime.includes("powerpoint") || mime.includes("presentation") || /\.pptx?$/i.test(name)) return "powerpoint";
  if (mime === "text/plain" || /\.(txt|md)$/i.test(name)) return "text";
  if (mime.includes("zip") || mime.includes("rar") || /\.(zip|rar|7z)$/i.test(name)) return "archive";
  return "document";
};

const FileChip = ({ file, onRemove }) => {
  const type = getFileType(file.type, file.name);
  const c = FILE_COLORS[type] || FILE_COLORS.document;
  const kb = (file.size / 1024).toFixed(0);
  return (
    <div className="mb-2 flex items-center gap-2 bg-base-200/70 rounded-lg px-3 py-2 w-fit max-w-xs">
      <div className={`w-8 h-8 rounded-lg ${c.bg} flex items-center justify-center flex-shrink-0`}>
        <span className={`text-[9px] font-bold ${c.text}`}>{c.label}</span>
      </div>
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-xs font-medium truncate max-w-[160px]">{file.name}</span>
        <span className="text-[10px] text-base-content/40">{kb} KB</span>
      </div>
      <button type="button" onClick={onRemove} className="btn btn-ghost btn-xs btn-circle ml-1">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
};

const MessageInput = () => {
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [fileAttachment, setFileAttachment] = useState(null);
  const [showEmojiPanel, setShowEmojiPanel] = useState(false);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const streamRef = useRef(null);

  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);
  const { sendMessage, isSending } = useSendMessage();
  const { socket } = useSocketStore();
  const { selectedConversation, replyTo, setReplyTo } = useConversationStore();

  // Cleanup on unmount or conversation switch
  useEffect(() => {
    return () => {
      stopStream();
      clearInterval(timerRef.current);
    };
  }, [selectedConversation]);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = getMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => setRecordingTime((t) => t + 1), 1000);
    } catch {
      toast.error("Microphone access denied");
    }
  };

  const stopRecordingAndSend = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    recorder.onstop = async () => {
      const mimeType = recorder.mimeType || "audio/webm";
      const ext = mimeType.includes("ogg") ? "ogg" : mimeType.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(audioChunksRef.current, { type: mimeType });
      const audioFile = new File([blob], `voice-${Date.now()}.${ext}`, { type: mimeType });
      await sendMessage({ audioFile });
    };

    recorder.stop();
    stopStream();
    clearInterval(timerRef.current);
    setIsRecording(false);
    setRecordingTime(0);
    mediaRecorderRef.current = null;
  };

  const cancelRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.stop();
    }
    stopStream();
    clearInterval(timerRef.current);
    audioChunksRef.current = [];
    setIsRecording(false);
    setRecordingTime(0);
    mediaRecorderRef.current = null;
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Only image files allowed");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileAttachment(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const removeFile = () => {
    setFileAttachment(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const emitTyping = () => {
    if (!socket || !selectedConversation) return;
    if (selectedConversation.isGroup) {
      socket.emit("typing", {
        isGroup: true,
        conversationId: selectedConversation._id,
      });
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("stopTyping", {
          isGroup: true,
          conversationId: selectedConversation._id,
        });
      }, 1500);
    } else {
      socket.emit("typing", { receiverId: selectedConversation._id });
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("stopTyping", { receiverId: selectedConversation._id });
      }, 1500);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() && !imageFile && !fileAttachment) return;
    clearTimeout(typingTimeoutRef.current);
    if (selectedConversation?.isGroup) {
      socket?.emit("stopTyping", {
        isGroup: true,
        conversationId: selectedConversation._id,
      });
    } else {
      socket?.emit("stopTyping", { receiverId: selectedConversation?._id });
    }

    await sendMessage({
      message: text.trim(),
      imageFile,
      file: fileAttachment,
      replyTo: replyTo?._id || null,
    });

    setText("");
    removeImage();
    removeFile();
    setReplyTo(null);
  };

  const insertAtCursor = (insert) => {
    const input = inputRef.current;
    if (!input) { setText((t) => t + insert); return; }
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const next = text.slice(0, start) + insert + text.slice(end);
    setText(next);
    setTimeout(() => {
      input.focus();
      input.setSelectionRange(start + insert.length, start + insert.length);
    }, 0);
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (!file) return;
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
        return;
      }
    }
  };

  const handleEmojiClick = (emoji) => insertAtCursor(emoji);
  const handleEmoteClick = (emote) => { insertAtCursor(` ${emote.name} `); setShowEmojiPanel(false); };

  const canSend = !isSending && (!!text.trim() || !!imageFile || !!fileAttachment);

  return (
    <div className="border-t border-base-300 relative">
      {/* Reply preview bar */}
      {replyTo && (
        <div className="flex items-center gap-2 px-3 py-2 bg-base-200/60 border-b border-base-300">
          <div className="w-1 h-8 bg-primary rounded-full flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-primary">Reply</p>
            <p className="text-xs text-base-content/60 truncate">
              {replyTo.file
                ? `📎 ${replyTo.fileName || "File"}`
                : replyTo.image
                ? "Photo"
                : replyTo.message?.slice(0, 80)}
            </p>
          </div>
          <button className="btn btn-ghost btn-xs btn-circle" onClick={() => setReplyTo(null)}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div className="p-3 relative">
        {/* Image preview */}
        {imagePreview && (
          <div className="mb-2 relative inline-block">
            <img src={imagePreview} alt="preview" className="h-20 rounded-lg object-cover border border-base-300" />
            <button type="button" onClick={removeImage} className="absolute -top-2 -right-2 btn btn-circle btn-xs btn-error">✕</button>
          </div>
        )}

        {/* File preview */}
        {fileAttachment && <FileChip file={fileAttachment} onRemove={removeFile} />}

        {/* Emoji panel */}
        {showEmojiPanel && (
          <EmojiPanel
            onEmojiClick={handleEmojiClick}
            onEmoteClick={handleEmoteClick}
            onClose={() => setShowEmojiPanel(false)}
          />
        )}

        {/* ── Recording UI ── */}
        {isRecording ? (
          <div className="flex items-center gap-3">
            {/* Cancel */}
            <button
              type="button"
              onClick={cancelRecording}
              className="btn btn-ghost btn-sm btn-circle text-error"
              title="Cancel recording"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Indicator + timer */}
            <div className="flex items-center gap-2 flex-1 bg-base-200/60 rounded-full px-4 py-2">
              <span className="w-2.5 h-2.5 rounded-full bg-error animate-pulse flex-shrink-0" />
              <span className="text-sm font-medium tabular-nums text-error">
                {fmtTime(recordingTime)}
              </span>
              {/* Waveform dots animation */}
              <div className="flex items-center gap-0.5 flex-1 overflow-hidden">
                {Array.from({ length: 20 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-full bg-base-content/25 animate-pulse"
                    style={{
                      height: `${8 + Math.sin(i * 1.3) * 6}px`,
                      animationDelay: `${i * 60}ms`,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Send recording */}
            <button
              type="button"
              onClick={stopRecordingAndSend}
              className="btn btn-primary btn-sm btn-circle"
              title="Send voice message"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
        ) : (
          /* ── Normal input form ── */
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            {/* Emoji button */}
            <button
              type="button"
              onClick={() => setShowEmojiPanel((v) => !v)}
              className={`btn btn-ghost btn-sm btn-circle ${showEmojiPanel ? "text-primary" : ""}`}
              title="Emoji / 7TV"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>

            {/* Attach image */}
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="btn btn-ghost btn-sm btn-circle"
              title="Attach image"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </button>

            {/* Attach file */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-ghost btn-sm btn-circle"
              title="Attach file"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            </button>

            <input type="file" ref={imageInputRef} accept="image/*" className="hidden" onChange={handleImageChange} />
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.zip,.rar,.7z"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Text input */}
            <input
              ref={inputRef}
              type="text"
              className="input input-bordered flex-1 text-sm"
              placeholder="Type a message..."
              value={text}
              onChange={(e) => { setText(e.target.value); emitTyping(); }}
              onPaste={handlePaste}
            />

            {/* Send */}
            <button type="submit" disabled={!canSend} className="btn btn-primary btn-sm btn-circle">
              {isSending ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </button>

            {/* Mic button */}
            <button
              type="button"
              onClick={startRecording}
              className="btn btn-ghost btn-sm btn-circle"
              title="Voice message"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4M12 3a4 4 0 014 4v4a4 4 0 01-8 0V7a4 4 0 014-4z" />
              </svg>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default MessageInput;
