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

function timeAgo(iso?: string) {
  if (!iso) return "";
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

function fmtTime(iso?: string) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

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
    pendingInvites,
    dismissInvite,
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
      } catch {}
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
            className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[140]"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-[#0b0f18] border-l border-white/[0.08] z-[150] flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="h-16 px-4 border-b border-white/[0.07] bg-[#0f1420]/90 backdrop-blur flex items-center justify-between gap-2 shrink-0">
              {activePeer && tab === "messages" ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    onClick={() => { setActivePeer(null); setChallengeOpen(false); }}
                    className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="relative shrink-0">
                    <img
                      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${activePeer.avatar || "Atlas"}`}
                      alt=""
                      className="w-9 h-9 rounded-xl bg-[#07090e] border border-white/10"
                    />
                    {activePeer.isOnline && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#18d88b] border-2 border-[#0f1420]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate leading-tight">{activePeer.name}</div>
                    <div className={`text-[10px] font-medium ${isPeerTyping ? "text-[#ff5c28]" : activePeer.isOnline ? "text-[#18d88b]" : "text-slate-500"}`}>
                      {isPeerTyping ? "typing..." : activePeer.isOnline ? "Active now" : "Offline"}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#ff5c28]/15 border border-[#ff5c28]/30 flex items-center justify-center">
                    <Users className="w-4 h-4 text-[#ff5c28]" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm text-white leading-none">Social</div>
                    <div className="text-[10px] text-[#18d88b] font-semibold mt-0.5">
                      {others.length} other{others.length === 1 ? "" : "s"} online
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Segmented Tab Bar */}
            {!(activePeer && tab === "messages") && (
              <div className="p-2.5 border-b border-white/[0.06] bg-[#0d111a]">
                <div className="grid grid-flow-col auto-cols-fr gap-1 bg-[#07090e] p-1 rounded-2xl border border-white/[0.05]">
                  {(["online", "friends", "messages", ...(roomCode ? ["chat"] : [])] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTab(t as any)}
                      className={`relative py-2 rounded-xl text-[11px] font-bold capitalize transition flex items-center justify-center gap-1 ${
                        tab === t ? "bg-[#ff5c28] text-[#0b0d12] shadow" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {t === "messages" ? "Chats" : t === "chat" ? "Room" : t}
                      {t === "friends" && (friendRequests.length > 0 || pendingInvites.length > 0) && (
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                      )}
                      {t === "messages" && totalUnread > 0 && (
                        <span className="px-1.5 rounded-full bg-white text-[#0b0d12] text-[9px] font-bold">
                          {totalUnread}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search */}
            {(tab === "online" || tab === "friends") && (
              <div className="p-3 border-b border-white/[0.05]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={query}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="Find a player by name..."
                    className="w-full h-10 bg-[#07090e] border border-white/[0.08] focus:border-[#ff5c28] rounded-xl pl-9 pr-3 text-xs text-white outline-none transition"
                  />
                </div>
              </div>
            )}

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
              {tab === "messages" && activePeer ? (
                <>
                  {activeThread.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 text-xs py-12 gap-2.5">
                      <div className="w-12 h-12 rounded-2xl bg-white/[0.04] flex items-center justify-center">
                        <MessageCircle className="w-6 h-6 opacity-40" />
                      </div>
                      <p>Say hi or tap the controller icon to challenge {activePeer.name}!</p>
                    </div>
                  )}
                  {activeThread.map((m) => {
                    const isMine = m.senderId === mySocialId || m.senderId === userId;
                    if (m.type === "invite" && m.inviteMeta?.roomCode) {
                      return (
                        <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                          <div className="w-[84%] rounded-2xl border border-[#ff5c28]/40 bg-gradient-to-br from-[#ff5c28]/20 to-[#141a26] p-3.5 space-y-2.5 shadow-lg">
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-2 text-xs font-bold text-white">
                                <Gamepad2 className="w-4 h-4 text-[#ff5c28]" />
                                {m.inviteMeta.gameName || "Game Challenge"}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">{fmtTime(m.createdAt)}</span>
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
                              className="w-full py-2 rounded-xl fumik-btn-primary text-xs"
                            >
                              {isMine ? "Open Room" : "Accept & Join"}
                            </button>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div key={m.id} className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow ${
                            isMine
                              ? "bg-[#ff5c28] text-[#0b0d12] font-semibold rounded-br-sm"
                              : "bg-[#171f2e] border border-white/[0.06] text-slate-100 rounded-bl-sm"
                          }`}
                        >
                          {m.text}
                        </div>
                        <span className="text-[9px] text-slate-600 px-1 mt-0.5">{fmtTime(m.createdAt)}</span>
                      </div>
                    );
                  })}
                  {isPeerTyping && (
                    <div className="flex justify-start">
                      <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-[#171f2e] border border-white/[0.06] flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.15s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.3s]" />
                      </div>
                    </div>
                  )}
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
                        onClick={() => openDm({ userId: c.peerId, name: c.peerName, avatar: c.peerAvatar, isOnline })}
                        className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#111622] hover:bg-[#182032] border border-white/[0.06] text-left transition"
                      >
                        <div className="relative shrink-0">
                          <img
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${c.peerAvatar || "Atlas"}`}
                            alt=""
                            className="w-11 h-11 rounded-xl bg-[#07090e]"
                          />
                          {isOnline && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#18d88b] border-2 border-[#111622]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white truncate">{c.peerName}</span>
                            <span className="text-[10px] text-slate-500 shrink-0">{timeAgo(c.lastMessageAt)}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">{c.lastMessage}</div>
                        </div>
                        {unread > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#ff5c28] text-[#0b0d12] text-[10px] font-bold shrink-0">
                            {unread}
                          </span>
                        )}
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center text-xs text-slate-500 py-14 space-y-2">
                    <MessageCircle className="w-8 h-8 mx-auto opacity-30" />
                    <p>No conversations yet.</p>
                    <p className="text-[11px] text-slate-600">Tap the message icon beside any player!</p>
                  </div>
                )
              ) : tab === "chat" ? (
                <>
                  {chatMessages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 text-xs py-12 gap-2">
                      <MessageSquare className="w-8 h-8 opacity-30" />
                      Room chat is quiet. Break the ice!
                    </div>
                  )}
                  {chatMessages.map((m) => {
                    const isMine = m.playerId === userId;
                    return (
                      <div key={m.id} className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                        <span className="text-[10px] text-slate-500 px-1 mb-0.5">{isMine ? "You" : m.playerName}</span>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                            isMine
                              ? "bg-[#ff5c28] text-[#0b0d12] font-semibold rounded-br-sm"
                              : "bg-[#171f2e] border border-white/[0.06] text-slate-100 rounded-bl-sm"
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
                    <div key={u.userId} className="flex items-center justify-between p-2.5 rounded-2xl bg-[#111622] border border-white/[0.06]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${u.avatar || "Atlas"}`}
                          alt=""
                          className="w-9 h-9 rounded-xl bg-[#07090e] shrink-0"
                        />
                        <div className="truncate">
                          <div className="text-xs font-bold text-white truncate">{u.name}</div>
                          <div className={`text-[10px] ${u.isOnline ? "text-[#18d88b]" : "text-slate-500"}`}>
                            {u.isOnline ? "Online" : "Offline"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {!myIds.has(u.userId) && (
                          <button onClick={() => openDm(u)} className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300" title="Message">
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {!friendIds.has(u.userId) && !myIds.has(u.userId) && (
                          <button onClick={() => sendFriendRequest(u.userId)} className="p-2 rounded-xl bg-white/5 hover:bg-[#ff5c28] hover:text-[#0b0d12] text-slate-300 transition">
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
                    <div key={u.userId} className="flex items-center justify-between p-2.5 rounded-2xl bg-[#111622] border border-white/[0.06]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${u.avatar || "Atlas"}`}
                            alt=""
                            className="w-9 h-9 rounded-xl bg-[#07090e]"
                          />
                          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#18d88b] border-2 border-[#111622]" />
                        </div>
                        <div className="text-xs font-bold text-white truncate">{u.name}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => openDm({ ...u, isOnline: true })} className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300" title="Message">
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                        {!friendIds.has(u.userId) && (
                          <button onClick={() => sendFriendRequest(u.userId)} className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300" title="Add Friend">
                            <UserPlus className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {roomCode && (
                          <button onClick={() => sendInvite(u.userId, roomCode, room?.currentGame || undefined)} className="px-2.5 py-1.5 rounded-xl fumik-btn-primary text-[10px] flex items-center gap-1">
                            <Zap className="w-3 h-3" /> Invite
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-xs text-slate-500 py-12">
                    Just you online right now. Share a room link to invite friends!
                  </p>
                )
              ) : (
                <>
                  {pendingInvites.length > 0 && (
                    <div className="space-y-1.5 pb-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#18d88b] px-1">Game Invites ({pendingInvites.length})</div>
                      {pendingInvites.map((inv) => (
                        <div key={inv.id} className="p-3 rounded-2xl bg-[#18d88b]/10 border border-[#18d88b]/30 space-y-2">
                          <div className="text-xs font-bold text-white">{inv.message}</div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                dismissInvite(inv.id);
                                onClose();
                                const qs = inv.gameId ? `?game=${inv.gameId}` : "";
                                router.push(`/lobby/${inv.roomCode}${qs}`);
                              }}
                              className="flex-1 py-1.5 rounded-xl bg-[#18d88b] text-[#07110d] text-[11px] font-bold"
                            >
                              Join {inv.roomCode}
                            </button>
                            <button
                              onClick={() => dismissInvite(inv.id)}
                              className="px-3 py-1.5 rounded-xl bg-white/10 text-slate-300 text-[11px] font-semibold"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {friendRequests.length > 0 && (
                    <div className="space-y-1.5 pb-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#ff5c28] px-1">Pending Requests</div>
                      {friendRequests.map((r) => (
                        <div key={r.userId} className="flex items-center justify-between p-2.5 rounded-2xl bg-[#ff5c28]/10 border border-[#ff5c28]/25">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${r.avatar || "Atlas"}`} alt="" className="w-9 h-9 rounded-xl bg-[#07090e]" />
                            <span className="text-xs font-bold text-white truncate">{r.name}</span>
                          </div>
                          <button onClick={() => acceptFriendRequest(r.userId)} className="px-2.5 py-1.5 rounded-xl bg-[#18d88b] text-[#07110d] text-[11px] font-bold flex items-center gap-1">
                            <Check className="w-3 h-3" /> Accept
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {friends.length > 0 ? (
                    friends.map((f) => (
                      <div key={f.userId} className="flex items-center justify-between p-2.5 rounded-2xl bg-[#111622] border border-white/[0.06]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${f.avatar || "Atlas"}`} alt="" className="w-9 h-9 rounded-xl bg-[#07090e]" />
                          <div className="truncate">
                            <div className="text-xs font-bold text-white truncate">{f.name}</div>
                            <div className={`text-[10px] ${f.isOnline ? "text-[#18d88b]" : "text-slate-500"}`}>
                              {f.isOnline ? "Online" : "Offline"}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => openDm(f)} className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300" title="Message">
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                          {f.isOnline && roomCode && (
                            <button onClick={() => sendInvite(f.userId, roomCode, room?.currentGame || undefined)} className="px-2.5 py-1.5 rounded-xl fumik-btn-primary text-[10px]">
                              Invite
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-xs text-slate-500 py-10">No friends added yet.</p>
                  )}
                </>
              )}
            </div>

            {/* DM Challenge Picker */}
            {tab === "messages" && activePeer && challengeOpen && (
              <div className="p-3 border-t border-white/[0.08] bg-[#0f1420] grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto scrollbar-thin">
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

            {/* DM Composer */}
            {tab === "messages" && activePeer && (
              <form onSubmit={submitDm} className="p-3 border-t border-white/[0.08] bg-[#0f1420] flex gap-2 items-center">
                <button
                  type="button"
                  onClick={() => setChallengeOpen((o) => !o)}
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition shrink-0 ${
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
                  className="flex-1 h-10 bg-[#07090e] border border-white/10 focus:border-[#ff5c28] rounded-xl px-3.5 text-xs text-white outline-none transition"
                />
                <button type="submit" className="w-10 h-10 rounded-xl fumik-btn-primary flex items-center justify-center shrink-0" aria-label="Send">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* Room Chat Composer */}
            {tab === "chat" && (
              <div className="border-t border-white/[0.08] bg-[#0f1420]">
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
                    placeholder="Say something to the room..."
                    className="flex-1 h-10 bg-[#07090e] border border-white/10 focus:border-[#ff5c28] rounded-xl px-3.5 text-xs text-white outline-none transition"
                  />
                  <button type="submit" className="w-10 h-10 rounded-xl fumik-btn-primary flex items-center justify-center" aria-label="Send">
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
