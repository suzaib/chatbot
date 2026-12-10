import { Fragment, useEffect, useRef, useState } from "react"
import type { ChangeEvent } from "react";

import useThemeStore from "../../store/useThemeStore";
import useUserStore from "../../store/useUserStore";
import useChatStore from "../../store/useChatStore";
import type { Contact } from "../../types/contact";
import type { Message } from "../../types/message";

import { isToday, isYesterday, format } from 'date-fns';
import { FaArrowLeft, FaEllipsisV, FaFile, FaImage, FaLock, FaPaperclip, FaPaperPlane, FaSmile, FaTimes, FaVideo } from "react-icons/fa";
import MessageBubble from "./MessageBubble";
import EmojiPicker, { Theme } from 'emoji-picker-react';

interface ChatWindowProps {
  selectedContact: Contact | null;
  setSelectedContact: (contact: Contact | null) => void;
}

//Check first whether it is a date object and secondly, does it has valid date
const isValidDate = (date: unknown) => {
  return date instanceof Date && !isNaN(date.getTime());
}
const ChatWindow = ({ selectedContact, setSelectedContact }: ChatWindowProps) => {

  //Stores the text the user is typing
  const [message, setMessage] = useState("");

  //Controls whether the emoji picker icon is visible or not
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  //Controls whether the file menu is visible or not
  const [showFileMenu, setShowFileMenu] = useState(false);

  //To show a preview of the file before sending
  const [filePreview, setFilePreview] = useState<string | null>(null);

  //Sets the file selected for sending
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  //Store a timer for the typing indicator
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  //For smooth scrolling
  const messageEndRef = useRef<HTMLDivElement | null>(null);

  //To close the emoji picker if the user clicks outside 
  const emojiPickerRef = useRef<HTMLDivElement | null>(null);

  //Show the file attachment icon
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { theme } = useThemeStore();
  const { user } = useUserStore();

  const {
    messages,
    sendMessage,
    fetchMessages,
    fetchConversations,
    conversations,
    isUserTyping,
    startTyping,
    stopTyping,
    getUserLastSeen,
    isUserOnline,
    addReaction,
    deleteMessage,
  } = useChatStore();

  //Get online status and last seen
  const online = selectedContact ? isUserOnline(selectedContact._id) : false;
  const lastSeen = selectedContact ? getUserLastSeen(selectedContact._id) : null;
  const isTyping = selectedContact ? isUserTyping(selectedContact._id) : false;


  const conversationId = conversations?.find((conv) =>
    conv.participants.some(
      (participant) => participant._id === selectedContact?._id
    ))?._id ?? selectedContact?.conversation?._id;

  useEffect(() => {
    if (conversationId) void fetchMessages(conversationId);
    else {
      useChatStore.setState({
        messages: [],
        currentConversation: null
      })
    }
  }, [conversationId, fetchMessages]);

  useEffect(() => {
    void fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (!showEmojiPicker) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) setShowEmojiPicker(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    }
  }, [showEmojiPicker])
  const scrollToBottom = () => {
    messageEndRef.current?.scrollIntoView({ behavior: "auto" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages])

  useEffect(() => {
    const receiverId = selectedContact?._id;

    if (!receiverId) return;
    if (!message.trim()) {
      stopTyping(receiverId);
      return;
    }

    startTyping(receiverId);
    typingTimeoutRef.current = setTimeout(() => {
      stopTyping(receiverId);
      typingTimeoutRef.current = null;
    }, 2000);

    //The cleanup function runs each time useEffect is called again and when the component umounts
    //It clears any previous timeout, otherwise typing each letter would trigger a new timer
    return () => {
      if (typingTimeoutRef.current !== null) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }

      stopTyping(receiverId);
    };
  }, [message, selectedContact?._id, startTyping, stopTyping])



  //Opening a popup when the user want to send a file
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/") && (!file.type.startsWith("video/"))) return;
    setSelectedFile(file);
    setShowFileMenu(false);

    setFilePreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);

    e.target.value = "";
  };

  useEffect(() => {
    return () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    }
  }, [filePreview]);

  useEffect(()=>{
    setMessage("");
    setSelectedFile(null);
    setFilePreview(null);
  },[selectedContact?._id]);

  const handleSendMessage = async () => {
    if (!selectedContact || !user) return;
    if (!message.trim() && !selectedFile) return;
    try {
      const formData = new FormData();
      formData.append("sender_id", user._id);
      formData.append("receiver_id", selectedContact._id);

      const status = online ? "delivered" : "send";
      formData.append("messageStatus", status);

      if(message.trim()) formData.append("content",message.trim());

      if (selectedFile) formData.append("media", selectedFile, selectedFile.name);

      await sendMessage(formData);

      stopTyping(selectedContact._id);

      setMessage("");
      setFilePreview(null);
      setSelectedFile(null);
      setShowFileMenu(false);
      setShowEmojiPicker(false);
    }
    catch (error) {
      console.error("Failed to send message", error);
    }
  };

    const renderDateSeparator = (date: Date) => {
      if (!isValidDate(date)) return null;

      let dateString;
      if (isToday(date)) dateString = "Today";
      else if (isYesterday(date)) dateString = "Yesterday";
      else dateString = format(date, "EEEE,MMMM d,yyyy");

      return (
        <div className="flex justify-center my-4">
          <span className={`px-4 py-2 rounded-full text-sm ${theme === 'dark' ? "bg-gray-700 text-gray-300" : "bg-gray-200 text-gray-600"}`}>
            {dateString}
          </span>
        </div>
      )
    }

    //Grouping messages
    //We group all valid messages by the date they were created
    //Just like whatsapp on top shows dates like 25/03/2003 and under it shows all the messages on that day, we are doing exactly that
    //First we check whether the messages is actually an array, if it is, then we process it, otherwise we simply return {}
    const groupMessages = messages.filter((msg) =>
      selectedContact && (
        (
          msg.sender?._id === user?._id &&
          msg.receiver?._id === selectedContact._id
        ) || (
          msg.receiver?._id === user?._id &&
          msg.sender?._id === selectedContact._id
        )
      )
    )
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      )
      .reduce<Record<string, Message[]>>((acc, msg) => {
        if (!msg.createdAt) return acc;
        const date = new Date(msg.createdAt);
        if (!isValidDate(date)) return acc;

        const dateString = format(date, "yyyy-MM-dd");
        if (!acc[dateString]) acc[dateString] = [];
        acc[dateString].push(msg);
        return acc;
      }, {})

    const handleReaction = (messageId: string, emoji: string) => {
      addReaction(messageId, emoji);
    }

    if (!selectedContact) return (
      <div className="flex-1 flex flex-col items-center justify-center mx-auto h-screen text-center">
        <div className="max-w-md">
          <img
            src="./whatsapp-logo.png"
            alt="chat-app"
            className="w-full h-auto"
          />
          <h2 className={`text-3xl font-semibold mb-4 ${theme === 'dark' ? "text-white" : "text-black"}`}>
            Select a conversation to start chatting
          </h2>
          <p className={`mb-6 ${theme === 'dark' ? "text-gray-400" : "text-gray-600"}`}>
            Choose a contact from the list on the left side to begin messaging
          </p>
          <p className={`text-sm mt-8 flex items-center justify-center gap-2 ${theme === 'dark' ? "text-gray-400" : "text-gray-600"}`}>
            <FaLock className="h-4 w-4" />
            Your personal messages are end to end encrypted
          </p>
        </div>
      </div>
    )
    return (
      <div className="flex-1 h-screen w-full flex flex-col">
        <div className={`p-4 flex items-center ${theme === 'dark' ? "bg-[#303430] text-white" : "bg-[rgb(239,242,245)] text-gray-600"}`}>
          <button
            className="mr-2 focus:outline-none"
            onClick={() => setSelectedContact(null)}>
            <FaArrowLeft className="h-6 w-6" />
          </button>
          <img
            src={selectedContact?.profilePicture}
            alt={selectedContact?.username}
            className="h-10 w-10 rounded-full"
          />
          <div className="ml-3 flex-grow">
            <h2 className="font-semibold text-start">
              {selectedContact?.username}
            </h2>

            {isTyping ? (
              <div>Typing...</div>
            ) : (
              <p className={`text-sm ${theme === 'dark' ? "text-gray-400" : "text-gray-500"}`}>
                {online ? "Online" : lastSeen && isValidDate(new Date(lastSeen)) ? `Last Seen ${format(new Date(lastSeen), "HH:mm")}` : "Offline"}
              </p>
            )}
          </div>
          <div className="flex items-center space-x-4">
            <button className="focus:outline-none">
              <FaVideo className="h-5 w-5" />
            </button>
            <button className="focus:outline-none">
              <FaEllipsisV className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className={`flex-1 p-4 overflow-y-auto ${theme === 'dark' ? "bg-[#191a1a]" : "bg-[rgb(241,236,239)]"}`}>
          {Object.entries(groupMessages).map(([date, msgs]) => (
            <Fragment key={date}>
              {renderDateSeparator(new Date(`${date}T00:00:00`))}
              {msgs.map((msg) =>(
                <MessageBubble
                  key={msg._id}
                  message={msg}
                  theme={theme}
                  currentUser={user}
                  onReact={handleReaction}
                  deleteMessage={deleteMessage}
                />
              ))}
            </Fragment>
          ))}
          <div ref={messageEndRef} />
        </div>
        {selectedFile && (
          <div className="relative p-2">
            {filePreview? (
            <img
              src={filePreview}
              alt="file-preview"
              className="w-80 object-cover rounded shadow-lg mx-auto"
            />
            ):(
              <p>{selectedFile.name}</p>
            )
            }
            <button
              onClick={() => {
                setSelectedFile(null)
                setFilePreview(null)
              }}
              className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1">
              <FaTimes className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className={`p-4 flex items-center space-x-2 relative ${theme === 'dark' ? "bg-[#303430]" : "bg-white"}`}>
          <button
            className="focus:outline-none"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setShowEmojiPicker((prev) => !prev)}>
            <FaSmile className={`h-6 w-6 ${theme === 'dark' ? "text-gray-400" : "text-gray-500"}`} />
          </button>
          {showEmojiPicker && (
            <div ref={emojiPickerRef} className="absolute left-0 bottom-16 z-50">
              <EmojiPicker
                onEmojiClick={(emojiObject) => {
                  setMessage((prev) => prev + emojiObject.emoji)
                  setShowEmojiPicker(false);
                }}
                theme={theme === 'dark' ? Theme.DARK : Theme.LIGHT}

              />
            </div>
          )}
          <div className="relative">
            <button
              className="focus:outline-none"
              onClick={() => setShowFileMenu(!showFileMenu)}
            >
              <FaPaperclip className={`h-6 w-6 mt-2 ${theme === 'dark' ? "text-gray-400" : "text-gray-500"}`} />
            </button>

            {showFileMenu && (
              <div className={`absolute bottom-full left-0 mb-2 ${theme === 'dark' ? "bg-gray-700" : "bg-white"} rounded-lg shadow-lg`}>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*, video/*"
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex items-center px-4 py-2 w-full transition-colors ${theme === 'dark' ? "hover:bg-gray-500" : "hover:bg-gray-100"}`}>
                  <FaImage className="mr-2" />Image/Video
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex items-center px-4 py-2 w-full transition-colors ${theme === 'dark' ? "hover:bg-gray-500" : "hover:bg-gray-100"}`}>
                  <FaFile className="mr-2" />Documents
                </button>


              </div>
            )}
          </div>

          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) void handleSendMessage();
            }}
            placeholder="Type a message"
            className={`flex-grow px-4 py-2 border rounded-full focus:outline-none focus:ring-2 focus:ring-green-500 ${theme === 'dark' ? "bg-gray-700 text-white border-gray-600" : "bg-white text-black border-gray-300"}`}
          />
          <button
            onClick={handleSendMessage}
            className="focus:outline-none">
            <FaPaperPlane className="h-6 w-6 text-green-500" />
          </button>
        </div>
      </div>
    )
  }

  export default ChatWindow