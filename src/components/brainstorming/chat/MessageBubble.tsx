
import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from "@/contexts/ThemeContext";
import ReactMarkdown from 'react-markdown';

interface MessageBubbleProps {
  content: string;
  role: 'user' | 'assistant' | 'system';
  isLast?: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = memo(({ content, role, isLast = false }) => {
  const { theme } = useTheme();
  const isDarkMode = theme === 'dark';

  // Skip system messages in the UI (they're for context only)
  if (role === 'system') return null;

  // Simplified animation variants - less movement to reduce visual flickering
  const bubbleVariants = {
    hidden: { 
      opacity: 0, 
      y: 10,
    },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { 
        type: "spring", 
        stiffness: 300, // Reduced stiffness
        damping: 25,
        mass: 0.8
      }
    }
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={bubbleVariants}
      className={`max-w-[85%] px-4 py-3 rounded-2xl shadow-sm ${
        role === 'user' 
          ? 'ml-auto bg-indigo-600 text-white dark:bg-indigo-700'
          : isDarkMode
            ? 'mr-auto bg-gray-800 text-gray-100'
            : 'mr-auto bg-white text-gray-800 border border-gray-200'
      }`}
      layoutId={`message-${role}-${content.substring(0, 10)}`} // Stable layoutId to prevent jumps
    >
      <div className={`prose ${
        role === 'user' 
          ? 'prose-invert' 
          : isDarkMode 
            ? 'prose-invert' 
            : 'prose-gray'
      } max-w-none`}>
        <ReactMarkdown>
          {content}
        </ReactMarkdown>
      </div>
    </motion.div>
  );
});

MessageBubble.displayName = 'MessageBubble';

export default MessageBubble;
