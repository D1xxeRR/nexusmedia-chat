import { useState } from "react";
import axiosInstance from "../lib/axios.js";
import toast from "react-hot-toast";
import { useConversationStore } from "../zustand/useConversationStore.js";

const useSendMessage = () => {
  const [isSending, setIsSending] = useState(false);
  const { selectedConversation, messages, setMessages } = useConversationStore();

  const sendMessage = async ({ message, imageFile, file, audioFile, replyTo }) => {
    if (!selectedConversation?._id) return;

    setIsSending(true);
    try {
      const formData = new FormData();
      if (message)   formData.append("message", message);
      if (imageFile) formData.append("image", imageFile);
      if (file)      formData.append("file", file);
      if (audioFile) formData.append("audio", audioFile);
      if (replyTo)   formData.append("replyTo", replyTo);

      const res = await axiosInstance.post(
        `/messages/send/${selectedConversation._id}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      setMessages([...messages, res.data]);
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  return { sendMessage, isSending };
};

export default useSendMessage;
