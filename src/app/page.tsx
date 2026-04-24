"use client";

import { useEffect, useState, memo, useRef } from "react";
import { Bot, SendHorizontal, Plus, X } from "lucide-react";
import McpCard from "./components/ui/McpCard";
import { chatData, ChatHistory } from "./constants/ChatData";
import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from 'axios';

type ChatMessage = {
  id: string;
  role: "user" | "bot";
  answer: string;
  timestamp: string;
};

const formatTime = (timestamp: string): string => {
  const date = new Date(timestamp);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;

  return `${displayHours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")} ${period}`;
};

const groupMessagesByDate = (messages: chatData[] = []) => {

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return {};
  }
  const groups: { [key: string]: chatData[] } = {};


  const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' };
  const todayStr = new Date().toLocaleDateString([], options);
  const yesterdayStr = new Date(Date.now() - 86400000).toLocaleDateString([], options);

  messages.forEach((msg) => {
    // Fallback for timestamp if it's missing
    const msgDate = new Date(msg.timestamp || Date.now()).toLocaleDateString([], options);

    let label = msgDate;
    if (msgDate === todayStr) label = "Today";
    else if (msgDate === yesterdayStr) label = "Yesterday";

    if (!groups[label]) groups[label] = [];
    groups[label].push(msg);
  });

  return groups;
};

const TypingEffect = memo(({ text }: { text: string }) => {
  const [displayedText, setDisplayedText] = useState("");
  const counterRef = useRef(0);

  const safeText = text || "";

  useEffect(() => {
    counterRef.current = 0;
    setDisplayedText("");

    const intervalId = setInterval(() => {
      if (counterRef.current >= safeText.length) {
        clearInterval(intervalId);
        return;
      }

      const nextChar = safeText.charAt(counterRef.current);
      counterRef.current++;
      setDisplayedText((prev) => prev + nextChar);
    }, 30);

    return () => clearInterval(intervalId);
  }, [safeText]);

  return <span>{displayedText}</span>;
});

TypingEffect.displayName = "TypingEffect";

// Create an instance for cleaner code
const api = axios.create({
  baseURL: 'http://127.0.0.1:8001',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const askBot = async (query: string): Promise<string> => {
  try {
    // Axios handles JSON.stringify for you automatically
    const response = await api.post('/ask', [{ query }]);

    // Access the data: response.data is the array [{ "answer": "..." }]
    if (response.data && response.data.length > 0) {
      return response.data[0].answer;
    }

    return "I received an empty response.";
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error("Axios Error:", error.response?.data || error.message);
    } else {
      console.error("Unexpected Error:", error);
    }
    return "Connection failed. Is the backend running?";
  }
};



export default function Home() {

  // const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>(ChatHistory);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userQuery = inputValue;
    setInputValue("");
    setIsLoading(true);

    // 1. Add User Message to UI
    setMessages((prev) => [...prev, {
      id: Date.now().toString(),
      role: "user",
      answer: userQuery,
      timestamp: new Date().toISOString(),
    }]);

    try {
      // 2. THE FIX: Send as an OBJECT, not an ARRAY
      const response = await axios.post("http://127.0.0.1:8001/ask", {
        query: userQuery  // Matches exactly: { "query": "string" }
      });

      // 3. Handle Response
      // Note: If your response is also an object (not an array), 
      // use response.data.answer instead of response.data[0].answer
      const botAnswer = response.data.answer || response.data[0]?.answer;

      setMessages((prev) => [...prev, {
        id: (Date.now() + 1).toString(),
        role: "bot",
        answer: botAnswer,
        timestamp: new Date().toISOString(),
      }]);

    } catch (error) {
      console.error("422 Error or Network Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const TypingLoader = () => (
    <div className="flex flex-col items-start mb-2 self-start">
      <div className="bg-white border border-gray-200 p-4 rounded-2xl rounded-tl-none shadow-sm flex gap-1">
        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full dot-bounce"></div>
        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full dot-bounce"></div>
        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full dot-bounce"></div>
      </div>
    </div>


  );

  return (
    <>
      <div className={`mainContainer p-4 bg-[#faf7f7] min-h-screen transition-all       duration-300 ${isModalOpen ? "blur-md scale-[0.98] brightness-90" : ""}`}>

        {/* Add Button */}
        <div className="headerButton h-[10vh] flex justify-end">
          <button onClick={() => setIsModalOpen(true)} className="flex items-center px-4 m-4 border rounded-xl gap-1.5 bg-[#efe3f0] text-[#722477] cursor-pointer hover:bg-[#ead0ecf9] transition-colors">
            <Plus size={17} />
            Tool</button>
        </div>

        <div className="subContainer h-[85vh] flex flex-col justify-between items-center overflow-y-auto">

          <AnimatePresence>
            {/* {messages.length === 0 ? ( */}
            {(messages?.length ?? 0) === 0 ? (
              // Big center logo — takes up the full space above the input
              <motion.div
                layoutId="bot-logo"
                className="flex flex-col items-center justify-center flex-3 w-full gap-4 text-gray-400"
              >
                <motion.div layoutId="bot-icon">
                  <Bot size={90} />
                </motion.div>
                <motion.p layoutId="bot-text" className="text-lg">
                  Search Anything...
                </motion.p>
              </motion.div>
            ) : (
              // Small top-left logo — stays in flow, pushed to the start
              <motion.div
                layoutId="bot-logo"
                className="absolute top-4 left-4 p-2 text-[#722477] z-10 flex gap-2 items-center"
                transition={{ duration: 0.7 }}
              >
                <motion.div layoutId="bot-icon">
                  <Bot size={24} />
                </motion.div>
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.8, duration: 0.4 }} // Delay matches the logo's 0.7s duration
                  className="font-semibold text-sm whitespace-nowrap text-gray-500"
                >
                  Chatbot
                </motion.span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Chat Display Area */}
          <div className="messages-container w-[80vw] flex-1 p-4 flex flex-col gap-4">
            {Object.entries(groupMessagesByDate(messages ?? []) || {}).map(([dateLabel, groupMessages]) => (
              <React.Fragment key={dateLabel}>

                {/* Date Divider (The WhatsApp "Pill") */}
                <div className="flex justify-center my-4">
                  <span className="bg-gray-200 text-gray-600 text-[11px] px-3 py-1 rounded-full uppercase tracking-wider font-semibold">
                    {dateLabel}
                  </span>
                </div>

                {/* Actual Messages for this date */}
                {groupMessages?.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"} mb-2`}
                  >
                    {/* The Message Bubble */}
                    <div
                      className={`max-w-[70%] p-3 rounded-2xl shadow-sm ${msg.role === "user"
                        ? "bg-[#722477] text-white rounded-tr-none"
                        : "bg-white border border-gray-200 text-gray-800 rounded-tl-none"
                        }`}
                    >
                      <p className="text-sm leading-relaxed">
                        <TypingEffect text={msg.answer} />
                      </p>
                    </div>

                    {/* The Time Label (Below the bubble) */}
                    <span className="text-[10px] text-gray-400 mt-1 px-1">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                ))}
              </React.Fragment>
            ))}

            {/* Render the loader when waiting for API response */}
            {isLoading && <TypingLoader />}

            {/* The Anchor with extra height */}
            <div ref={messagesEndRef} className="h-18 w-full shrink-0" />
          </div>

          {/* Input Bar */}
          <div className="chatInput border border-gray-300 rounded-xl w-[80vw] p-2 m-3 fixed bottom-0 flex gap-2 items-center justify-between bg-white shadow-sm">
            <div className="left flex items-center gap-4 flex-1">
              <div className="p-2"><Bot
                className="text-[#722477] opacity-100"
              />
              </div>
              <input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                className="w-full p-2 outline-none border-none focus:ring-0 bg-transparent text-gray-900 placeholder:text-gray-400"
                placeholder="Type Here..."
              />
            </div>
            <div className="right">
              <button
                onClick={handleSendMessage}
                className="flex items-center gap-1.5 bg-[#efe3f0] p-2 px-4 rounded-xl text-[#722477] hover:bg-[#ead0ec] cursor-pointer transition-all"
              >
                <SendHorizontal size={17} />
                <span>Send</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MCP Card */}
      {isModalOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 box-border"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="relative bg-white rounded-lg shadow-lg w-[80vw] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <McpCard onClose={() => setIsModalOpen(false)} />
          </div>
        </div>
      )}


    </>
  );
}
