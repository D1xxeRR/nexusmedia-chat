import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import protectRoute from "../middleware/protectRoute.js";
import {
  createGroup,
  getGroups,
  getGroupInfo,
  updateGroup,
  updateGroupAvatar,
  addMember,
  removeMember,
  leaveGroup,
  deleteGroup,
  makeAdmin,
} from "../controllers/group.controller.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const avatarsDir = path.join(__dirname, "../../uploads/avatars");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(avatarsDir, { recursive: true });
    cb(null, avatarsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `group-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ok = /jpeg|jpg|png|gif|webp/.test(
      path.extname(file.originalname).toLowerCase()
    );
    ok ? cb(null, true) : cb(new Error("Only image files allowed"));
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = express.Router();

router.post("/", protectRoute, upload.single("groupAvatar"), createGroup);
router.get("/", protectRoute, getGroups);
router.get("/:id", protectRoute, getGroupInfo);
router.put("/:id", protectRoute, updateGroup);
router.put("/:id/avatar", protectRoute, upload.single("groupAvatar"), updateGroupAvatar);
router.post("/:id/members", protectRoute, addMember);
router.delete("/:id/members/:userId", protectRoute, removeMember);
router.post("/:id/leave", protectRoute, leaveGroup);
router.delete("/:id", protectRoute, deleteGroup);
router.post("/:id/admins/:userId", protectRoute, makeAdmin);

export default router;
