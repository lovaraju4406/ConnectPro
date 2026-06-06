"use client";
// PATH: src/app/messaging/page.js — REPLACE entire file
// Real-time messaging using Socket.IO — connects to existing backend socket server

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import { io } from "socket.io-client";
import { Search, Send, ArrowLeft, MessageSquare, Circle } from "lucide-react";

function getInitials(name) {
  if (!name) return "?";
  return name.split(" ").filter(Boolean).map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

function formatTime(d) {
  if (!d) return "";
  const dt = new Date(d);
  const now = new Date();
  if ((now - dt) < 86400000) return dt.toLocaleTimeString("en-US", { hour:"numeric", minute:"2-digit", hour12:true });
  return dt.toLocaleDateString("en-US", { weekday:"short" });
}

const toArray = d => Array.isArray(d) ? d : Array.isArray(d?.conversations) ? d.conversations : Array.isArray(d?.messages) ? d.messages : Array.isArray(d?.data) ? d.data : [];

export default function MessagingPage() {
  const { user } = useAuth();
  const router   = useRouter();
  const endRef   = useRef(null);
  const socketRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [selected,      setSelected]      = useState(null);
  const [messages,      setMessages]      = useState([]);
  const [newMsg,        setNewMsg]        = useState("");
  const [loading,       setLoading]       = useState(true);
  const [sending,       setSending]       = useState(false);
  const [search,        setSearch]        = useState("");
  const [typing,        setTyping]        = useState(false);
  const [otherTyping,   setOtherTyping]   = useState(false);
  const [onlineUsers,   setOnlineUsers]   = useState(new Set());
  const typingTimeoutRef = useRef(null);

  // ── Connect Socket.IO ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user?.uid) return;

    const BACKEND = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:5000";
    const socket = io(BACKEND, { transports: ["websocket", "polling"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join", user.uid);
    });

    // Real-time new message
    socket.on("new_message", (message) => {
      setMessages(prev => {
        // Avoid duplicates
        if (prev.find(m => m._id === message._id)) return prev;
        return [...prev, message];
      });
      // Update conversation last message
      setConversations(prev => prev.map(conv => {
        if (conv._id === message.conversationId) {
          return { ...conv, lastMessage: message };
        }
        return conv;
      }));
    });

    // Typing indicator
    socket.on("user_typing", ({ userId }) => {
      if (userId !== user.uid) setOtherTyping(true);
    });
    socket.on("user_stop_typing", ({ userId }) => {
      if (userId !== user.uid) setOtherTyping(false);
    });

    // Online status
    socket.on("user_online",  ({ userId }) => setOnlineUsers(prev => new Set([...prev, userId])));
    socket.on("user_offline", ({ userId }) => setOnlineUsers(prev => { const s = new Set(prev); s.delete(userId); return s; }));

    return () => { socket.disconnect(); };
  }, [user?.uid]);

  // ── Join conversation room when selected changes ───────────────────────────
  useEffect(() => {
    if (!selected?._id || !socketRef.current) return;
    socketRef.current.emit("join_conversation", selected._id);
    return () => {
      socketRef.current?.emit("leave_conversation", selected._id);
    };
  }, [selected?._id]);

  useEffect(() => { if (user) fetchConversations(); }, [user]);

  useEffect(() => {
    if (!selected) return;
    fetchMessages();
    markAsRead();
  }, [selected?._id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, otherTyping]);

  const fetchConversations = async () => {
    try {
      const res  = await fetch(`/api/messages/conversations/${user.uid}`);
      const data = await res.json();
      const arr  = toArray(data);
      setConversations(arr);
      if (arr.length > 0 && !selected) setSelected(arr[0]);
    } catch { setConversations([]); }
    finally { setLoading(false); }
  };

  const fetchMessages = async () => {
    if (!selected?._id) return;
    try {
      const res  = await fetch(`/api/messages/conversations/${selected._id}/messages?userId=${user.uid}`);
      const data = await res.json();
      setMessages(toArray(data));
    } catch { setMessages([]); }
  };

  const markAsRead = async () => {
    if (!selected?._id) return;
    try {
      await fetch(`/api/messages/conversations/${selected._id}/read`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid }),
      });
      setConversations(prev => prev.map(c =>
        c._id === selected._id ? { ...c, unreadCount: 0 } : c
      ));
    } catch {}
  };

  // ── Typing indicator ───────────────────────────────────────────────────────
  const handleTyping = (val) => {
    setNewMsg(val);
    if (!socketRef.current || !selected?._id) return;

    if (!typing) {
      setTyping(true);
      socketRef.current.emit("typing", { conversationId: selected._id, userId: user.uid });
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setTyping(false);
      socketRef.current?.emit("stop_typing", { conversationId: selected._id, userId: user.uid });
    }, 1500);
  };

  // ── Send message ──────────────────────────────────────────────────────────
  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !selected || sending) return;
    setSending(true);

    // Stop typing indicator
    socketRef.current?.emit("stop_typing", { conversationId: selected._id, userId: user.uid });
    setTyping(false);

    const msgContent = newMsg.trim();
    setNewMsg("");

    // Optimistic update
    const optimisticMsg = {
      _id:            `temp-${Date.now()}`,
      senderId:       user.uid,
      content:        msgContent,
      createdAt:      new Date().toISOString(),
      isOptimistic:   true,
    };
    setMessages(prev => [...prev, optimisticMsg]);

    try {
      const res = await fetch("/api/messages/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderId:    user.uid,
          receiverId:  selected.otherUser?.firebaseUid,
          content:     msgContent,
          messageType: "text",
        }),
      });
      if (res.ok) {
        const saved = await res.json();
        // Replace optimistic with real message
        setMessages(prev => prev.map(m => m._id === optimisticMsg._id ? saved : m));
        fetchConversations();
      }
    } catch (e) {
      // Remove optimistic on error
      setMessages(prev => prev.filter(m => m._id !== optimisticMsg._id));
      setNewMsg(msgContent);
    } finally {
      setSending(false);
    }
  };

  const filtered = conversations.filter(c =>
    (c.otherUser?.name || "").toLowerCase().includes(search.toLowerCase())
  );

  if (!user) { router.push("/auth/login"); return null; }

  return (
    <NavbarLayout>
      <div className="h-[calc(100vh-120px)] flex rounded-2xl overflow-hidden
                      border border-[var(--ds-border-subtle)]
                      bg-[var(--ds-surface-1)] shadow-sm">

        {/* ── Conversations sidebar ── */}
        <div className={`w-full md:w-80 flex-shrink-0 border-r border-[var(--ds-border-subtle)]
                         flex flex-col bg-[var(--ds-surface-1)]
                         ${selected ? "hidden md:flex" : "flex"}`}>
          <div className="p-4 border-b border-[var(--ds-border-subtle)]">
            <h2 className="font-semibold text-[var(--ds-text-primary)] mb-3">Messages</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search conversations…"
                className="ds-input pl-9 text-sm" />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="space-y-1 p-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl animate-pulse">
                    <div className="w-10 h-10 rounded-full ds-skeleton flex-shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 ds-skeleton rounded w-1/2" />
                      <div className="h-2.5 ds-skeleton rounded w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-center p-6">
                <MessageSquare className="w-10 h-10 text-[var(--ds-text-tertiary)]" />
                <p className="text-sm font-medium text-[var(--ds-text-primary)]">No conversations yet</p>
                <p className="text-xs text-[var(--ds-text-tertiary)]">Connect with developers to start chatting</p>
              </div>
            ) : filtered.map(conv => (
              <button key={conv._id} onClick={() => setSelected(conv)}
                className={`w-full flex items-center gap-3 p-3 mx-2 my-0.5 rounded-xl transition-colors text-left
                            ${selected?._id === conv._id
                              ? "bg-[var(--ds-brand-muted)]"
                              : "hover:bg-[var(--ds-surface-2)]"}`}
                style={{ width: "calc(100% - 16px)" }}>
                <div className="relative flex-shrink-0">
                  {conv.otherUser?.profilePicture ? (
                    <img src={conv.otherUser.profilePicture}
                      className="w-10 h-10 rounded-full object-cover" alt="" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[var(--ds-brand-muted)]
                                    flex items-center justify-center text-[var(--ds-brand)] text-sm font-semibold">
                      {getInitials(conv.otherUser?.name)}
                    </div>
                  )}
                  {/* Online indicator */}
                  {onlineUsers.has(conv.otherUser?.firebaseUid) && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full
                                     bg-[var(--ds-success)] border-2 border-[var(--ds-surface-1)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <p className={`text-sm font-medium truncate
                                   ${selected?._id === conv._id
                                     ? "text-[var(--ds-brand)]"
                                     : "text-[var(--ds-text-primary)]"}`}>
                      {conv.otherUser?.name}
                    </p>
                    <span className="text-[10px] text-[var(--ds-text-tertiary)] flex-shrink-0">
                      {formatTime(conv.lastMessage?.timestamp || conv.updatedAt)}
                    </span>
                  </div>
                  <p className={`text-xs truncate mt-0.5
                                 ${conv.unreadCount > 0
                                   ? "text-[var(--ds-text-primary)] font-medium"
                                   : "text-[var(--ds-text-tertiary)]"}`}>
                    {conv.lastMessage?.content || "No messages yet"}
                  </p>
                </div>
                {conv.unreadCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[var(--ds-brand)] text-white
                                   text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                    {conv.unreadCount > 9 ? "9+" : conv.unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Chat area ── */}
        <div className={`flex-1 flex flex-col bg-[var(--ds-surface-2)]
                         ${selected ? "flex" : "hidden md:flex"}`}>
          {selected ? (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 px-5 py-4
                              border-b border-[var(--ds-border-subtle)]
                              bg-[var(--ds-surface-1)]">
                <button onClick={() => setSelected(null)}
                  className="md:hidden p-1.5 rounded-lg hover:bg-[var(--ds-surface-3)] transition-colors">
                  <ArrowLeft className="w-5 h-5 text-[var(--ds-text-secondary)]" />
                </button>
                <div className="relative flex-shrink-0">
                  {selected.otherUser?.profilePicture ? (
                    <img src={selected.otherUser.profilePicture}
                      className="w-9 h-9 rounded-full object-cover" alt="" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[var(--ds-brand-muted)]
                                    flex items-center justify-center text-[var(--ds-brand)] text-sm font-semibold">
                      {getInitials(selected.otherUser?.name)}
                    </div>
                  )}
                  {onlineUsers.has(selected.otherUser?.firebaseUid) && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full
                                     bg-[var(--ds-success)] border-2 border-[var(--ds-surface-1)]" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-sm text-[var(--ds-text-primary)]">
                    {selected.otherUser?.name}
                  </p>
                  <p className="text-xs text-[var(--ds-text-tertiary)]">
                    {onlineUsers.has(selected.otherUser?.firebaseUid)
                      ? "🟢 Online"
                      : selected.otherUser?.headline || "Developer"}
                  </p>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-sm text-[var(--ds-text-tertiary)]">
                      No messages yet. Say hello! 👋
                    </p>
                  </div>
                ) : (
                  messages.map(msg => {
                    const isOwn = msg.senderId === user.uid;
                    return (
                      <div key={msg._id}
                        className={`flex ${isOwn ? "justify-end" : "justify-start"}
                                    ${msg.isOptimistic ? "opacity-70" : ""}`}>
                        <div className="flex flex-col max-w-[72%]">
                          <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed
                                          ${isOwn
                                            ? "bg-[var(--ds-brand)] text-white rounded-br-sm"
                                            : "bg-[var(--ds-surface-1)] text-[var(--ds-text-primary)] border border-[var(--ds-border-subtle)] rounded-bl-sm"}`}>
                            {msg.content}
                          </div>
                          <p className={`text-[10px] text-[var(--ds-text-tertiary)] mt-1
                                         ${isOwn ? "text-right" : "text-left"}`}>
                            {formatTime(msg.createdAt)}
                            {isOwn && msg.isRead && !msg.isOptimistic && " · Read"}
                            {msg.isOptimistic && " · Sending…"}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}

                {/* Typing indicator */}
                {otherTyping && (
                  <div className="flex justify-start">
                    <div className="bg-[var(--ds-surface-1)] border border-[var(--ds-border-subtle)]
                                    px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-1.5">
                      <span className="text-xs text-[var(--ds-text-tertiary)]">
                        {selected.otherUser?.name?.split(" ")[0]} is typing
                      </span>
                      <span className="flex gap-0.5">
                        {[0,1,2].map(i => (
                          <span key={i} className="w-1.5 h-1.5 rounded-full bg-[var(--ds-text-tertiary)]
                                                   animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />
                        ))}
                      </span>
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* Input */}
              <form onSubmit={sendMessage}
                className="p-4 border-t border-[var(--ds-border-subtle)] bg-[var(--ds-surface-1)]">
                <div className="flex items-end gap-3">
                  <textarea
                    value={newMsg}
                    onChange={e => handleTyping(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(e); }
                    }}
                    placeholder="Type a message… (Enter to send)"
                    rows={1}
                    className="ds-input flex-1 resize-none text-sm"
                    style={{ minHeight: 40, maxHeight: 120 }}
                  />
                  <button type="submit" disabled={!newMsg.trim() || sending}
                    className="ds-btn ds-btn-primary px-4 py-2.5 flex-shrink-0">
                    {sending
                      ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      : <Send className="w-4 h-4" />}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-[var(--ds-surface-3)]
                              flex items-center justify-center">
                <MessageSquare className="w-8 h-8 text-[var(--ds-text-tertiary)]" />
              </div>
              <p className="font-medium text-[var(--ds-text-primary)]">Select a conversation</p>
              <p className="text-sm text-[var(--ds-text-tertiary)] max-w-xs">
                Choose from your existing conversations or connect with a developer to start chatting.
              </p>
            </div>
          )}
        </div>
      </div>
    </NavbarLayout>
  );
}