import React, { useContext, useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Send, Image, User, Circle } from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import { SocketContext } from '../../context/SocketContext';
import axios from 'axios';

export default function ChatInterface() {
  const { user, addAlert } = useContext(AppContext);
  const { socket, onlineUsers } = useContext(SocketContext);

  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  
  // Typing indicators
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const typingTimeoutRef = useRef(null);

  const messagesEndRef = useRef(null);

  const fetchChats = async () => {
    try {
      const res = await axios.get('/api/chat');
      setChats(res.data.chats);
      if (res.data.chats.length > 0 && !activeChat) {
        // Auto select first chat
        handleSelectChat(res.data.chats[0]);
      }
    } catch (err) {
      console.error(err);
      addAlert('Failed to load chat data', 'error');
    }
  };

  const handleSelectChat = async (chat) => {
    setActiveChat(chat);
    setMessages([]);
    try {
      const res = await axios.get(`/api/chat/${chat._id}`);
      setMessages(res.data.messages);
      
      if (socket) {
        socket.emit('joinChat', chat._id);
      }
    } catch (err) {
      addAlert('Failed to load message log', 'error');
    }
  };

  useEffect(() => {
    fetchChats();
  }, []);

  useEffect(() => {
    if (socket) {
      // Listen for incoming messages
      socket.on('messageReceived', (message) => {
        if (activeChat && message.chat === activeChat._id) {
          setMessages((prev) => [...prev, message]);
        }
        // Refresh lastMessage in lists
        fetchChats();
      });

      // Listen for typing events
      socket.on('typingStarted', ({ conversationId, userId }) => {
        if (activeChat && conversationId === activeChat._id && userId !== user.id) {
          setOtherUserTyping(true);
        }
      });

      socket.on('typingStopped', ({ conversationId, userId }) => {
        if (activeChat && conversationId === activeChat._id && userId !== user.id) {
          setOtherUserTyping(false);
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('messageReceived');
        socket.off('typingStarted');
        socket.off('typingStopped');
      }
    };
  }, [socket, activeChat]);

  // Scroll to bottom helper
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, otherUserTyping]);

  const handleTyping = () => {
    if (!socket || !activeChat) return;

    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typingStarted', { conversationId: activeChat._id });
    }

    // Reset timeout
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket.emit('typingStopped', { conversationId: activeChat._id });
    }, 2000);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim() || !activeChat) return;

    // Guard: socket must be connected
    if (!socket) {
      addAlert('Connection lost. Please refresh to reconnect.', 'warning');
      return;
    }

    // Send via socket
    socket.emit('sendMessage', {
      conversationId: activeChat._id,
      text: text.trim(),
      idempotencyKey: `${user.id}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
    });

    setText('');
    setIsTyping(false);
    socket.emit('typingStopped', { conversationId: activeChat._id });
  };

  const getRecipient = (chat) => {
    return chat.participants.find(p => p._id !== user.id) || { name: 'Chat Member' };
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden dark:border-slate-800 dark:bg-slate-950">
      
      {/* Sidebar Threads list */}
      <div className="w-80 border-r border-slate-200 dark:border-slate-800 flex flex-col">
        <h3 className="p-4 font-bold text-slate-800 border-b border-slate-100 dark:text-slate-200 dark:border-slate-800">Direct Messages</h3>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {chats.length === 0 ? (
            <p className="text-xs text-slate-400 p-4 text-center">No active chats yet</p>
          ) : (
            chats.map(chat => {
              const recipient = getRecipient(chat);
              const isSelected = activeChat?._id === chat._id;
              const isOnline = onlineUsers[recipient._id] === 'online' || recipient.onlineStatus === 'online';

              return (
                <div
                  key={chat._id}
                  onClick={() => handleSelectChat(chat)}
                  className={`flex items-center gap-3 cursor-pointer rounded-xl p-3 transition ${
                    isSelected
                      ? 'bg-orange-500 text-white'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="relative">
                    <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-sm">
                      {recipient.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    {isOnline && (
                      <Circle className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 fill-green-500 stroke-white dark:stroke-slate-950" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold truncate">{recipient.name}</h4>
                    <p className={`text-xs truncate ${isSelected ? 'text-orange-100' : 'text-slate-500'}`}>
                      {chat.lastMessage ? chat.lastMessage.text : 'Start talking...'}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Main chat log window */}
      <div className="flex-1 flex flex-col bg-slate-50/50 dark:bg-slate-900/30">
        {activeChat ? (
          <>
            {/* Header info */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center font-bold dark:bg-slate-800">
                  {getRecipient(activeChat).name?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">{getRecipient(activeChat).name}</h4>
                  <span className="text-[10px] text-slate-500 capitalize">{getRecipient(activeChat).role}</span>
                </div>
              </div>
            </div>

            {/* Scrollable logs */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map(m => {
                const isMe = m.sender._id === user.id;
                return (
                  <div key={m._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                      isMe
                        ? 'bg-orange-600 text-white rounded-br-none'
                        : 'bg-white border border-slate-100 text-slate-800 rounded-bl-none dark:bg-slate-950 dark:border-slate-800 dark:text-slate-100'
                    }`}>
                      <p>{m.text}</p>
                    </div>
                  </div>
                );
              })}

              {/* Typing indicator */}
              {otherUserTyping && (
                <div className="flex justify-start">
                  <div className="rounded-full bg-slate-100 px-4 py-2 text-xs text-slate-500 dark:bg-slate-800">
                    Typing...
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Form messaging input bar */}
            <form onSubmit={handleSend} className="p-4 bg-white border-t border-slate-200 dark:border-slate-800 dark:bg-slate-950 flex gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  handleTyping();
                }}
                placeholder="Write a message..."
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white dark:border-slate-800 dark:bg-slate-900"
              />
              <button
                type="submit"
                className="rounded-xl bg-orange-600 p-2.5 text-white hover:bg-orange-700 shadow-md shadow-orange-500/10"
              >
                <Send className="h-5 w-5" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
            <span className="text-4xl">💬</span>
            <h4 className="font-semibold mt-2">Select a thread to start messaging</h4>
          </div>
        )}
      </div>

    </div>
  );
}
