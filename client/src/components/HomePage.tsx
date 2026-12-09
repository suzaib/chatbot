import { useEffect, useState } from "react";
import ChatList from "../pages/ChatSection/ChatList";
import Layout from "./Layout";
import { motion } from 'framer-motion';
import type { Contact } from "../types/contact";
import { getAllUsers } from "../services/user.service";

const HomePage = () => {
  const [allUsers, setAllUsers] = useState<Contact[]>([]);


  //Async functions always return a promise
  //Function to get all the users
  const fetchAllUsers = async (): Promise<void> => {
    try {
      const result = await getAllUsers();
      if (result.status === 'success' && result.data) setAllUsers(result.data);
    }
    catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    fetchAllUsers();
  }, [])
  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="h-full">
        <ChatList
          contacts={allUsers}
        />
      </motion.div>
    </Layout>
  )
}

export default HomePage