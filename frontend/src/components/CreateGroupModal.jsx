import { useRef, useState } from "react";
import axiosInstance from "../lib/axios.js";
import toast from "react-hot-toast";
import { useConversationStore } from "../zustand/useConversationStore.js";
import { useAuthStore } from "../zustand/useAuthStore.js";

const CreateGroupModal = ({ users, onClose }) => {
  const [step, setStep] = useState(1);
  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const avatarInputRef = useRef(null);

  const { conversations, setConversations, setSelectedConversation } =
    useConversationStore();
  const { authUser } = useAuthStore();

  const filteredUsers = users.filter(
    (u) =>
      u._id !== authUser?._id &&
      (u.fullName.toLowerCase().includes(search.toLowerCase()) ||
        u.username.toLowerCase().includes(search.toLowerCase()))
  );

  const toggleUser = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleCreate = async () => {
    if (!groupName.trim()) return toast.error("Group name is required");
    if (selectedIds.length === 0) return toast.error("Add at least one member");

    setIsCreating(true);
    try {
      const formData = new FormData();
      formData.append("groupName", groupName.trim());
      formData.append("description", description.trim());
      formData.append("memberIds", JSON.stringify(selectedIds));
      if (avatarFile) formData.append("groupAvatar", avatarFile);

      const res = await axiosInstance.post("/groups", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const newGroup = res.data;
      setConversations([...conversations, newGroup]);
      setSelectedConversation(newGroup);
      toast.success(`Group "${newGroup.groupName}" created!`);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to create group");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-[fade-up_0.25s_ease-out]"
      style={{ background: "rgba(6,3,14,0.75)", backdropFilter: "blur(10px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="auth-card w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/5">
          {step === 2 && (
            <button
              className="w-8 h-8 rounded-lg grid place-items-center text-white/60 hover:text-white hover:bg-white/5 transition-colors"
              onClick={() => setStep(1)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          <h2 className="text-base font-display font-bold flex-1">
            <span className="gradient-text">{step === 1 ? "New Group" : "Add Members"}</span>
          </h2>
          <button
            className="w-8 h-8 rounded-lg grid place-items-center text-white/60 hover:text-white hover:bg-white/5 transition-colors"
            onClick={onClose}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Step 1: Group details */}
        {step === 1 && (
          <div className="p-5 flex flex-col gap-4">
            <div className="flex justify-center">
              <button
                className="relative w-20 h-20 rounded-full flex items-center justify-center overflow-hidden hover:opacity-80 transition-opacity group"
                style={{
                  background: "linear-gradient(135deg, rgba(168,85,247,0.2), rgba(6,182,212,0.15))",
                  border: "2px solid rgba(168,85,247,0.3)",
                }}
                onClick={() => avatarInputRef.current?.click()}
                type="button"
              >
                {avatarPreview ? (
                  <img src={avatarPreview} alt="preview" className="w-full h-full object-cover" />
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </div>
              </button>
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </div>

            <input
              type="text"
              placeholder="Group name (required)"
              className="input-aurora"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              maxLength={64}
            />

            <textarea
              placeholder="Description (optional)"
              className="input-aurora resize-none"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
            />

            <button
              className="btn-aurora w-full"
              disabled={!groupName.trim()}
              onClick={() => setStep(2)}
            >
              Next
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}

        {/* Step 2: Select members */}
        {step === 2 && (
          <div className="flex flex-col" style={{ maxHeight: "420px" }}>
            <div className="px-4 pt-3 pb-2">
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search users..."
                  className="input-aurora !py-2 !pl-9 !text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  autoFocus
                />
              </div>
              {selectedIds.length > 0 && (
                <p className="text-xs text-aurora-cyan mt-1.5 font-medium">
                  {selectedIds.length} selected
                </p>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-2">
              {filteredUsers.length === 0 ? (
                <p className="text-center text-sm text-white/40 py-8">No users found</p>
              ) : (
                filteredUsers.map((user) => {
                  const isSelected = selectedIds.includes(user._id);
                  return (
                    <div
                      key={user._id}
                      className="flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all mb-1"
                      style={
                        isSelected
                          ? {
                              background: "linear-gradient(135deg, rgba(168,85,247,0.18), rgba(236,72,153,0.12))",
                              border: "1px solid rgba(168,85,247,0.3)",
                            }
                          : {
                              background: "transparent",
                              border: "1px solid transparent",
                            }
                      }
                      onMouseEnter={(e) => {
                        if (!isSelected) e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) e.currentTarget.style.background = "transparent";
                      }}
                      onClick={() => toggleUser(user._id)}
                    >
                      <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0">
                        <img src={user.profilePic} alt={user.fullName} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{user.fullName}</p>
                        <p className="text-xs text-white/45 truncate">@{user.username}</p>
                      </div>
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all"
                        style={
                          isSelected
                            ? {
                                background: "linear-gradient(135deg, #7b3fff, #ec4899)",
                                border: "none",
                                boxShadow: "0 4px 12px -4px rgba(168,85,247,0.6)",
                              }
                            : { border: "2px solid rgba(255,255,255,0.25)" }
                        }
                      >
                        {isSelected && (
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 border-t border-white/5">
              <button
                className="btn-aurora w-full"
                onClick={handleCreate}
                disabled={isCreating || selectedIds.length === 0}
              >
                {isCreating ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : (
                  `Create Group (${selectedIds.length})`
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateGroupModal;
