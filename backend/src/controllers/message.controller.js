import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import { getReceiverSocketId, io } from "../socket/socket.js";
import { classifyImage } from "../lib/imageClassifier.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, "../../uploads");
const filesDir = path.join(__dirname, "../../uploads/files");

const getFileType = (mimetype = "", originalname = "") => {
  if (mimetype === "application/pdf") return "pdf";
  if (mimetype.includes("word") || /\.docx?$/i.test(originalname)) return "word";
  if (mimetype.includes("excel") || mimetype.includes("spreadsheet") || /\.xlsx?$/i.test(originalname)) return "excel";
  if (mimetype.includes("powerpoint") || mimetype.includes("presentation") || /\.pptx?$/i.test(originalname)) return "powerpoint";
  if (mimetype === "text/plain" || /\.(txt|md)$/i.test(originalname)) return "text";
  if (mimetype.includes("zip") || mimetype.includes("rar") || /\.(zip|rar|7z|tar|gz)$/i.test(originalname)) return "archive";
  return "document";
};

const getDocumentTags = (fileType) => {
  const map = {
    pdf: ["document", "pdf"],
    word: ["document", "word"],
    excel: ["spreadsheet", "excel"],
    powerpoint: ["presentation", "slides"],
    text: ["document", "text"],
    archive: ["archive", "files"],
    document: ["document", "file"],
  };
  return map[fileType] || ["document"];
};

// Emit a message event to all other participants of a group
const emitToGroup = (conversationId, participants, senderId, event, data) => {
  io.to(`group:${conversationId}`).emit(event, data);
};

export const getMessages = async (req, res) => {
  try {
    const { id } = req.params;
    const senderId = req.user._id;

    // First try: is this a group conversation ID?
    const groupConv = await Conversation.findOne({
      _id: id,
      type: "group",
      participants: senderId,
    }).populate({
      path: "messages",
      populate: [
        { path: "replyTo", select: "senderId message image file fileName fileType" },
        { path: "senderId", select: "fullName username profilePic" },
      ],
    });

    if (groupConv) {
      return res.status(200).json(groupConv.messages);
    }

    // Fall back: 1:1 lookup by userToChatId
    const conversation = await Conversation.findOne({
      participants: { $all: [senderId, id] },
      type: { $ne: "group" },
    }).populate({
      path: "messages",
      populate: { path: "replyTo", select: "senderId message image file fileName fileType" },
    });

    if (!conversation) {
      return res.status(200).json([]);
    }

    res.status(200).json(conversation.messages);
  } catch (error) {
    console.error("getMessages error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { id: targetId } = req.params;
    const senderId = req.user._id;
    const { message, replyTo } = req.body;

    const imageFile = req.files?.["image"]?.[0];
    const docFile   = req.files?.["file"]?.[0];
    const audioFile = req.files?.["audio"]?.[0];

    let imageUrl = "";
    if (imageFile) imageUrl = `/uploads/${imageFile.filename}`;

    let fileUrl = "";
    let fileName = "";
    let fileType = "";
    if (docFile) {
      fileUrl = `/uploads/files/${docFile.filename}`;
      fileName = Buffer.from(docFile.originalname, "latin1").toString("utf8");
      fileType = getFileType(docFile.mimetype, fileName);
    }

    let audioUrl = "";
    if (audioFile) audioUrl = `/uploads/audio/${audioFile.filename}`;

    if (!message && !imageUrl && !fileUrl && !audioUrl) {
      return res.status(400).json({ error: "Message, image, file or audio is required" });
    }

    let imageTags = [];
    let imageCategory = "";
    if (imageFile) {
      const absolutePath = path.resolve(imageFile.path);
      const result = await classifyImage(absolutePath);
      imageTags = result.tags;
      imageCategory = result.category;
    } else if (docFile) {
      imageTags = getDocumentTags(fileType);
      imageCategory = fileType;
    }

    // Check if targetId is a group conversation
    const groupConv = await Conversation.findOne({
      _id: targetId,
      type: "group",
      participants: senderId,
    });

    if (groupConv) {
      // --- GROUP MESSAGE ---
      const newMessage = new Message({
        senderId,
        conversationId: groupConv._id,
        message: message || "",
        image: imageUrl,
        imageTags,
        imageCategory,
        file: fileUrl,
        fileName,
        fileType,
        audio: audioUrl,
        replyTo: replyTo || null,
      });

      await newMessage.save();

      if (newMessage.replyTo) {
        await newMessage.populate("replyTo", "senderId message image file fileName fileType");
      }
      // Populate sender info for group messages
      await newMessage.populate("senderId", "fullName username profilePic");

      groupConv.messages.push(newMessage._id);
      await groupConv.save();

      // Emit to the entire group room
      io.to(`group:${groupConv._id}`).emit("newMessage", newMessage.toObject());

      return res.status(201).json(newMessage);
    }

    // --- 1:1 MESSAGE ---
    const receiverId = targetId;

    let conversation = await Conversation.findOne({
      participants: { $all: [senderId, receiverId] },
      type: { $ne: "group" },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [senderId, receiverId],
      });
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      message: message || "",
      image: imageUrl,
      imageTags,
      imageCategory,
      file: fileUrl,
      fileName,
      fileType,
      audio: audioUrl,
      replyTo: replyTo || null,
    });

    await newMessage.save();

    if (newMessage.replyTo) {
      await newMessage.populate("replyTo", "senderId message image file fileName fileType");
    }

    conversation.messages.push(newMessage._id);
    await conversation.save();

    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.error("sendMessage error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { message: newText } = req.body;
    const userId = req.user._id;

    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ error: "Message not found" });
    if (msg.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "You can only edit your own messages" });
    }
    if (msg.image) {
      return res.status(400).json({ error: "Cannot edit image messages, delete instead" });
    }

    msg.message = newText;
    await msg.save();

    const payload = { _id: msg._id, message: msg.message };

    if (msg.conversationId) {
      io.to(`group:${msg.conversationId}`).emit("messageEdited", payload);
    } else {
      const receiverSocketId = getReceiverSocketId(msg.receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("messageEdited", payload);
      }
    }

    res.status(200).json(msg);
  } catch (error) {
    console.error("editMessage error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ error: "Message not found" });
    if (msg.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "You can only delete your own messages" });
    }

    if (msg.image) {
      fs.unlink(path.join(uploadsDir, path.basename(msg.image)), () => {});
    }
    if (msg.file) {
      fs.unlink(path.join(filesDir, path.basename(msg.file)), () => {});
    }

    await Conversation.updateOne(
      { messages: messageId },
      { $pull: { messages: messageId } }
    );

    await Message.findByIdAndDelete(messageId);

    const payload = { _id: msg._id };

    if (msg.conversationId) {
      io.to(`group:${msg.conversationId}`).emit("messageDeleted", payload);
    } else {
      const receiverSocketId = getReceiverSocketId(msg.receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("messageDeleted", payload);
      }
    }

    res.status(200).json({ _id: msg._id });
  } catch (error) {
    console.error("deleteMessage error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const reactToMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;
    const userId = req.user._id;

    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ error: "Message not found" });

    const existingIdx = msg.reactions.findIndex(
      (r) => r.userId.toString() === userId.toString() && r.emoji === emoji
    );

    if (existingIdx !== -1) {
      msg.reactions.splice(existingIdx, 1);
    } else {
      msg.reactions = msg.reactions.filter(
        (r) => r.userId.toString() !== userId.toString()
      );
      msg.reactions.push({ userId, emoji });
    }

    await msg.save();

    const payload = { _id: msg._id, reactions: msg.reactions };

    if (msg.conversationId) {
      io.to(`group:${msg.conversationId}`).emit("messageReaction", payload);
    } else {
      const otherUserId =
        msg.senderId.toString() === userId.toString() ? msg.receiverId : msg.senderId;
      const otherSocketId = getReceiverSocketId(otherUserId);
      if (otherSocketId) {
        io.to(otherSocketId).emit("messageReaction", payload);
      }
    }

    res.status(200).json({ _id: msg._id, reactions: msg.reactions });
  } catch (error) {
    console.error("reactToMessage error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const forwardMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { receiverId } = req.body;
    const senderId = req.user._id;

    const original = await Message.findById(messageId);
    if (!original) return res.status(404).json({ error: "Message not found" });

    let conversation = await Conversation.findOne({
      participants: { $all: [senderId, receiverId] },
      type: { $ne: "group" },
    });
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [senderId, receiverId],
      });
    }

    const forwarded = new Message({
      senderId,
      receiverId,
      message: original.message,
      image: original.image,
      imageTags: original.imageTags,
      imageCategory: original.imageCategory,
      file: original.file,
      fileName: original.fileName,
      fileType: original.fileType,
      forwarded: true,
    });

    await forwarded.save();
    conversation.messages.push(forwarded._id);
    await conversation.save();

    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", forwarded);
    }

    res.status(201).json(forwarded);
  } catch (error) {
    console.error("forwardMessage error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const clearConversation = async (req, res) => {
  try {
    const { userId: otherUserId } = req.params;
    const currentUserId = req.user._id;

    const conversation = await Conversation.findOne({
      participants: { $all: [currentUserId, otherUserId] },
      type: { $ne: "group" },
    });

    if (!conversation) {
      return res.status(200).json({ message: "No conversation found" });
    }

    const msgs = await Message.find({ _id: { $in: conversation.messages } });
    for (const msg of msgs) {
      if (msg.image) fs.unlink(path.join(uploadsDir, path.basename(msg.image)), () => {});
      if (msg.file) fs.unlink(path.join(filesDir, path.basename(msg.file)), () => {});
    }

    await Message.deleteMany({ _id: { $in: conversation.messages } });
    conversation.messages = [];
    await conversation.save();

    const otherSocketId = getReceiverSocketId(otherUserId);
    if (otherSocketId) {
      io.to(otherSocketId).emit("conversationCleared", {
        userId: currentUserId.toString(),
      });
    }

    res.status(200).json({ message: "Conversation cleared" });
  } catch (error) {
    console.error("clearConversation error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const pinMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ error: "Message not found" });

    msg.pinned = !msg.pinned;
    await msg.save();

    const payload = { _id: msg._id, pinned: msg.pinned };

    if (msg.conversationId) {
      io.to(`group:${msg.conversationId}`).emit("messagePinned", payload);
    } else {
      const otherUserId =
        msg.senderId.toString() === req.user._id.toString()
          ? msg.receiverId
          : msg.senderId;
      const otherSocketId = getReceiverSocketId(otherUserId);
      if (otherSocketId) {
        io.to(otherSocketId).emit("messagePinned", payload);
      }
    }

    res.status(200).json({ _id: msg._id, pinned: msg.pinned });
  } catch (error) {
    console.error("pinMessage error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
