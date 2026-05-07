import User from "../models/user.model.js";

export const getUsersForSidebar = async (req, res) => {
  try {
    const currentUserId = req.user._id;

    const [users, currentUser] = await Promise.all([
      User.find({ _id: { $ne: currentUserId } }).select("-password"),
      User.findById(currentUserId).select("pinnedChats"),
    ]);

    const pinnedOrder = (currentUser.pinnedChats || []).map((id) => id.toString());
    const pinnedSet = new Set(pinnedOrder);

    const usersWithPinned = users.map((u) => ({
      ...u.toObject(),
      isPinned: pinnedSet.has(u._id.toString()),
    }));

    res.status(200).json({ users: usersWithPinned, pinnedOrder });
  } catch (error) {
    console.error("getUsersForSidebar error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const pinChat = async (req, res) => {
  try {
    const { chatId } = req.params;
    const currentUserId = req.user._id;

    const user = await User.findById(currentUserId).select("pinnedChats");
    const idx = user.pinnedChats.findIndex((id) => id.toString() === chatId);

    let isPinned;
    if (idx !== -1) {
      user.pinnedChats.splice(idx, 1);
      isPinned = false;
    } else {
      user.pinnedChats.push(chatId);
      isPinned = true;
    }

    await user.save();
    res.status(200).json({ chatId, isPinned });
  } catch (error) {
    console.error("pinChat error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const reorderPinnedChats = async (req, res) => {
  try {
    const { order } = req.body; // array of IDs in new order
    if (!Array.isArray(order)) return res.status(400).json({ error: "order must be an array" });

    const currentUserId = req.user._id;
    const user = await User.findById(currentUserId).select("pinnedChats");

    // Only keep IDs that are currently pinned (prevents injecting arbitrary IDs)
    const pinnedSet = new Set(user.pinnedChats.map((id) => id.toString()));
    user.pinnedChats = order.filter((id) => pinnedSet.has(id));

    await user.save();
    res.status(200).json({ ok: true });
  } catch (error) {
    console.error("reorderPinnedChats error:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
