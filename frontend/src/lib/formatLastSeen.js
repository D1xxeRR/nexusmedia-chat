/**
 * Returns a human-readable "last seen" string, Telegram-style.
 * @param {string|Date|null} lastSeen
 * @param {boolean} isOnline
 */
export const formatLastSeen = (lastSeen, isOnline) => {
  if (isOnline) return "Online";
  if (!lastSeen) return "last seen recently";

  const now = new Date();
  const seen = new Date(lastSeen);
  const diffMs = now - seen;
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return "last seen just now";
  if (diffMin < 60) return `last seen ${diffMin} min ago`;

  const timeStr = seen.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const todayStr = now.toDateString();
  if (seen.toDateString() === todayStr) return `last seen today at ${timeStr}`;

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (seen.toDateString() === yesterday.toDateString())
    return `last seen yesterday at ${timeStr}`;

  const diffDays = Math.floor(diffMs / 86_400_000);
  if (diffDays < 7) {
    const weekday = seen.toLocaleDateString("en-US", { weekday: "long" });
    return `last seen on ${weekday} at ${timeStr}`;
  }

  const dateStr = seen.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `last seen ${dateStr}`;
};
