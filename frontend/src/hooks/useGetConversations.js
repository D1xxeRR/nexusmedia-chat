import { useEffect, useState } from "react";
import axiosInstance from "../lib/axios.js";
import toast from "react-hot-toast";
import { useConversationStore } from "../zustand/useConversationStore.js";

export const buildSortedConversations = (users, groups, pinnedOrder) => {
  const pinnedSet = new Set(pinnedOrder);

  const usersWithFlag = users.map((u) => ({ ...u, isGroup: false }));
  const groupsWithFlag = groups.map((g) => ({ ...g, isPinned: pinnedSet.has(g._id) }));

  const allById = {};
  for (const c of [...usersWithFlag, ...groupsWithFlag]) allById[c._id] = c;

  // Pinned in backend-defined order
  const pinned = pinnedOrder.map((id) => allById[id]).filter(Boolean);

  const unpinnedUsers  = usersWithFlag.filter((u) => !pinnedSet.has(u._id));
  const unpinnedGroups = groupsWithFlag.filter((g) => !g.isPinned);

  return [...pinned, ...unpinnedUsers, ...unpinnedGroups];
};

const useGetConversations = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { conversations, setConversations, conversationsVersion } =
    useConversationStore();

  useEffect(() => {
    const getConversations = async () => {
      setIsLoading(true);
      try {
        const [usersRes, groupsRes] = await Promise.all([
          axiosInstance.get("/users"),
          axiosInstance.get("/groups"),
        ]);

        const { users, pinnedOrder } = usersRes.data;
        const groups = groupsRes.data;

        setConversations(buildSortedConversations(users, groups, pinnedOrder));
      } catch (error) {
        toast.error(error.response?.data?.error || "Failed to load conversations");
      } finally {
        setIsLoading(false);
      }
    };

    getConversations();
  }, [conversationsVersion]);

  return { conversations, isLoading };
};

export default useGetConversations;
