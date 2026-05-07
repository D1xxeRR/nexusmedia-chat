import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import {
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  reactToMessage,
  forwardMessage,
  pinMessage,
  clearConversation,
} from "../controllers/message.controller.js";
import protectRoute from "../middleware/protectRoute.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadsDir = path.join(__dirname, "../../uploads");
const filesDir  = path.join(__dirname, "../../uploads/files");
const audioDir  = path.join(__dirname, "../../uploads/audio");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === "file") {
      fs.mkdirSync(filesDir, { recursive: true });
      cb(null, filesDir);
    } else if (file.fieldname === "audio") {
      fs.mkdirSync(audioDir, { recursive: true });
      cb(null, audioDir);
    } else {
      cb(null, uploadsDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const ALLOWED_DOC_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "application/zip",
  "application/x-zip-compressed",
  "application/x-rar-compressed",
  "application/x-7z-compressed",
]);

const fileFilter = (req, file, cb) => {
  if (file.fieldname === "image") {
    const ok = /jpeg|jpg|png|gif|webp/.test(path.extname(file.originalname).toLowerCase());
    ok ? cb(null, true) : cb(new Error("Only image files allowed"));
  } else if (file.fieldname === "file") {
    const okExt = /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|md|zip|rar|7z)$/i.test(file.originalname);
    ALLOWED_DOC_MIMES.has(file.mimetype) || okExt
      ? cb(null, true)
      : cb(new Error("File type not allowed"));
  } else if (file.fieldname === "audio") {
    const ok = file.mimetype.startsWith("audio/") ||
      /\.(webm|ogg|mp4|m4a|wav|opus)$/i.test(file.originalname);
    ok ? cb(null, true) : cb(new Error("Only audio files allowed"));
  } else {
    cb(null, true);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 25 * 1024 * 1024 },
});

const router = express.Router();

router.get("/:id", protectRoute, getMessages);
router.post(
  "/send/:id",
  protectRoute,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "file",  maxCount: 1 },
    { name: "audio", maxCount: 1 },
  ]),
  sendMessage
);
router.put("/edit/:messageId", protectRoute, editMessage);
router.delete("/delete/:messageId", protectRoute, deleteMessage);
router.post("/react/:messageId", protectRoute, reactToMessage);
router.post("/forward/:messageId", protectRoute, forwardMessage);
router.put("/pin/:messageId", protectRoute, pinMessage);
router.delete("/clear/:userId", protectRoute, clearConversation);

export default router;
