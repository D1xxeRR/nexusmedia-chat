import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import { io, joinGroupRoom } from "../socket/socket.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const createGroup = async (req, res) => {
  try {
    const { groupName, description, memberIds } = req.body;
    const creatorId = req.user._id;

    if (!groupName?.trim()) {
      return res.status(400).json({ error: "Group name is required" });
    }

    const parsedMemberIds = Array.isArray(memberIds)
      ? memberIds
      : JSON.parse(memberIds || "[]");

    const participantSet = new Set([creatorId.toString(), ...parsedMemberIds]);
    const participants = Array.from(participantSet);

    let groupAvatar = "";
    if (req.file) {
      groupAvatar = `/uploads/avatars/${req.file.filename}`;
    }

    const conversation = await Conversation.create({
      type: "group",
      groupName: groupName.trim(),
      groupAvatar,
      description: description?.trim() || "",
      createdBy: creatorId,
      admins: [creatorId],
      participants,
    });

    await conversation.populate("participants", "fullName username profilePic");
    await conversation.populate("createdBy", "fullName username");

    // Make all online participants join the socket room
    for (const pId of participants) {
      joinGroupRoom(pId, conversation._id.toString());
    }

    res.status(201).json({ ...conversation.toObject(), isGroup: true });
  } catch (error) {
    console.error("createGroup error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getGroups = async (req, res) => {
  try {
    const userId = req.user._id;

    const groups = await Conversation.find({
      type: "group",
      participants: userId,
    })
      .populate("participants", "fullName username profilePic")
      .populate("createdBy", "fullName username")
      .sort({ updatedAt: -1 });

    res.status(200).json(groups.map((g) => ({ ...g.toObject(), isGroup: true })));
  } catch (error) {
    console.error("getGroups error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getGroupInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const group = await Conversation.findOne({
      _id: id,
      type: "group",
      participants: userId,
    })
      .populate("participants", "fullName username profilePic")
      .populate("createdBy", "fullName username")
      .populate("admins", "_id");

    if (!group) return res.status(404).json({ error: "Group not found" });

    res.status(200).json({ ...group.toObject(), isGroup: true });
  } catch (error) {
    console.error("getGroupInfo error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const { groupName, description } = req.body;
    const userId = req.user._id;

    const group = await Conversation.findOne({ _id: id, type: "group" });
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (!group.admins.some((a) => a.toString() === userId.toString())) {
      return res.status(403).json({ error: "Only admins can update the group" });
    }

    if (groupName?.trim()) group.groupName = groupName.trim();
    if (description !== undefined) group.description = description.trim();

    await group.save();

    io.to(`group:${id}`).emit("groupUpdated", {
      _id: id,
      groupName: group.groupName,
      description: group.description,
    });

    res.status(200).json(group);
  } catch (error) {
    console.error("updateGroup error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateGroupAvatar = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const group = await Conversation.findOne({ _id: id, type: "group" });
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (!group.admins.some((a) => a.toString() === userId.toString())) {
      return res.status(403).json({ error: "Only admins can update the group avatar" });
    }

    if (!req.file) return res.status(400).json({ error: "No file provided" });

    if (group.groupAvatar) {
      const oldPath = path.join(
        __dirname,
        "../../uploads/avatars",
        path.basename(group.groupAvatar)
      );
      fs.unlink(oldPath, () => {});
    }

    group.groupAvatar = `/uploads/avatars/${req.file.filename}`;
    await group.save();

    io.to(`group:${id}`).emit("groupUpdated", {
      _id: id,
      groupAvatar: group.groupAvatar,
    });

    res.status(200).json({ groupAvatar: group.groupAvatar });
  } catch (error) {
    console.error("updateGroupAvatar error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const addMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId: targetUserId } = req.body;
    const currentUserId = req.user._id;

    const group = await Conversation.findOne({ _id: id, type: "group" });
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (!group.admins.some((a) => a.toString() === currentUserId.toString())) {
      return res.status(403).json({ error: "Only admins can add members" });
    }

    if (group.participants.some((p) => p.toString() === targetUserId)) {
      return res.status(400).json({ error: "User is already a member" });
    }

    group.participants.push(targetUserId);
    await group.save();

    const newMember = await User.findById(targetUserId).select(
      "fullName username profilePic"
    );

    joinGroupRoom(targetUserId, id);

    io.to(`group:${id}`).emit("groupMemberAdded", { _id: id, member: newMember });

    res.status(200).json(newMember);
  } catch (error) {
    console.error("addMember error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const removeMember = async (req, res) => {
  try {
    const { id, userId: targetUserId } = req.params;
    const currentUserId = req.user._id;

    const group = await Conversation.findOne({ _id: id, type: "group" });
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (!group.admins.some((a) => a.toString() === currentUserId.toString())) {
      return res.status(403).json({ error: "Only admins can remove members" });
    }

    if (group.createdBy.toString() === targetUserId) {
      return res.status(403).json({ error: "Cannot remove the group creator" });
    }

    group.participants = group.participants.filter(
      (p) => p.toString() !== targetUserId
    );
    group.admins = group.admins.filter((a) => a.toString() !== targetUserId);
    await group.save();

    io.to(`group:${id}`).emit("groupMemberRemoved", { _id: id, userId: targetUserId });

    res.status(200).json({ userId: targetUserId });
  } catch (error) {
    console.error("removeMember error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const leaveGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const group = await Conversation.findOne({ _id: id, type: "group" });
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (!group.participants.some((p) => p.toString() === userId.toString())) {
      return res.status(400).json({ error: "You are not a member of this group" });
    }

    if (group.createdBy.toString() === userId.toString()) {
      return res
        .status(400)
        .json({ error: "Creator cannot leave. Delete the group instead." });
    }

    group.participants = group.participants.filter(
      (p) => p.toString() !== userId.toString()
    );
    group.admins = group.admins.filter(
      (a) => a.toString() !== userId.toString()
    );
    await group.save();

    io.to(`group:${id}`).emit("groupMemberLeft", {
      _id: id,
      userId: userId.toString(),
    });

    res.status(200).json({ message: "Left group successfully" });
  } catch (error) {
    console.error("leaveGroup error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const group = await Conversation.findOne({ _id: id, type: "group" });
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (group.createdBy.toString() !== userId.toString()) {
      return res
        .status(403)
        .json({ error: "Only the group creator can delete the group" });
    }

    const msgs = await Message.find({ _id: { $in: group.messages } });
    for (const msg of msgs) {
      if (msg.image)
        fs.unlink(path.join(__dirname, "../../uploads", path.basename(msg.image)), () => {});
      if (msg.file)
        fs.unlink(path.join(__dirname, "../../uploads/files", path.basename(msg.file)), () => {});
    }
    await Message.deleteMany({ _id: { $in: group.messages } });

    if (group.groupAvatar) {
      fs.unlink(
        path.join(__dirname, "../../uploads/avatars", path.basename(group.groupAvatar)),
        () => {}
      );
    }

    io.to(`group:${id}`).emit("groupDeleted", { _id: id });

    await group.deleteOne();

    res.status(200).json({ message: "Group deleted" });
  } catch (error) {
    console.error("deleteGroup error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const makeAdmin = async (req, res) => {
  try {
    const { id, userId: targetUserId } = req.params;
    const currentUserId = req.user._id;

    const group = await Conversation.findOne({ _id: id, type: "group" });
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (group.createdBy.toString() !== currentUserId.toString()) {
      return res.status(403).json({ error: "Only the creator can assign admins" });
    }

    if (!group.participants.some((p) => p.toString() === targetUserId)) {
      return res.status(400).json({ error: "User is not a member" });
    }

    const isCurrentlyAdmin = group.admins.some((a) => a.toString() === targetUserId);
    if (isCurrentlyAdmin) {
      group.admins = group.admins.filter((a) => a.toString() !== targetUserId);
    } else {
      group.admins.push(targetUserId);
    }

    await group.save();
    const isNowAdmin = !isCurrentlyAdmin;

    io.to(`group:${id}`).emit("groupAdminChanged", {
      _id: id,
      userId: targetUserId,
      isAdmin: isNowAdmin,
    });

    res.status(200).json({ userId: targetUserId, isAdmin: isNowAdmin });
  } catch (error) {
    console.error("makeAdmin error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
