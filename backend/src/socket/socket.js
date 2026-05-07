import { Server } from "socket.io";
import http from "http";
import express from "express";
import Conversation from "../models/conversation.model.js";
import User from "../models/user.model.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173"],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// userId → socketId
const userSocketMap = new Map();

export const getReceiverSocketId = (userId) => {
  return userSocketMap.get(userId.toString());
};

// Make a user's socket join a group room (called when user is added to group)
export const joinGroupRoom = (userId, groupId) => {
  const socketId = userSocketMap.get(userId.toString());
  if (socketId) {
    const socket = io.sockets.sockets.get(socketId);
    socket?.join(`group:${groupId}`);
  }
};

io.on("connection", async (socket) => {
  const userId = socket.handshake.query.userId;

  if (userId) {
    userSocketMap.set(userId, socket.id);
    console.log(`User connected: ${userId} → socket ${socket.id}`);

    // Join all group rooms this user belongs to
    try {
      const groups = await Conversation.find({
        type: "group",
        participants: userId,
      }).select("_id");
      groups.forEach((g) => socket.join(`group:${g._id}`));
    } catch (e) {
      console.error("Error joining group rooms:", e.message);
    }
  }

  io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));

  socket.on("typing", ({ receiverId, isGroup, conversationId }) => {
    if (isGroup && conversationId) {
      socket.to(`group:${conversationId}`).emit("typing", {
        senderId: userId,
        conversationId,
      });
    } else {
      const receiverSocketId = userSocketMap.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("typing", { senderId: userId });
      }
    }
  });

  socket.on("stopTyping", ({ receiverId, isGroup, conversationId }) => {
    if (isGroup && conversationId) {
      socket.to(`group:${conversationId}`).emit("stopTyping", {
        senderId: userId,
        conversationId,
      });
    } else {
      const receiverSocketId = userSocketMap.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("stopTyping", { senderId: userId });
      }
    }
  });

  socket.on("disconnect", async () => {
    if (userId) {
      userSocketMap.delete(userId);
      console.log(`User disconnected: ${userId}`);
      try {
        const lastSeen = new Date();
        await User.findByIdAndUpdate(userId, { lastSeen });
        io.emit("userLastSeen", { userId, lastSeen });
      } catch (e) {
        console.error("Failed to update lastSeen:", e.message);
      }
    }
    io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
  });
});

export { app, io, server };
