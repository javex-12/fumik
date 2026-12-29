"use client";

import { useState, useRef, useEffect } from "react";
import { useRealtime } from "@/lib/realtime";
import { AnimatePresence, motion } from "framer-motion";
import { Check, MessageSquare, Search, Send, UserPlus, Users, X, Zap } from "lucide-react";

interface SocialDrawerProps {
  open: boolean;
  onClose: () => void;
  defaultTab?: "online" | "friends" | "chat";
  roomCode?: string;
}

export default function SocialDrawer({ open, onClose, defaultTab = "online", roomCode }: SocialDrawerProps) {
  const {
    socialUserId,
    userId,
    onlineUsers,
    onlineCount,
    friends,
    friendRequests,
    searchResults,
    searchUsers,
    sendFriendRequest,
    acceptFriendRequest,
    sendInvite,
    chatMessages,
    sendRoom,
    room,
  } = useRealtime();

  const [tab, setTab] = useState<"online" | "friends" | "chat">(roomCode ? defaultTab : "online");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && roomCode && defaultTab === "chat") setTab("chat");
  }, [open, roomCode, defaultTab]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, tab]);

  const myIds = new Set([socialUserId, userId].filter(Boolean));
  const others = onlineUsers.filter((u) => !myIds.has(u.userId));
  const friendIds = new Set(friends.map((f) => f.userId));

  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendRoom({ type: "chat:send", message: draft.trim() });
    setDraft("");
  };

  const handleSearch = (v: string) => {
    setQuery(v);
    if (v.trim().length >= 2) searchUsers(v.trim());
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[140]"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-[#0f131d] border-l border-white/10 z-[150] flex flex-col shadow-2xl"
          >
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold text-sm text-white">Social Hub</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                  {onlineCount} online
                </span>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-white/5 flex gap-1.5">
              {(["online", "friends", ...(roomCode ? ["chat"] : [])] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t as any)}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold capitalize transition flex items-center justify-center gap-1.5 ${
                    tab === t
                      ? "bg-white text-slate-950"
                      : "bg-white/5 text-slate-400 hover:text-white"
                  }`}
                >
                  {t === "chat" && <MessageSquare className="w-3.5 h-3.5" />}
                  {t}
                  {t === "friends" && friendRequests.length > 0 && (
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </button>
              ))}
            </div>

            {tab !== "chat" && (
              <div className="p-3 border-b border-white/5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={query}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="Search players by name..."
                    className="w-full bg-[#090b10] border border-white/10 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none transition"
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
              {tab === "chat" ? (
                <>
                  {chatMessages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 text-xs py-12">
                      <MessageSquare className="w-8 h-8 mb-2 opacity-30" />
                      No messages yet. Say hi!
                    </div>
                  )}
                  {chatMessages.map((m) => {
                    const isMine = m.playerId === userId;
                    return (
                      <div key={m.id} className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                        <span className="text-[10px] text-slate-500 px-1 mb-0.5">{m.playerName}</span>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                            isMine
                              ? "bg-emerald-500 text-slate-950 font-medium"
                              : "bg-white/10 text-slate-100"
                          }`}
                        >
                          {m.message}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </>
              ) : query.trim().length >= 2 ? (
                searchResults.length > 0 ? (
                  searchResults.map((u) => (
                    <div
                      key={u.userId}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${u.avatar || "Atlas"}`}
                          alt=""
                          className="w-8 h-8 rounded-lg bg-slate-900 shrink-0"
                        />
                        <div className="truncate">
                          <div className="text-xs font-semibold text-white truncate">{u.name}</div>
                          <div className={`text-[10px] ${u.isOnline ? "text-emerald-400" : "text-slate-500"}`}>
                            {u.isOnline ? "Online" : "Offline"}
                          </div>
                        </div>
                      </div>
                      {!friendIds.has(u.userId) && !myIds.has(u.userId) && (
                        <button
                          onClick={() => sendFriendRequest(u.userId)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-emerald-500 hover:text-slate-950 text-slate-300 transition"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-center text-xs text-slate-500 py-8">No players matched.</p>
                )
              ) : tab === "online" ? (
                others.length > 0 ? (
                  others.map((u) => (
                    <div
                      key={u.userId}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${u.avatar || "Atlas"}`}
                            alt=""
                            className="w-8 h-8 rounded-lg bg-slate-900"
                          />
                          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0f131d]" />
                        </div>
                        <div className="text-xs font-semibold text-white truncate">{u.name}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {!friendIds.has(u.userId) && (
                          <button
                            onClick={() => sendFriendRequest(u.userId)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 transition"
                            title="Add Friend"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {roomCode && (
                          <button
                            onClick={() => sendInvite(u.userId, roomCode, room?.currentGame || undefined)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 transition"
                          >
                            <Zap className="w-3 h-3" /> Invite
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-xs text-slate-500 py-10">
                    No other players online right now. Share a room link to invite friends!
                  </p>
                )
              ) : (
                <>
                  {friendRequests.length > 0 && (
                    <div className="space-y-1.5 pb-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 px-1">
                        Pending Requests
                      </div>
                      {friendRequests.map((r) => (
                        <div
                          key={r.userId}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${r.avatar || "Atlas"}`}
                              alt=""
                              className="w-8 h-8 rounded-lg bg-slate-900"
                            />
                            <span className="text-xs font-semibold text-white truncate">{r.name}</span>
                          </div>
                          <button
                            onClick={() => acceptFriendRequest(r.userId)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-bold flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Accept
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {friends.length > 0 ? (
                    friends.map((f) => (
                      <div
                        key={f.userId}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${f.avatar || "Atlas"}`}
                            alt=""
                            className="w-8 h-8 rounded-lg bg-slate-900"
                          />
                          <div className="truncate">
                            <div className="text-xs font-semibold text-white truncate">{f.name}</div>
                            <div className={`text-[10px] ${f.isOnline ? "text-emerald-400" : "text-slate-500"}`}>
                              {f.isOnline ? "Online" : "Offline"}
                            </div>
                          </div>
                        </div>
                        {f.isOnline && roomCode && (
                          <button
                            onClick={() => sendInvite(f.userId, roomCode, room?.currentGame || undefined)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-bold"
                          >
                            Invite
                          </button>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-xs text-slate-500 py-10">
                      No friends added yet. Search by username above!
                    </p>
                  )}
                </>
              )}
            </div>

            {tab === "chat" && (
              <form onSubmit={submitChat} className="p-3 border-t border-white/10 flex gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-[#090b10] border border-white/10 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none transition"
                />
                <button
                  type="submit"
                  className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition"
                  aria-label="Send"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
