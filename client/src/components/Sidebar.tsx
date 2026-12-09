import { NavLink, useLocation } from "react-router-dom";
import useUserStore from "../store/useUserStore";
import useThemeStore from "../store/useThemeStore";
import useLayoutStore from "../store/useLayoutStore";
import { FaWhatsapp, FaUserCircle, FaCog } from "react-icons/fa";
import { MdRadioButtonChecked } from "react-icons/md";

import { motion } from 'framer-motion';

interface SidebarProps {
  isMobile: boolean;
}
const Sidebar = ({ isMobile }: SidebarProps) => {

  const location = useLocation();
  const theme = useThemeStore((state) => state.theme);

  const user = useUserStore((state) => state.user);
  const selectedContact = useLayoutStore((state) => state.selectedContact);


  //When we open a chat on mobile, the chat covers the screen completely, therefore no sidebar
  if (
    isMobile &&
    location.pathname === '/home' &&
    selectedContact
  ) return null;
  const sidebarContent = (
    <>
      <NavLink
        to="/home"
        aria-label="Chats"
        className={({ isActive }) =>
          `${isMobile ? "" : "mb-8"} p-2 rounded-full
    ${isActive
            ? "bg-gray-300 shadow-sm text-gray-800"
            : theme === "dark"
              ? "text-gray-300"
              : "text-gray-800"
          } focus-visible:ring-2 focus-visible:ring-blue-500`
        }
      >
        <FaWhatsapp className="h-6 w-6" />
      </NavLink>

      <NavLink
        to="/status"
        aria-label="Status"
        className={({ isActive }) =>
          `${isMobile ? "" : "mb-8"} p-2 rounded-full
    ${isActive
            ? "bg-gray-300 shadow-sm text-gray-800"
            : theme === "dark"
              ? "text-gray-300"
              : "text-gray-800"
          } focus-visible:ring-2 focus-visible:ring-blue-500`
        }
      >
        <MdRadioButtonChecked className="h-6 w-6" />
      </NavLink>

      {!isMobile && <div className="grow" />}

      <NavLink
        to="/user-profile"
        aria-label="Profile"
        className={({ isActive }) =>
          `${isMobile ? "" : "mb-8"} p-2 rounded-full
    ${isActive
            ? "bg-gray-300 shadow-sm text-gray-800"
            : theme === "dark"
              ? "text-gray-300"
              : "text-gray-800"
          } focus-visible:ring-2 focus-visible:ring-blue-500`
        }
      >
        {user?.profilePicture ? (
          <img
            src={user.profilePicture}
            alt=""
            className="h-6 w-6 rounded-full object-cover"
          />
        ) : (
          <FaUserCircle className="h-6 w-6" />
        )}
      </NavLink>

      <NavLink
        to="/settings"
        aria-label="Settings"
        className={({ isActive }) =>
          `${isMobile ? "" : "mb-8"} p-2 rounded-full
    ${isActive
            ? "bg-gray-300 shadow-sm text-gray-800"
            : theme === "dark"
              ? "text-gray-300"
              : "text-gray-800"
          } focus-visible:ring-2 focus-visible:ring-blue-500`
        }
      >
        <FaCog className="h-6 w-6" />
      </NavLink>
    </>
  )
  return (
    <motion.nav
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className={`${isMobile ? "fixed bottom-0 left-0 right-0 h-16" : "w-16 h-screen border-r-2"} ${theme === 'dark' ? "bg-gray-800 border-gray-600" : "bg-[rgb(239,242,254)] border-gray-300"} ${isMobile ? "flex-row justify-around" : "flex-col justify-between"} bg-opacity-90 flex items-center py-4 shadow-lg`}>
      {sidebarContent}
    </motion.nav>
  )
}

export default Sidebar