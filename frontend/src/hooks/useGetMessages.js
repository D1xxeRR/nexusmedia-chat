import { useEffect, useState } from "react";
import axiosInstance from "../lib/axios.js";
import toast from "react-hot-toast";
import { useConversationStore } from "../zustand/useConversationStore.js";

const useGetMessages = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { selectedConversation, setMessages } = useConversationStore();

  useEffect(() => {
    if (!selectedConversation?._id) return;

    const getMessages = async () => {
      setIsLoading(true);
      try {
        const res = await axiosInstance.get(`/messages/${selectedConversation._id}`);
        setMessages(res.data);
      } catch (error) {
        toast.error(error.response?.data?.error || "Failed to load messages");
      } finally {
        setIsLoading(false);
      }
    };

    getMessages();
  }, [selectedConversation?._id, setMessages]);

  return { isLoading };
};

export default useGetMessages;
