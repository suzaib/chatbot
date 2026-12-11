import { useRef, useState } from "react";
import { FaCheck, FaCheckDouble, FaPlus, FaRegCopy, FaSmile } from "react-icons/fa";
import { HiDotsVertical } from "react-icons/hi";
import { RxCross2 } from "react-icons/rx";
import useOutsideClick from "../../hooks/useOutsideClick";
import EmojiPicker, {Theme} from "emoji-picker-react";
import { MdDelete } from "react-icons/md";
import type { User } from "../../types/user";
import type { Message } from "../../types/message";
import {format} from "date-fns";

interface MessageBubbleProps{
  message:Message;
  theme:"dark"|"light";
  onReact:(messageId:string,emoji:string)=>void;
  currentUser:User | null;
  deleteMessage:(messageId:string)=>Promise<boolean>;
}

const MessageBubble = ({ message, theme, onReact, currentUser, deleteMessage }:MessageBubbleProps) => {

  const quickReactions = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  const messageRef = useRef<HTMLDivElement | null>(null);
  const [showOptions, setShowOptions] = useState(false);

  const optionRef = useRef<HTMLDivElement | null>(null);

  const emojiPickerRef = useRef<HTMLDivElement | null>(null);
  const reactionMenuRef = useRef<HTMLDivElement | null>(null);

  const isUserMessage = !!currentUser && message.sender?._id === currentUser?._id;

  const bubbleClass = isUserMessage ? `chat-end` : `chat-start`;

  const bubbleContentClass = isUserMessage ? `chat-bubble md:max-w-[50%] min-w-[130px] ${theme === 'dark' ? "bg-[#144d38] text-white" : "bg-[#d9fdd3] text-black"}` :
    `chat-bubble md:max-w-[50%] min-w-[130px] ${theme === 'dark' ? "bg-[#144d38] text-white" : "bg-[#d9fdd3] text-black"}`;

  const handleReact = (emoji:string) => {
    onReact(message._id, emoji);
    setShowEmojiPicker(false);
    setShowReactions(false);
  };

  useOutsideClick(emojiPickerRef, () => {
    if (showEmojiPicker) setShowEmojiPicker(false);
  });

  useOutsideClick(reactionMenuRef, () => {
    if (showReactions) setShowReactions(false);
  });

  useOutsideClick(optionRef, () => {
    if (showOptions) setShowOptions(false);
  });

  const createdAt=new Date(message.createdAt);
  return (
    <div className={`chat ${bubbleClass}`}>
      <div
        ref={messageRef}
        className={`${bubbleContentClass} relative group`}
      >
        <div className="flex justify-center gap-2">
          {message.contentType === 'text' && <p className="mr-2">{message.content}</p>}
          {message.contentType === 'image' && (
            <div>
              <img
                src={message.imageOrVideoURL}
                alt="image-video"
                className="rounded-lg max-w-xs"
              />
              <p className="mt-1">{message.content}</p>
            </div>
          )}
          {message.contentType==='video' && (
            <div>
              <video
                src={message.imageOrVideoURL}
                controls
                className="rounded-lg max-w-xs"
              />
              <p className="mt-1">{message.content}</p>
            </div>
          )}
        </div>

        <div className="self-end flex items-center justify-center justify-end gap-1 text-xs opacity-60 mt-2 ml-2">
          <span>
            {!Number.isNaN(createdAt.getTime())? format(createdAt,"HH:mm"):""}
          </span>
          {isUserMessage && (
            <>
              {message.messageStatus === 'send' && <FaCheck size={12} />}
              {message.messageStatus === 'delivered' && <FaCheckDouble size={12} />}
              {message.messageStatus === 'read' && <FaCheckDouble className="text-blue-900" size={12} />}
            </>
          )}
        </div>

        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
          <button
            className={`p-1 rounded-full ${theme === 'dark' ? "text-white" : "text-gray-800"}`}
            onPointerDown={(e)=>e.stopPropagation()}
            onClick={() =>{
              setShowEmojiPicker(false);
              setShowReactions(false);
              setShowOptions((prev) => !prev)}
            }
          >
            <HiDotsVertical size={18} />
          </button>
        </div>

        <div className={`absolute ${isUserMessage ? "-left-10" : "-right-10"} top-1/2 transform -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-2`}>
          <button
            onPointerDown={(e)=>e.stopPropagation()}
            onClick={() =>{
              setShowOptions(false);
              setShowEmojiPicker(false);
              setShowReactions((prev)=>!prev)}
            }
            className={`p-2 rounded-full shadow-lg ${theme === 'dark' ? "bg-[#202c33] hover:bg-[#202c33]/80" : "bg-white hover:bg-gray-100"}`}>
            <FaSmile className={`${theme === 'dark' ? "text-gray-300" : "text-gray-600"}`} />
          </button>
        </div>

        {showReactions && (
          <div
            ref={reactionMenuRef}
            className={`absolute -top-8 ${isUserMessage ? "left-0" : "left-36"} transform -translate-x-1/2 flex items-center bg-[#202c33]/90 rounded-full px-2 py-1.5 gap-1 shadow-lg z-50`}
          >
            {quickReactions.map((emoji, index) => (
              <button
                key={index}
                onClick={() => handleReact(emoji)}
                className="hover:scale-125 transition-transform p-1"
              >
                {emoji}
              </button>
            ))}
            <div className="w-[1px] h-5 bg-gray-600 mx-1" />
            <button
              className="hover:bg-[#ffffff1a] rounded-full p-1"
              onClick={() => setShowEmojiPicker(true)}
            >
              <FaPlus className="h-4 w-4 text-gray-300" />
            </button>
          </div>
        )}

        {showEmojiPicker && (
          <div
            ref={emojiPickerRef}
            className="absolute left-0 mb-6 z-50"
          >
            <div className="relative">
              <EmojiPicker
                onEmojiClick={(emojiObject) => handleReact(emojiObject.emoji)}
                theme={theme==='dark'? Theme.DARK : Theme.LIGHT}
              />

              <button
                onClick={() => setShowEmojiPicker(false)}
                className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              >
                <RxCross2 />
              </button>
            </div>
          </div>
        )}

        {message.reactions && message.reactions.length > 0 && (
          <div className={`absolute -bottom-5 ${isUserMessage ? "right-2" : "left-2"} ${theme === 'dark' ? "bg-[#2a3942]" : "bg-gray-200"} rounded-full px-2 shadow-md`}>
            {message.reactions.map((reaction, idx) => (
              <span key={idx} className="mr-1">
                {reaction.emoji}
              </span>
            ))}
          </div>
        )}

        {showOptions && (
          <div
            ref={optionRef}
            className={`absolute top-8 right-1 z-50 w-36 rounded-xl shadow-lg py-2 text-sm ${theme === 'dark' ? "bg-[#1d1f1f] text-white" : "bg-gray-100 text-black"}`}
          >
            <button
              onClick={() => {
                if (message.contentType === 'text' && message.content!==undefined) void navigator.clipboard.writeText(message.content).catch(console.error);
                //The catch at the end handles potential clipboard failures like permission denied by browser

                setShowOptions(false);
              }}
              className="flex items-center w-full px-4 py-2 gap-3 rounded-lg"
            >
              <FaRegCopy size={14} />
              <span>Copy</span>
            </button>

            {isUserMessage && (
              <button
                onClick={async() => {
                  const success=await deleteMessage(message._id);
                  if(success) setShowOptions(false);
                }}
                className="flex items-center w-full px-4 py-2 gap-3 rounded-lg text-red-600"
              >
                <MdDelete className="text-red-600" size={14} />
                <span>Delete</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default MessageBubble