import { useState } from "react";
import { FaPlus, FaSearch } from "react-icons/fa";
import { motion } from "framer-motion";
import formatTimestamp from "../../utils/FormatTime";
import useLayoutStore from "../../store/useLayoutStore";
import useUserStore from "../../store/useUserStore";
import useThemeStore from "../../store/useThemeStore";

import type { Contact } from "../../types/contact";

interface ChatListProps {
  contacts: Contact[];
}
const ChatList = ({ contacts }: ChatListProps) => {
  const setSelectedContact = useLayoutStore(
    (state) => state.setSelectedContact
  );

  const selectedContact = useLayoutStore((state) => state.selectedContact);
  const theme=useThemeStore((state)=>state.theme);
  const user=useUserStore((state)=>state.user);
  const [searchTerms, setSearchTerms] = useState("");

  const normalizedSearch=searchTerms.trim().toLowerCase();
  const filteredContacts=contacts.filter((contact)=>(contact.username??"").toLowerCase().includes(normalizedSearch));

  return (
    <div className={`w-full border-r h-full flex flex-col ${theme === 'dark' ? "bg-[rgb(17,27,33)] border-gray-600" : "bg-white border-gray-200"}`}>
      <div className={`p-4 flex justify-between ${theme === 'dark' ? "text-white" : "text-gray-800"}`}>
        <h2 className="text-xl font-semibold">
          Chats
        </h2>
        <button
          type="button"
          aria-label="Start a new chat"
          disabled 
          className="p-2 bg-green-500 text-white rounded-full opacity-50 cursor-not-allowed">
          <FaPlus />
        </button>
      </div>
      <div className="p-2">
        <div className="relative">
          <FaSearch className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${theme === 'dark' ? "text-gray-400" : "text-gray-800"}`} />
          <input
            aria-label="Search contacts"
            type="text"
            placeholder="Search or start a new chat"
            className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${theme === 'dark' ? "bg-gray-800 text-white border-gray-700 placeholder-gray-500" : "bg-gray-100 text-black border-gray-200 placeholder-gray-400"}`}
            value={searchTerms}
            onChange={(e) => setSearchTerms(e.target.value)}
          />

        </div>
      </div>
      <div className="overflow-y-auto flex-1 min-h-0">
        {filteredContacts.length===0 && (
          <p className='p-4 text-center text-gray-500 text-sm'>
            {normalizedSearch? "No matching contacts found":"No contacts available"}
          </p>
        )}
        {filteredContacts.map((contact) => (
          <motion.button
            type="button"
            aria-label={`Open chat with ${contact.username || "user"}`}
            aria-pressed={selectedContact?._id===contact._id}
            key={contact._id}
            onClick={() => setSelectedContact(contact)}
            className={`p-3 w-full text-left focus-visible:ring-2 focus-visible:ring-green-500 flex items-center cursor-pointer ${selectedContact?._id === contact._id
                ? theme === "dark"
                  ? "bg-gray-700"
                  : "bg-gray-200"
                : theme === "dark"
                  ? "hover:bg-gray-800"
                  : "hover:bg-gray-100"
              }`}            >
            <img
              src={contact.profilePicture || "/default-avatar.png"}
              alt={contact?.username || "User"}
              className="w-12 h-12 rounded-full object-cover shrink-0"
            />

            <div className="ml-3 flex-1 min-w-0">
              <div className="flex justify-between items-baseline">
                <h2 className={`font-semibold ${theme === 'dark' ? "text-white" : "text-black"}`}>
                  {contact.username || "Unknown user"}
                </h2>
                {contact?.conversation?.lastMessage?.createdAt && (
                  <span className={`text-xs ${theme === 'dark' ? "text-gray-500" : "text-gray-400"}`}>
                    {formatTimestamp(contact.conversation.lastMessage.createdAt)}
                  </span>
                )}
              </div>
              <div className="flex justify-between items-baseline">
                <p className={`text-sm min-w-0 flex-1 truncate ${theme === 'dark' ? "text-gray-400" : "text-gray-500"}`}>
                  {contact?.conversation?.lastMessage?.content}
                </p>
                {user && contact.conversation && contact.conversation.unreadCount > 0 && contact.conversation.lastMessage?.receiver === user._id && (
                  <p className={`text-sm font-semibold w-6 h-6 flex items-center justify-center shrink-0 bg-yellow-500 ${theme === 'dark' ? "text-gray-800" : "text-gray-500"} rounded-full`}>
                    {contact.conversation.unreadCount}
                  </p>
                )}
              </div>
            </div>

          </motion.button>
        ))}
      </div>
    </div>
  )
}

export default ChatList