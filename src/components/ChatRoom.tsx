import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Search, 
  Check, 
  CheckCheck, 
  Circle, 
  MessageSquare, 
  Shield, 
  User as UserIcon,
  Smile,
  AlertCircle
} from 'lucide-react';
import { User, Message } from '../types';

interface ChatRoomProps {
  user: any;
}

interface Conversation {
  lastMessage: Message;
  unreadCount: number;
  partner: {
    id: string;
    name: string;
    avatar: string;
    role: string;
  };
}

export default function ChatRoom({ user }: ChatRoomProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activePartnerId, setActivePartnerId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [partnerIsTyping, setPartnerIsTyping] = useState(false);
  const [connected, setConnected] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load conversations initially
  const loadConversations = async () => {
    try {
      const res = await fetch('/api/chat/conversations', {
        headers: { 'Authorization': `Bearer ${user.id}` }
      });
      const data = await res.json();
      setConversations(data);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    }
  };

  // Connect to real-time WebSockets
  useEffect(() => {
    loadConversations();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws`;

    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      setConnected(true);
      // Register current user session
      socket.send(JSON.stringify({
        type: 'register',
        userId: user.id,
      }));
    };

    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);

        if (payload.type === 'online_list') {
          setOnlineUsers(payload.onlineUsers);
        }

        else if (payload.type === 'user_status') {
          const { userId, status } = payload;
          setOnlineUsers(prev => {
            if (status === 'online' && !prev.includes(userId)) {
              return [...prev, userId];
            } else if (status === 'offline') {
              return prev.filter(id => id !== userId);
            }
            return prev;
          });
        }

        else if (payload.type === 'message') {
          const { message } = payload;
          // If message is from the active chat partner, append it and mark as read
          if (message.senderId === activePartnerId) {
            setMessages(prev => [...prev, message]);
            // Send read confirmation back to backend
            fetch(`/api/chat/read/${activePartnerId}`, {
              method: 'PUT',
              headers: { 'Authorization': `Bearer ${user.id}` }
            });
          }
          // Reload conversations sidebar list to show updated message preview and unread count
          loadConversations();
        }

        else if (payload.type === 'message_sent') {
          const { message } = payload;
          if (message.receiverId === activePartnerId) {
            setMessages(prev => [...prev, message]);
          }
          loadConversations();
        }

        else if (payload.type === 'typing') {
          const { senderId, isTyping } = payload;
          if (senderId === activePartnerId) {
            setPartnerIsTyping(isTyping);
          }
        }
      } catch (err) {
        console.error('Failed to process incoming WS message:', err);
      }
    };

    socket.onclose = () => {
      setConnected(false);
    };

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [user.id, activePartnerId]);

  // Handle switching chat partner
  useEffect(() => {
    if (activePartnerId) {
      // Fetch message history
      const loadHistory = async () => {
        try {
          const res = await fetch(`/api/chat/history/${activePartnerId}`, {
            headers: { 'Authorization': `Bearer ${user.id}` }
          });
          const history = await res.json();
          setMessages(history);

          // Mark messages as read
          await fetch(`/api/chat/read/${activePartnerId}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${user.id}` }
          });

          setPartnerIsTyping(false);
          loadConversations();
        } catch (err) {
          console.error(err);
        }
      };
      loadHistory();
    } else {
      setMessages([]);
    }
  }, [activePartnerId, user.id]);

  // Scroll messages area to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerIsTyping]);

  // Broadcast typing indicator
  const handleMessageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessageText(e.target.value);

    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN && activePartnerId) {
      // Send typing status
      socketRef.current.send(JSON.stringify({
        type: 'typing',
        senderId: user.id,
        receiverId: activePartnerId,
        isTyping: true,
      }));

      // Debounce to turn off typing indicator
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN && activePartnerId) {
          socketRef.current.send(JSON.stringify({
            type: 'typing',
            senderId: user.id,
            receiverId: activePartnerId,
            isTyping: false,
          }));
        }
      }, 2000);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !activePartnerId) return;

    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      // Stop typing status instantly
      socketRef.current.send(JSON.stringify({
        type: 'typing',
        senderId: user.id,
        receiverId: activePartnerId,
        isTyping: false,
      }));

      // Send message
      socketRef.current.send(JSON.stringify({
        type: 'message',
        senderId: user.id,
        receiverId: activePartnerId,
        message: newMessageText.trim(),
      }));

      setNewMessageText('');
    } else {
      alert('Cannot send message. Reconnecting to chat servers...');
    }
  };

  // Search filter
  const filteredConversations = conversations.filter(c => 
    c.partner.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activePartner = conversations.find(c => c.partner.id === activePartnerId)?.partner;
  const activePartnerOnline = activePartnerId ? onlineUsers.includes(activePartnerId) : false;

  return (
    <div className="glass-card rounded-2xl h-[78vh] overflow-hidden flex shadow-sm animate-fade-in" id="chat_room">
      
      {/* LEFT COLUMN: CONVERSATION LIST */}
      <div className="w-80 border-r border-black/5 dark:border-white/5 flex flex-col h-full shrink-0">
        <div className="p-4 border-b border-black/5 dark:border-white/5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-slate-800 dark:text-white text-sm">Direct Messages</span>
            <div className="flex items-center gap-1">
              <Circle className={`w-2 h-2 ${connected ? 'fill-emerald-500 text-emerald-500' : 'fill-rose-500 text-rose-500'}`} />
              <span className="text-[10px] text-slate-400 font-bold">{connected ? 'Live Sync' : 'Offline'}</span>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search people..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs glass-input pl-9 pr-4 py-2.5 rounded-xl text-slate-800 dark:text-white outline-none focus:border-blue-500/50"
            />
          </div>
        </div>

        {/* Conversations List area */}
        <div className="flex-1 overflow-y-auto divide-y divide-black/[0.04] dark:divide-white/[0.04]">
          {filteredConversations.length === 0 ? (
            <div className="p-6 text-center text-slate-400 dark:text-slate-500 text-xs">
              No conversations found.
            </div>
          ) : (
            filteredConversations.map(conv => {
              const partner = conv.partner;
              const isSelected = activePartnerId === partner.id;
              const isOnline = onlineUsers.includes(partner.id);

              return (
                <div
                  key={partner.id}
                  onClick={() => setActivePartnerId(partner.id)}
                  className={`p-3.5 flex items-start gap-3 cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-indigo-600/10 dark:bg-indigo-500/10 border-l-2 border-indigo-500' 
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  {/* Avatar wrapper with Online presence indicator badge */}
                  <div className="relative shrink-0">
                    <img 
                      src={partner.avatar} 
                      alt={partner.name} 
                      className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" 
                      referrerPolicy="no-referrer"
                    />
                    <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 border-2 border-white dark:border-slate-900 rounded-full ${
                      isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                    }`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate pr-2">{partner.name}</span>
                      <span className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-1.5 py-0.2 rounded uppercase font-extrabold tracking-wider">
                        {partner.role}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-1 truncate ${
                      conv.unreadCount > 0 
                        ? 'font-bold text-slate-800 dark:text-white' 
                        : 'text-slate-500 dark:text-slate-400'
                    }`}>
                      {conv.lastMessage.message}
                    </p>
                  </div>

                  {conv.unreadCount > 0 && (
                    <span className="w-5 h-5 bg-blue-500 text-white rounded-full text-[10px] font-black flex items-center justify-center shrink-0">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: ACTIVE CHAT SCREEN */}
      <div className="flex-1 flex flex-col h-full bg-slate-50/20 dark:bg-slate-950/10">
        {activePartner ? (
          <>
            {/* Active chat header banner */}
            <div className="h-16 border-b border-black/5 dark:border-white/5 bg-black/5 dark:bg-black/20 px-6 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img 
                    src={activePartner.avatar} 
                    alt={activePartner.name} 
                    className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50" 
                    referrerPolicy="no-referrer"
                  />
                  <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 border-2 border-white dark:border-slate-900 rounded-full ${
                    activePartnerOnline ? 'bg-emerald-500' : 'bg-slate-300'
                  }`} />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-800 dark:text-white text-sm">{activePartner.name}</h4>
                  <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">
                    {activePartnerOnline ? 'Active online now' : 'Currently offline'}
                  </span>
                </div>
              </div>
            </div>

            {/* Message streams area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                  <MessageSquare className="w-10 h-10 text-slate-300 dark:text-slate-700 mb-2" />
                  <p className="text-xs font-semibold">Start of conversation channel</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Type your message below and hit send.</p>
                </div>
              ) : (
                messages.map(msg => {
                  const isSelf = msg.senderId === user.id;

                  return (
                    <div 
                      key={msg.id} 
                      className={`flex flex-col max-w-[70%] ${isSelf ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                    >
                      <div className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                        isSelf 
                          ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-br-none' 
                          : 'glass-card text-slate-800 dark:text-slate-200 rounded-bl-none border-none'
                      }`}>
                        {msg.message}
                      </div>
                      
                      {/* Message meta */}
                      <div className="flex items-center gap-1.5 mt-1 text-[9px] text-slate-400 font-semibold px-1">
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {isSelf && (
                          <span>
                            {msg.isRead ? (
                              <CheckCheck className="w-3.5 h-3.5 text-blue-500 inline" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-slate-400 inline" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {/* Typing indicator */}
              {partnerIsTyping && (
                <div className="flex items-center gap-2 max-w-[70%] mr-auto text-xs text-slate-400 glass-card px-3.5 py-2.5 rounded-2xl rounded-bl-none animate-pulse">
                  <span className="font-semibold text-[11px]">{activePartner.name} is typing</span>
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100"></span>
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200"></span>
                  </span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Message input bar */}
            <form onSubmit={handleSendMessage} className="p-4 bg-black/10 dark:bg-black/30 border-t border-black/5 dark:border-white/5 flex items-center gap-3 shrink-0">
              <input
                type="text"
                placeholder={`Type message to ${activePartner.name}...`}
                value={newMessageText}
                onChange={handleMessageInputChange}
                className="flex-1 glass-input text-xs px-4 py-3 rounded-xl text-slate-800 dark:text-white outline-none focus:border-indigo-500/50"
              />
              <button
                type="submit"
                disabled={!newMessageText.trim()}
                className="p-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 disabled:opacity-40 text-white rounded-xl transition-all shadow-md shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400">
            <MessageSquare className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
            <h4 className="font-extrabold text-slate-800 dark:text-white text-sm">No Channel Selected</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">Select a person from the sidebar directory to start real-time chat sync.</p>
          </div>
        )}
      </div>

    </div>
  );
}
