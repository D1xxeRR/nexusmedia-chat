import { useRef, useState } from "react";
import { useAuthStore } from "../zustand/useAuthStore.js";

const ProfileModal = ({ onClose }) => {
  const { authUser, updateProfile, updateAvatar, deleteAvatar } = useAuthStore();

  const [username, setUsername] = useState(authUser?.username || "");
  const [bio, setBio] = useState(authUser?.bio || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  const avatarInputRef = useRef(null);

  const hasPassword = !!authUser?.hasPassword;

  const handleSave = async () => {
    setSaving(true);
    const payload = {};
    if (username !== authUser.username) payload.username = username;
    if (bio !== (authUser.bio || "")) payload.bio = bio;
    if (newPassword || confirmNewPassword || (hasPassword && currentPassword)) {
      if (hasPassword) payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
      payload.confirmNewPassword = confirmNewPassword;
    }
    if (Object.keys(payload).length === 0) {
      setSaving(false);
      onClose();
      return;
    }
    const ok = await updateProfile(payload);
    setSaving(false);
    if (ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarLoading(true);
    await updateAvatar(file);
    setAvatarLoading(false);
    e.target.value = "";
  };

  const handleDeleteAvatar = async () => {
    setAvatarLoading(true);
    await deleteAvatar();
    setAvatarLoading(false);
  };

  const hasLocalAvatar = authUser?.profilePic?.startsWith("/uploads/avatars/");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-[fade-up_0.25s_ease-out]"
      style={{ background: "rgba(6,3,14,0.72)", backdropFilter: "blur(10px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="auth-card no-scrollbar w-full max-w-sm p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-lg grid place-items-center"
              style={{ background: "linear-gradient(135deg, rgba(123,63,255,0.25), rgba(236,72,153,0.25))" }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h2 className="text-lg font-display font-bold tracking-tight">
              <span className="gradient-text">Profile settings</span>
            </h2>
          </div>
          <button
            className="w-8 h-8 rounded-lg grid place-items-center text-white/60 hover:text-white hover:bg-white/5 transition-colors"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="flex items-center gap-4 rounded-xl p-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
          <div className="relative flex-shrink-0">
            <div
              className="w-16 h-16 rounded-full overflow-hidden"
              style={{
                boxShadow:
                  "0 0 0 2px rgba(168,85,247,0.4), 0 8px 20px -8px rgba(168,85,247,0.5)",
              }}
            >
              {avatarLoading ? (
                <div className="w-full h-full flex items-center justify-center bg-white/5">
                  <span className="loading loading-spinner loading-sm text-primary" />
                </div>
              ) : (
                <img
                  src={authUser?.profilePic}
                  alt="avatar"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{authUser?.fullName}</p>
            <p className="text-xs text-white/40 truncate">@{authUser?.username}</p>
            <div className="flex gap-3 mt-2">
              <button
                className="text-xs font-medium text-primary hover:opacity-80 transition-opacity"
                onClick={() => avatarInputRef.current?.click()}
                disabled={avatarLoading}
              >
                Upload
              </button>
              {hasLocalAvatar && (
                <button
                  className="text-xs font-medium text-rose-400 hover:text-rose-300 transition-colors"
                  onClick={handleDeleteAvatar}
                  disabled={avatarLoading}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
          <input
            type="file"
            accept="image/*"
            ref={avatarInputRef}
            className="hidden"
            onChange={handleAvatarChange}
          />
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-white/50 tracking-[0.15em] uppercase">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            Account
          </div>

          <div>
            <label className="block text-xs text-white/55 mb-1">Username</label>
            <input
              type="text"
              className="input-aurora !py-2 !text-sm"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-white/55">Bio</label>
              <span className="text-[10px] text-white/30 tabular-nums">{bio.length}/200</span>
            </div>
            <textarea
              className="input-aurora !py-2 !text-sm resize-none"
              rows={2}
              placeholder="Tell something about yourself..."
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 200))}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button
            className="flex items-center justify-between w-full text-left group"
            onClick={() => setShowPasswords((v) => !v)}
          >
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-white/50 group-hover:text-white/70 tracking-[0.15em] uppercase transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              Security
            </span>
            <span className="flex items-center gap-1 text-xs text-white/55 group-hover:text-white transition-colors">
              {showPasswords ? "Hide" : hasPassword ? "Change" : "Set"}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`h-3.5 w-3.5 transition-transform ${showPasswords ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </span>
          </button>

          {showPasswords && (
            <div className="flex flex-col gap-2">
              {!hasPassword && (
                <p className="text-xs text-white/55 leading-relaxed rounded-lg px-3 py-2" style={{ background: "rgba(6,182,212,0.08)", border: "1px solid rgba(6,182,212,0.2)" }}>
                  You signed in with Google and don&apos;t have a password yet. Set one to also log in by username/email.
                </p>
              )}
              {hasPassword && (
                <input
                  type="password"
                  className="input-aurora !py-2 !text-sm"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              )}
              <input
                type="password"
                className="input-aurora !py-2 !text-sm"
                placeholder={hasPassword ? "New password" : "Password (min. 6 characters)"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <input
                type="password"
                className="input-aurora !py-2 !text-sm"
                placeholder="Confirm password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
              />
            </div>
          )}
        </div>

        <button
          className="btn-aurora w-full !py-2.5 !text-sm mt-1"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? <span className="loading loading-spinner loading-xs" /> : "Save changes"}
        </button>
      </div>
    </div>
  );
};

export default ProfileModal;
