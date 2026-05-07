import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import User from "../models/user.model.js";
import { generateTokenAndSetCookie } from "../lib/utils.js";
import { sendPasswordResetEmail } from "../lib/mailer.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const avatarsDir = path.join(__dirname, "../../uploads/avatars");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateUniqueUsername = async (base) => {
  const clean = (base || "user").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20) || "user";
  let candidate = clean;
  let i = 0;
  while (await User.findOne({ username: candidate })) {
    i += 1;
    candidate = `${clean}${i}`;
  }
  return candidate;
};

const userResponse = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  username: user.username,
  email: user.email,
  profilePic: user.profilePic,
  gender: user.gender,
  bio: user.bio,
  hasPassword: !!user.password,
});

export const signup = async (req, res) => {
  try {
    const { fullName, username, email, password, confirmPassword, gender } = req.body;

    if (!fullName || !username || !email || !password || !confirmPassword || !gender) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!EMAIL_RE.test(normalizedEmail)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ error: "Username already taken" });
    }

    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(400).json({ error: "Email already in use" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const profilePic =
      gender === "male"
        ? `https://avatar.iran.liara.run/public/boy?username=${username}`
        : `https://avatar.iran.liara.run/public/girl?username=${username}`;

    const newUser = new User({
      fullName,
      username,
      email: normalizedEmail,
      password: hashedPassword,
      gender,
      profilePic,
    });

    await newUser.save();
    generateTokenAndSetCookie(newUser._id, res);

    res.status(201).json(userResponse(newUser));
  } catch (error) {
    console.error("signup error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    const identifier = (username || req.body.email || "").trim();

    if (!identifier || !password) {
      return res.status(400).json({ error: "Username/email and password required" });
    }

    const isEmail = identifier.includes("@");
    const user = await User.findOne(
      isEmail ? { email: identifier.toLowerCase() } : { username: identifier }
    );
    if (!user || !user.password) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    generateTokenAndSetCookie(user._id, res);
    res.status(200).json(userResponse(user));
  } catch (error) {
    console.error("login error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const logout = (req, res) => {
  try {
    res.cookie("jwt", "", { maxAge: 0 });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("logout error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.status(200).json(userResponse(user));
  } catch (error) {
    console.error("getMe error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const { username, bio, currentPassword, newPassword, confirmNewPassword } = req.body;

    // Зміна username
    if (username && username !== user.username) {
      const taken = await User.findOne({ username });
      if (taken) return res.status(400).json({ error: "Username already taken" });
      user.username = username;
    }

    // Зміна bio
    if (bio !== undefined) {
      user.bio = bio.trim().slice(0, 200);
    }

    // Зміна / встановлення пароля
    // Якщо у користувача ще немає пароля (Google-вхід), currentPassword не потрібен
    if (newPassword || confirmNewPassword || (user.password && currentPassword)) {
      if (!newPassword || !confirmNewPassword) {
        return res.status(400).json({ error: "Fill in new password fields" });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters" });
      }
      if (newPassword !== confirmNewPassword) {
        return res.status(400).json({ error: "New passwords do not match" });
      }
      if (user.password) {
        if (!currentPassword) {
          return res.status(400).json({ error: "Current password is required" });
        }
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) return res.status(400).json({ error: "Current password is incorrect" });
      }
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(newPassword, salt);
    }

    await user.save();
    res.status(200).json(userResponse(user));
  } catch (error) {
    console.error("updateProfile error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No image provided" });

    const user = await User.findById(req.user._id);

    // Видалити старий аватар з диску (якщо він збережений локально)
    if (user.profilePic && user.profilePic.startsWith("/uploads/avatars/")) {
      const oldFile = path.join(avatarsDir, path.basename(user.profilePic));
      fs.unlink(oldFile, () => {});
    }

    user.profilePic = `/uploads/avatars/${req.file.filename}`;
    await user.save();

    res.status(200).json(userResponse(user));
  } catch (error) {
    console.error("updateAvatar error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const googleAuth = async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ error: "Missing Google credential" });
    if (!process.env.GOOGLE_CLIENT_ID) {
      console.error("googleAuth: GOOGLE_CLIENT_ID is not set in backend .env");
      return res.status(500).json({ error: "Google auth is not configured on server" });
    }

    let ticket;
    try {
      ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
    } catch (verifyError) {
      console.error("googleAuth verify failed:", verifyError.message);
      return res.status(401).json({ error: `Google token invalid: ${verifyError.message}` });
    }
    const payload = ticket.getPayload();
    if (!payload?.email_verified) {
      return res.status(400).json({ error: "Google email is not verified" });
    }

    const { sub: googleId, email, name, picture } = payload;

    let user = await User.findOne({ googleId });
    if (!user) {
      // Link existing account by email if any
      user = await User.findOne({ email });
      if (user) {
        user.googleId = googleId;
        if (!user.profilePic && picture) user.profilePic = picture;
        await user.save();
      } else {
        const username = await generateUniqueUsername(email.split("@")[0]);
        user = await User.create({
          fullName: name || email.split("@")[0],
          username,
          email,
          googleId,
          profilePic: picture || "",
        });
      }
    }

    generateTokenAndSetCookie(user._id, res);
    res.status(200).json(userResponse(user));
  } catch (error) {
    console.error("googleAuth error:", error.message);
    res.status(401).json({ error: "Google authentication failed" });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Valid email is required" });
    }

    const user = await User.findOne({ email });
    // Reply success even if user not found — to prevent email enumeration
    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const hashed = crypto.createHash("sha256").update(rawToken).digest("hex");
      user.resetPasswordToken = hashed;
      user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 min
      await user.save();

      const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
      const resetUrl = `${frontendUrl}/reset-password/${rawToken}`;

      try {
        await sendPasswordResetEmail({ to: email, resetUrl, fullName: user.fullName });
      } catch (mailErr) {
        console.error("forgotPassword: mail send failed:", mailErr.message);
        return res.status(500).json({ error: "Failed to send email. Check SMTP config." });
      }
    }

    res.status(200).json({ message: "If that email exists, a reset link has been sent." });
  } catch (error) {
    console.error("forgotPassword error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!token) return res.status(400).json({ error: "Missing token" });
    if (!password || !confirmPassword) {
      return res.status(400).json({ error: "Both password fields are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match" });
    }

    const hashed = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() },
    });
    if (!user) {
      return res.status(400).json({ error: "Reset link is invalid or expired" });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    generateTokenAndSetCookie(user._id, res);
    res.status(200).json(userResponse(user));
  } catch (error) {
    console.error("resetPassword error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteAvatar = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user.profilePic && user.profilePic.startsWith("/uploads/avatars/")) {
      const oldFile = path.join(avatarsDir, path.basename(user.profilePic));
      fs.unlink(oldFile, () => {});
    }

    // Повернути дефолтний аватар за статтю
    user.profilePic =
      user.gender === "male"
        ? `https://avatar.iran.liara.run/public/boy?username=${user.username}`
        : `https://avatar.iran.liara.run/public/girl?username=${user.username}`;

    await user.save();
    res.status(200).json(userResponse(user));
  } catch (error) {
    console.error("deleteAvatar error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
