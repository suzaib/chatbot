import { motion } from "framer-motion";
import { FaWhatsapp } from "react-icons/fa";

interface LoaderProps{
  progress?:number;
}

const Loader=({ progress = 0 }:LoaderProps)=>{
  const safeProgress=Math.min(100,Math.max(0,progress));
  return (
    <div 
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-green-400 to-blue-500"
      role="progressBar"
      aria-label="Loading progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safeProgress)}
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{
          duration: 0.5,
          type: "spring",
          stiffness: 260,
          damping: 20,
        }}
        className="mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-white"
      >
        <FaWhatsapp className="h-16 w-16 text-green-500" />
      </motion.div>

      <div className="mb-4 h-2 w-64 rounded-full bg-white bg-opacity-30">
        <motion.div
          className="h-full rounded-full bg-white"
          initial={{ width: 0 }}
          animate={{ width: `${safeProgress}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      <p className="text-lg font-semibold text-white">
        Loading... {Math.round(safeProgress)}%
      </p>
    </div>
  );
}

export default Loader;

