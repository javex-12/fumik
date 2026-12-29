"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRealtime } from "@/lib/realtime";
import { MULTIPLAYER_GAMES } from "@fumik/shared/constants";
import type { OnlineUser } from "@fumik/shared/types";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Gamepad2,
  MessageCircle,
  MessageSquare,
  Search,
  Send,
  UserPlus,
  Users,
  X,
  Zap,
} from "lucide-react";

const QUICK_REACTIONS = ["GG!", "Nice move!", "Rematch?", "🔥", "😅"];

interface SocialDrawerProps {
  open: boolean;
  onClose: () => void;
  defaultTab?: "online" | "friends" | "messages" | "chat";
  roomCode?: string;
}

export default function SocialDrawer({ open, onClose, defaultTab = "online", roomCode }: SocialDrawerProps) {
  const router = useRouter();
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
    dmMessagesByPeer,
    conversations,
    unreadByPeer,
    typingByPeer,
    totalUnread,
    sendDm,
    loadDmHistory,
    loadConversations,
    markDmRead,
    sendTyping,
    serverHttpUrl,
  } = useRealtime();

  const [tab, setTab] = useState<"online" | "friends" | "messages" | "chat">(roomCode ? defaultTab : "online");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [activePeer, setActivePeer] = useState<OnlineUser | null>(null);
  const [dmDraft, setDmDraft] = useState("");
  const [challengeOpen, setChallengeOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const dmEndRef = useRef<HTMLDivElement>(null);
  const typingThrottleRef = useRef(0);

  useEffect(() => {
    if (open) {
      if (roomCode && defaultTab === "chat") setTab("chat");
      loadConversations();
    }
  }, [open, roomCode, defaultTab, loadConversations]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, tab]);

  useEffect(() => {
    if (activePeer) {
      dmEndRef.current?.scrollIntoView({ behavior: "smooth" });
      markDmRead(activePeer.userId);
    }
  }, [activePeer, dmMessagesByPeer, markDmRead]);

  const myIds = new Set([socialUserId, userId].filter(Boolean));
  const others = onlineUsers.filter((u) => !myIds.has(u.userId));
  const friendIds = new Set(friends.map((f) => f.userId));

  const openDm = (peer: OnlineUser) => {
    setActivePeer(peer);
    setTab("messages");
    setChallengeOpen(false);
    loadDmHistory(peer.userId);
    markDmRead(peer.userId);
  };

  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendRoom({ type: "chat:send", message: draft.trim() });
    setDraft("");
  };

  const submitDm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeer || !dmDraft.trim()) return;
    sendDm(activePeer.userId, dmDraft.trim(), "text");
    setDmDraft("");
  };

  const sendChallenge = async (gameId: string, gameName: string) => {
    if (!activePeer) return;
    let code: string = roomCode || "";
    if (!code) {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      code = Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
      try {
        const res = await fetch(`${serverHttpUrl}/api/rooms`, { method: "POST" });
        if (res.ok) {
          const data = await res.json();
          if (data?.code) code = String(data.code);
        }
      } catch {
        // fallback code
      }
    }
    sendDm(activePeer.userId, `Challenge to ${gameName}`, "invite", {
      roomCode: code,
      gameId,
      gameName,
    });
    setChallengeOpen(false);
    onClose();
    router.push(`/lobby/${code}?game=${gameId}`);
  };

  const handleSearch = (v: string) => {
    setQuery(v);
    if (v.trim().length >= 2) searchUsers(v.trim());
  };

  const activeThread = activePeer ? dmMessagesByPeer[activePeer.userId] || [] : [];
  const isPeerTyping = activePeer ? Boolean(typingByPeer[activePeer.userId]) : false;
  const mySocialId = socialUserId || userId;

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
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
              {activePeer && tab === "messages" ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    onClick={() => { setActivePeer(null); setChallengeOpen(false); }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <img
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${activePeer.avatar || "Atlas"}`}
                    alt=""
                    className="w-8 h-8 rounded-lg bg-[#07090e] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{activePeer.name}</div>
                    <div className="text-[10px] text-[#18d88b]">
                      {isPeerTyping ? "Typing..." : activePeer.isOnline ? "Online" : "Direct message"}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#ff5c28]" />
                  <span className="font-semibold text-sm text-white">Social & Chat</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#18d88b]/15 text-[#18d88b] text-[10px] font-bold">
                    {onlineCount} online
                  </span>
                </div>
              )}

              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs (hidden when inside active DM thread) */}
            {!(activePeer && tab === "messages") && (
              <div className="p-2.5 border-b border-white/5 flex gap-1">
                {(["online", "friends", "messages", ...(roomCode ? ["chat"] : [])] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t as any)}
                    className={`relative flex-1 py-2 rounded-xl text-[11px] font-semibold capitalize transition flex items-center justify-center gap-1 ${
                      tab === t
                        ? "bg-[#ff5c28] text-[#0b0d12] font-bold"
                        : "bg-white/5 text-slate-400 hover:text-white"
                    }`}
                  >
                    {t === "chat" && <MessageSquare className="w-3 h-3" />}
                    {t === "messages" ? "DMs" : t}
                    {t === "friends" && friendRequests.length > 0 && (
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                    )}
                    {t === "messages" && totalUnread > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-white text-[#0b0d12] text-[9px] font-bold">
                        {totalUnread}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Search bar for Online / Friends */}
            {(tab === "online" || tab === "friends") && (
              <div className="p-3 border-b border-white/5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={query}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="Search players by name..."
                    className="w-full bg-[#07090e] border border-white/10 focus:border-[#ff5c28] rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none transition"
                  />
                </div>
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
              {tab === "messages" && activePeer ? (
                <>
                  {activeThread.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 text-xs py-12 gap-2">
                      <MessageCircle className="w-8 h-8 opacity-30" />
                      <p>Start a conversation or send a game challenge!</p>
                    </div>
                  )}
                  {activeThread.map((m) => {
                    const isMine = m.senderId === mySocialId || m.senderId === userId;
                    if (m.type === "invite" && m.inviteMeta?.roomCode) {
                      return (
                        <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                          <div className="max-w-[85%] rounded-2xl border border-[#ff5c28]/40 bg-[#ff5c28]/15 p-3 space-y-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-white">
                              <Gamepad2 className="w-4 h-4 text-[#ff5c28]" />
                              <span>{m.inviteMeta.gameName || "Game Challenge"}</span>
                            </div>
                            <div className="text-[11px] text-slate-300">
                              Room <span className="font-mono font-bold text-white">{m.inviteMeta.roomCode}</span>
                            </div>
                            <button
                              onClick={() => {
                                onClose();
                                const qs = m.inviteMeta?.gameId ? `?game=${m.inviteMeta.gameId}` : "";
                                router.push(`/lobby/${m.inviteMeta?.roomCode}${qs}`);
                              }}
                              className="w-full py-1.5 rounded-lg fumik-btn-primary text-[11px]"
                            >
                              {isMine ? "Open Room" : "Accept & Join"}
                            </button>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                            isMine ? "bg-[#ff5c28] text-[#0b0d12] font-semibold" : "bg-white/10 text-slate-100"
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={dmEndRef} />
                </>
              ) : tab === "messages" ? (
                conversations.length > 0 ? (
                  conversations.map((c) => {
                    const unread = unreadByPeer[c.peerId] || 0;
                    const isOnline = onlineUsers.some((u) => u.userId === c.peerId);
                    return (
                      <button
                        key={c.conversationId}
                        onClick={() =>
                          openDm({ userId: c.peerId, name: c.peerName, avatar: c.peerAvatar, isOnline })
                        }
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 text-left transition"
                      >
                        <div className="relative shrink-0">
                          <img
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${c.peerAvatar || "Atlas"}`}
                            alt=""
                            className="w-9 h-9 rounded-lg bg-[#07090e]"
                          />
                          {isOnline && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#18d88b] border-2 border-[#0f131d]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-white truncate">{c.peerName}</div>
                          <div className="text-[11px] text-slate-400 truncate">{c.lastMessage}</div>
                        </div>
                        {unread > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#ff5c28] text-[#0b0d12] text-[10px] font-bold">
                            {unread}
                          </span>
                        )}
                      </button>
                    );
                  })
                ) : (
                  <p className="text-center text-xs text-slate-500 py-10">
                    No direct messages yet. Tap the chat icon next to any player to start messaging!
                  </p>
                )
              ) : tab === "chat" ? (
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
                            isMine ? "bg-[#ff5c28] text-[#0b0d12] font-semibold" : "bg-white/10 text-slate-100"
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
                          className="w-8 h-8 rounded-lg bg-[#07090e] shrink-0"
                        />
                        <div className="truncate">
                          <div className="text-xs font-semibold text-white truncate">{u.name}</div>
                          <div className={`text-[10px] ${u.isOnline ? "text-[#18d88b]" : "text-slate-500"}`}>
                            {u.isOnline ? "Online" : "Offline"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {!myIds.has(u.userId) && (
                          <button
                            onClick={() => openDm(u)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300"
                            title="Message"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {!friendIds.has(u.userId) && !myIds.has(u.userId) && (
                          <button
                            onClick={() => sendFriendRequest(u.userId)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-[#ff5c28] hover:text-[#0b0d12] text-slate-300 transition"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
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
                            className="w-8 h-8 rounded-lg bg-[#07090e]"
                          />
                          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#18d88b] border-2 border-[#0f131d]" />
                        </div>
                        <div className="text-xs font-semibold text-white truncate">{u.name}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openDm({ ...u, isOnline: true })}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300"
                          title="Message"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                        {!friendIds.has(u.userId) && (
                          <button
                            onClick={() => sendFriendRequest(u.userId)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300"
                            title="Add Friend"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {roomCode && (
                          <button
                            onClick={() => sendInvite(u.userId, roomCode, room?.currentGame || undefined)}
                            className="px-2 py-1.5 rounded-lg fumik-btn-primary text-[10px] flex items-center gap-1"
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
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#ff5c28] px-1">
                        Pending Requests
                      </div>
                      {friendRequests.map((r) => (
                        <div
                          key={r.userId}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-[#ff5c28]/10 border border-[#ff5c28]/25"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${r.avatar || "Atlas"}`}
                              alt=""
                              className="w-8 h-8 rounded-lg bg-[#07090e]"
                            />
                            <span className="text-xs font-semibold text-white truncate">{r.name}</span>
                          </div>
                          <button
                            onClick={() => acceptFriendRequest(r.userId)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#18d88b] text-[#07110d] text-[11px] font-bold flex items-center gap-1"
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
                            className="w-8 h-8 rounded-lg bg-[#07090e]"
                          />
                          <div className="truncate">
                            <div className="text-xs font-semibold text-white truncate">{f.name}</div>
                            <div className={`text-[10px] ${f.isOnline ? "text-[#18d88b]" : "text-slate-500"}`}>
                              {f.isOnline ? "Online" : "Offline"}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openDm(f)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300"
                            title="Message"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                          {f.isOnline && roomCode && (
                            <button
                              onClick={() => sendInvite(f.userId, roomCode, room?.currentGame || undefined)}
                              className="px-2.5 py-1.5 rounded-lg fumik-btn-primary text-[10px]"
                            >
                              Invite
                            </button>
                          )}
                        </div>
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

            {/* DM Challenge Picker Popover */}
            {tab === "messages" && activePeer && challengeOpen && (
              <div className="p-3 border-t border-white/10 bg-[#0a0d14] grid grid-cols-2 gap-1.5">
                {MULTIPLAYER_GAMES.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => sendChallenge(g.id, g.name)}
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-[#ff5c28] hover:text-[#0b0d12] text-xs font-bold text-left transition truncate"
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            )}

            {/* DM Input */}
            {tab === "messages" && activePeer && (
              <form onSubmit={submitDm} className="p-3 border-t border-white/10 flex gap-2 items-center">
                <button
                  type="button"
                  onClick={() => setChallengeOpen((o) => !o)}
                  className={`p-2.5 rounded-xl border transition shrink-0 ${
                    challengeOpen ? "bg-[#ff5c28] border-[#ff5c28] text-[#0b0d12]" : "fumik-btn-ghost"
                  }`}
                  title="Send game challenge"
                >
                  <Gamepad2 className="w-4 h-4" />
                </button>
                <input
                  value={dmDraft}
                  onChange={(e) => {
                    setDmDraft(e.target.value);
                    const now = Date.now();
                    if (now - typingThrottleRef.current > 1500) {
                      typingThrottleRef.current = now;
                      sendTyping(activePeer.userId);
                    }
                  }}
                  placeholder={`Message ${activePeer.name}...`}
                  className="flex-1 bg-[#07090e] border border-white/10 focus:border-[#ff5c28] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none transition"
                />
                <button type="submit" className="p-2.5 rounded-xl fumik-btn-primary shrink-0" aria-label="Send">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* Room Chat Quick Reactions + Input */}
            {tab === "chat" && (
              <div className="border-t border-white/10">
                <div className="px-3 pt-2.5 flex items-center gap-1.5 overflow-x-auto scrollbar-thin">
                  {QUICK_REACTIONS.map((r) => (
                    <button
                      key={r}
                      onClick={() => sendRoom({ type: "chat:send", message: r })}
                      className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/15 text-[11px] font-semibold text-slate-200 whitespace-nowrap transition"
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <form onSubmit={submitChat} className="p-3 flex gap-2">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 bg-[#07090e] border border-white/10 focus:border-[#ff5c28] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none transition"
                  />
                  <button type="submit" className="p-2.5 rounded-xl fumik-btn-primary" aria-label="Send">
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
