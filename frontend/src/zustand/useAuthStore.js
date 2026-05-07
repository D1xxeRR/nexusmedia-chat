import { create } from "zustand";
import axiosInstance from "../lib/axios.js";
import toast from "react-hot-toast";
import { useSocketStore } from "./useSocketStore.js";

export const useAuthStore = create((set, get) => ({
  authUser: null,
  isCheckingAuth: true,
  isSigningUp: false,
  isLoggingIn: false,

  checkAuth: async () => {
    try {
      const res = await axiosInstance.get("/auth/me");
      set({ authUser: res.data });
      useSocketStore.getState().connectSocket(res.data);
    } catch {
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  signup: async (data) => {
    set({ isSigningUp: true });
    try {
      const res = await axiosInstance.post("/auth/signup", data);
      set({ authUser: res.data });
      useSocketStore.getState().connectSocket(res.data);
      toast.success("Account created!");
    } catch (error) {
      toast.error(error.response?.data?.error || "Signup failed");
    } finally {
      set({ isSigningUp: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/login", data);
      set({ authUser: res.data });
      useSocketStore.getState().connectSocket(res.data);
      toast.success("Logged in!");
    } catch (error) {
      toast.error(error.response?.data?.error || "Login failed");
    } finally {
      set({ isLoggingIn: false });
    }
  },

  forgotPassword: async (email) => {
    try {
      await axiosInstance.post("/auth/forgot-password", { email });
      toast.success("If that email exists, a reset link was sent.");
      return true;
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to send reset email");
      return false;
    }
  },

  resetPassword: async (token, password, confirmPassword) => {
    try {
      const res = await axiosInstance.post(`/auth/reset-password/${token}`, {
        password,
        confirmPassword,
      });
      set({ authUser: res.data });
      useSocketStore.getState().connectSocket(res.data);
      toast.success("Password updated. You're signed in!");
      return true;
    } catch (error) {
      toast.error(error.response?.data?.error || "Reset failed");
      return false;
    }
  },

  googleLogin: async (credential) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/google", { credential });
      set({ authUser: res.data });
      useSocketStore.getState().connectSocket(res.data);
      toast.success("Signed in with Google!");
    } catch (error) {
      toast.error(error.response?.data?.error || "Google sign-in failed");
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    try {
      await axiosInstance.post("/auth/logout");
      useSocketStore.getState().disconnectSocket();
      set({ authUser: null });
      toast.success("Logged out");
    } catch (error) {
      toast.error(error.response?.data?.error || "Logout failed");
    }
  },

  updateProfile: async (data) => {
    try {
      const res = await axiosInstance.put("/auth/update-profile", data);
      set({ authUser: res.data });
      toast.success("Profile updated");
      return true;
    } catch (error) {
      toast.error(error.response?.data?.error || "Update failed");
      return false;
    }
  },

  updateAvatar: async (file) => {
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const res = await axiosInstance.put("/auth/update-avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      set({ authUser: res.data });
      toast.success("Avatar updated");
    } catch (error) {
      toast.error(error.response?.data?.error || "Avatar upload failed");
    }
  },

  deleteAvatar: async () => {
    try {
      const res = await axiosInstance.delete("/auth/delete-avatar");
      set({ authUser: res.data });
      toast.success("Avatar removed");
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to remove avatar");
    }
  },
}));
