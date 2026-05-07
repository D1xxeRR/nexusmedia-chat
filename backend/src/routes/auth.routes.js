import express from "express";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { signup, login, logout, getMe, updateProfile, updateAvatar, deleteAvatar, googleAuth, forgotPassword, resetPassword } from "../controllers/auth.controller.js";
import protectRoute from "../middleware/protectRoute.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../../uploads/avatars"));
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const avatarFilter = (req, file, cb) => {
  if (/jpeg|jpg|png|webp/.test(file.mimetype)) cb(null, true);
  else cb(new Error("Only image files allowed"));
};

const uploadAvatar = multer({
  storage: avatarStorage,
  fileFilter: avatarFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/google", googleAuth);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.post("/logout", logout);
router.get("/me", protectRoute, getMe);
router.put("/update-profile", protectRoute, updateProfile);
router.put("/update-avatar", protectRoute, uploadAvatar.single("avatar"), updateAvatar);
router.delete("/delete-avatar", protectRoute, deleteAvatar);

export default router;
