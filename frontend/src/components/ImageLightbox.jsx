import { useEffect, useRef, useState } from "react";
import { useLightboxStore } from "../zustand/useLightboxStore.js";

const MIN_SCALE = 0.5;
const MAX_SCALE = 4;

const ImageLightbox = () => {
  const { isOpen, src, caption, senderName, senderAvatar, time, closeLightbox, photos, currentIndex, goNext, goPrev } =
    useLightboxStore();

  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  // Reset on new image / close
  useEffect(() => {
    if (isOpen) {
      setScale(1);
      setPan({ x: 0, y: 0 });
    }
  }, [isOpen, src]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handle = (e) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    document.addEventListener("keydown", handle);
    return () => document.removeEventListener("keydown", handle);
  }, [isOpen, closeLightbox, goNext, goPrev]);

  // Global mouse move / up while dragging
  useEffect(() => {
    if (!dragging) return;

    const handleMove = (e) => {
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      setPan({ x: dragStart.current.panX + dx, y: dragStart.current.panY + dy });
    };

    const handleUp = () => setDragging(false);

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [dragging]);

  if (!isOpen || !src) return null;

  const resolvedAvatar =
    senderAvatar?.startsWith("/")
      ? `http://localhost:5001${senderAvatar}`
      : senderAvatar;

  // Change scale and reset pan if going back to ≤1
  const applyScale = (newScale) => {
    const clamped = +Math.min(Math.max(newScale, MIN_SCALE), MAX_SCALE).toFixed(2);
    setScale(clamped);
    if (clamped <= 1) setPan({ x: 0, y: 0 });
  };

  const zoomIn  = (e) => { e.stopPropagation(); applyScale(scale + 0.25); };
  const zoomOut = (e) => { e.stopPropagation(); applyScale(scale - 0.25); };

  const handleMouseDown = (e) => {
    if (scale <= 1) return;
    e.preventDefault();
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleDownload = async (e) => {
    e.stopPropagation();
    try {
      const res = await fetch(src);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = src.split("/").pop() || "image";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      window.open(src, "_blank");
    }
  };

  const handleClose = (e) => { e.stopPropagation(); closeLightbox(); };

  const sliderValue = ((scale - MIN_SCALE) / (MAX_SCALE - MIN_SCALE)) * 100;
  const cursor = scale > 1 ? (dragging ? "grabbing" : "grab") : "default";

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col"
      style={{ background: "rgba(0,0,0,0.92)" }}
      onClick={closeLightbox}
    >
      {/* Top bar */}
      <div
        className="flex items-center justify-between px-4 py-3 flex-shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sender info — left */}
        <div className="flex items-center gap-2.5">
          {resolvedAvatar && (
            <div className="w-9 h-9 rounded-full overflow-hidden ring-1 ring-white/20 flex-shrink-0 bg-white/10">
              <img
                src={resolvedAvatar}
                alt=""
                className="w-full h-full object-cover"
                onError={(e) => { e.target.style.display = "none"; }}
              />
            </div>
          )}
          <div>
            {senderName && (
              <p className="text-white text-sm font-medium leading-tight">{senderName}</p>
            )}
            {time && <p className="text-white/50 text-xs">{time}</p>}
          </div>
        </div>

        {/* Actions — right */}
        <div className="flex items-center gap-0.5">
          <button
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            onClick={handleDownload}
            title="Download"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </button>
          <button
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            onClick={handleClose}
            title="Close (Esc)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Image area — drag here */}
      <div
        className="flex-1 flex items-center justify-center overflow-hidden relative"
        style={{ cursor }}
        onMouseDown={handleMouseDown}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Prev arrow */}
        {photos.length > 1 && currentIndex > 0 && (
          <button
            className="absolute left-3 z-10 w-10 h-10 rounded-full flex items-center justify-center bg-black/40 hover:bg-black/70 text-white transition-colors"
            onClick={(e) => { e.stopPropagation(); goPrev(); }}
            title="Previous (←)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}

        <img
          src={src}
          alt=""
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: "center center",
            transition: dragging ? "none" : "transform 0.2s ease",
            maxWidth: "calc(100vw - 4rem)",
            maxHeight: "calc(100vh - 180px)",
            objectFit: "contain",
            display: "block",
            userSelect: "none",
            pointerEvents: "none",
          }}
          draggable={false}
        />

        {/* Next arrow */}
        {photos.length > 1 && currentIndex < photos.length - 1 && (
          <button
            className="absolute right-3 z-10 w-10 h-10 rounded-full flex items-center justify-center bg-black/40 hover:bg-black/70 text-white transition-colors"
            onClick={(e) => { e.stopPropagation(); goNext(); }}
            title="Next (→)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>

      {/* Photo counter */}
      {photos.length > 1 && (
        <div className="flex-shrink-0 flex justify-center pt-3" onClick={(e) => e.stopPropagation()}>
          <span className="text-white/50 text-xs tabular-nums">
            {currentIndex + 1} / {photos.length}
          </span>
        </div>
      )}

      {/* Zoom slider */}
      <div
        className="flex-shrink-0 flex items-center justify-center py-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 bg-black/55 backdrop-blur-md rounded-full px-4 py-2.5 border border-white/10">
          <button
            className="text-white/60 hover:text-white transition-colors flex-shrink-0"
            onClick={zoomOut}
            title="Zoom out"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
            </svg>
          </button>

          <div className="relative w-32 flex items-center">
            <div className="absolute inset-0 flex items-center pointer-events-none">
              <div className="w-full h-[3px] rounded-full bg-white/20" />
              <div
                className="absolute h-[3px] rounded-full bg-white transition-all duration-100"
                style={{ width: `${sliderValue}%` }}
              />
            </div>
            <input
              type="range"
              min={MIN_SCALE * 100}
              max={MAX_SCALE * 100}
              step={25}
              value={Math.round(scale * 100)}
              onChange={(e) => applyScale(Number(e.target.value) / 100)}
              className="relative w-full cursor-pointer"
              style={{
                appearance: "none",
                WebkitAppearance: "none",
                background: "transparent",
                height: "20px",
                outline: "none",
              }}
            />
          </div>

          <button
            className="text-white/60 hover:text-white transition-colors flex-shrink-0"
            onClick={zoomIn}
            title="Zoom in"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Caption */}
      {caption && (
        <div
          className="flex-shrink-0 text-center px-8 pb-4"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-white/90 text-sm max-w-2xl mx-auto leading-relaxed">{caption}</p>
        </div>
      )}

      <style>{`
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #ffffff;
          cursor: pointer;
          box-shadow: 0 0 3px rgba(0,0,0,0.5);
          position: relative;
          z-index: 1;
        }
        input[type=range]::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #ffffff;
          cursor: pointer;
          border: none;
          box-shadow: 0 0 3px rgba(0,0,0,0.5);
        }
      `}</style>
    </div>
  );
};

export default ImageLightbox;
