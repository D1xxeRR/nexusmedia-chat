import express from "express";
import {
  getUsersForSidebar,
  pinChat,
  reorderPinnedChats,
} from "../controllers/user.controller.js";
import protectRoute from "../middleware/protectRoute.js";

const router = express.Router();

router.get("/", protectRoute, getUsersForSidebar);
router.put("/pin/:chatId", protectRoute, pinChat);
router.put("/pin-order", protectRoute, reorderPinnedChats);

export default router;
