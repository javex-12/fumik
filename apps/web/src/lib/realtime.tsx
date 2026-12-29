"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type {
  ChatMessage,
  ClientRoomMessage,
  ConversationSummary,
  DirectMessage,
  MultiplayerGameId,
  OnlineUser,
  Room,
  ServerRoomMessage,
} from "@fumik/shared/types";
import { AVATARS } from "@fumik/shared/constants";

export interface ToastNotice {
  id: string;
  message: string;
  type: "info" | "success" | "error" | "invite" | "friend-request";
  fromName?: string;
  roomCode?: string;
  fromUserId?: string;
  gameId?: string;
}

interface RealtimeContextValue {
  userId: string;
  socialUserId: string | null;
  profileName: string;
  profileAvatar: string;
  saveProfile: (name: string, avatar: string) => void;
  isPresenceConnected: boolean;
  isRoomConnected: boolean;
  onlineCount: number;
  onlineUsers: OnlineUser[];
  friends: OnlineUser[];
  friendRequests: OnlineUser[];
  searchResults: OnlineUser[];
  room: Room | null;
  chatMessages: ChatMessage[];
  lastGameEvent: { event: string; payload: any; seq: number } | null;
  notices: ToastNotice[];
  dismissNotice: (id: string) => void;
  addNotice: (message: string, type?: ToastNotice["type"], extra?: Partial<ToastNotice>) => void;
  registerSocial: (username: string, avatar: string) => void;
  searchUsers: (query: string) => void;
  sendFriendRequest: (toUserId: string) => void;
  acceptFriendRequest: (fromUserId: string) => void;
  sendInvite: (toUserId: string, roomCode: string, gameId?: string) => void;
  dmMessagesByPeer: Record<string, DirectMessage[]>;
  conversations: ConversationSummary[];
  unreadByPeer: Record<string, number>;
  typingByPeer: Record<string, boolean>;
  totalUnread: number;
  pendingInvites: ToastNotice[];
  dismissInvite: (id: string) => void;
  sendDm: (toUserId: string, text: string, type?: "text" | "invite", inviteMeta?: { roomCode: string; gameId?: string; gameName?: string }) => void;
  loadDmHistory: (peerId: string) => void;
  loadConversations: () => void;
  markDmRead: (peerId: string) => void;
  sendTyping: (toUserId: string) => void;
  createAndJoinRoom: (gameId?: MultiplayerGameId) => Promise<void>;
  connectToRoom: (code: string, initialGame?: MultiplayerGameId) => void;
  disconnectFromRoom: () => void;
  sendRoom: (msg: ClientRoomMessage) => void;
  leaveRoom: () => void;
  serverHttpUrl: string;
}

const RealtimeContext = createContext<RealtimeContextValue | undefined>(undefined);

function getServerUrls() {
  const configured =
    process.env.NEXT_PUBLIC_WS_URL ||
    process.env.NEXT_PUBLIC_SERVER_URL ||
    "";

  if (configured) {
    const http = configured.replace(/^ws(s?):\/\//, "http$1://").replace(/\/+$/, "");
    const ws = http.replace(/^http(s?):\/\//, "ws$1://");
    return { http, ws };
  }

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return { http: `http://${host}:8787`, ws: `ws://${host}:8787` };
    }
  }

  // Default placeholder for deployed Cloudflare Worker
  const fallback = "https://fumik-worker.workers.dev";
  return { http: fallback, ws: fallback.replace("https://", "wss://") };
}

function generateLocalCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [socialUserId, setSocialUserId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState("");
  const [profileAvatar, setProfileAvatar] = useState(AVATARS[0]);

  const [isPresenceConnected, setIsPresenceConnected] = useState(false);
  const [isRoomConnected, setIsRoomConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [friends, setFriends] = useState<OnlineUser[]>([]);
  const [friendRequests, setFriendRequests] = useState<OnlineUser[]>([]);
  const [searchResults, setSearchResults] = useState<OnlineUser[]>([]);
  const [dmMessagesByPeer, setDmMessagesByPeer] = useState<Record<string, DirectMessage[]>>({});
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [unreadByPeer, setUnreadByPeer] = useState<Record<string, number>>({});
  const [typingByPeer, setTypingByPeer] = useState<Record<string, boolean>>({});
  const [pendingInvites, setPendingInvites] = useState<ToastNotice[]>([]);
  const socialIdRef = useRef<string | null>(null);
  const typingTimersRef = useRef<Record<string, number>>({});

  const [room, setRoom] = useState<Room | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [lastGameEvent, setLastGameEvent] = useState<{ event: string; payload: any; seq: number } | null>(null);
  const [notices, setNotices] = useState<ToastNotice[]>([]);

  const presenceWsRef = useRef<WebSocket | null>(null);
  const roomWsRef = useRef<WebSocket | null>(null);
  const currentRoomCodeRef = useRef<string | null>(null);
  const roomReconnectTimerRef = useRef<number | null>(null);
  const eventSeqRef = useRef(0);
  const urlsRef = useRef(getServerUrls());

  const dismissNotice = useCallback((id: string) => {
    setNotices((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const dismissInvite = useCallback((id: string) => {
    setPendingInvites((prev) => {
      const next = prev.filter((x) => x.id !== id);
      try { localStorage.setItem("fumik_invites_cache", JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const addNotice = useCallback(
    (message: string, type: ToastNotice["type"] = "info", extra: Partial<ToastNotice> = {}) => {
      const id = Math.random().toString(36).slice(2, 10);
      const entry: ToastNotice = { id, message, type, ...extra };
      setNotices((prev) => [...prev.slice(-4), entry]);
      if (type === "invite" && extra.roomCode) {
        setPendingInvites((prev) => {
          const next = [entry, ...prev.filter((x) => x.roomCode !== extra.roomCode)].slice(0, 12);
          try { localStorage.setItem("fumik_invites_cache", JSON.stringify(next)); } catch {}
          return next;
        });
      }
      // Keep invites AND friend requests visible until user accepts or dismisses!
      if (type !== "invite" && type !== "friend-request") {
        window.setTimeout(() => dismissNotice(id), 5000);
      }
    },
    [dismissNotice]
  );

  // Hydrate persistent identity once on client
  useEffect(() => {
    let savedId = localStorage.getItem("fumik_user_id");
    if (!savedId) {
      savedId = "u_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
      localStorage.setItem("fumik_user_id", savedId);
    }
    setUserId(savedId);
    setSocialUserId(localStorage.getItem("fumik_social_id"));
    socialIdRef.current = localStorage.getItem("fumik_social_id");
    setProfileName(localStorage.getItem("fumik_user_name") || "");
    setProfileAvatar(localStorage.getItem("fumik_user_avatar") || AVATARS[0]);
    try {
      const convCache = JSON.parse(localStorage.getItem("fumik_conv_cache") || "[]");
      if (Array.isArray(convCache)) setConversations(convCache);
      const dmCache = JSON.parse(localStorage.getItem("fumik_dm_cache") || "{}");
      if (dmCache && typeof dmCache === "object") setDmMessagesByPeer(dmCache);
      const invCache = JSON.parse(localStorage.getItem("fumik_invites_cache") || "[]");
      if (Array.isArray(invCache)) setPendingInvites(invCache);
    } catch {}
  }, []);

  // Presence WebSocket (auto-reconnect)
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    let timer: number | null = null;

    const connect = () => {
      if (cancelled) return;
      try {
        const ws = new WebSocket(`${urlsRef.current.ws}/ws/presence`);
        presenceWsRef.current = ws;

        ws.onopen = () => {
          setIsPresenceConnected(true);
          const savedName = localStorage.getItem("fumik_user_name") || `Player_${userId.slice(-4).toUpperCase()}`;
          const savedAvatar = localStorage.getItem("fumik_user_avatar") || AVATARS[0];
          ws.send(
            JSON.stringify({
              type: "presence:register",
              username: savedName,
              token: userId,
              avatar: savedAvatar,
            })
          );
        };

        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(String(evt.data));
            if (msg.type === "presence:registered") {
              if (msg.ok) {
                setSocialUserId(msg.userId);
                socialIdRef.current = msg.userId;
                localStorage.setItem("fumik_social_id", msg.userId);
                ws.send(JSON.stringify({ type: "dm:conversations" }));
                if (msg.username) {
                  setProfileName(msg.username);
                  localStorage.setItem("fumik_user_name", msg.username);
                }
              } else if (msg.error) {
                addNotice(msg.error, "error");
              }
            } else if (msg.type === "presence:online") {
              setOnlineCount(msg.count || 0);
              setOnlineUsers(Array.isArray(msg.users) ? msg.users : []);
            } else if (msg.type === "presence:friends") {
              setFriends(Array.isArray(msg.friends) ? msg.friends : []);
              setFriendRequests(Array.isArray(msg.requests) ? msg.requests : []);
            } else if (msg.type === "presence:search-results") {
              setSearchResults(Array.isArray(msg.results) ? msg.results : []);
            } else if (msg.type === "presence:friend-request") {
              addNotice(`Friend request from ${msg.fromName}`, "friend-request", {
                fromUserId: msg.fromUserId,
                fromName: msg.fromName,
              });
              ws.send(JSON.stringify({ type: "presence:friends" }));
            } else if (msg.type === "presence:friends-updated") {
              if (msg.message) addNotice(msg.message, "success");
              ws.send(JSON.stringify({ type: "presence:friends" }));
            } else if (msg.type === "presence:invite") {
              addNotice(`${msg.fromName} invited you to play!`, "invite", {
                fromName: msg.fromName,
                roomCode: msg.roomCode,
                gameId: msg.gameId,
              });
            } else if (msg.type === "dm:message" && msg.message) {
              const dm = msg.message as DirectMessage;
              const meId = socialIdRef.current || localStorage.getItem("fumik_social_id") || userId;
              const isMine = dm.senderId === meId || dm.senderId === userId;
              const peerId = isMine ? dm.recipientId : dm.senderId;
              setDmMessagesByPeer((prev) => {
                const list = prev[peerId] || [];
                if (list.some((x) => x.id === dm.id)) return prev;
                const next = { ...prev, [peerId]: [...list, dm] };
                try { localStorage.setItem("fumik_dm_cache", JSON.stringify(next)); } catch {}
                return next;
              });
              // Immediately upsert conversation summary locally so chatted peers ALWAYS appear!
              setConversations((prev) => {
                const existing = prev.find((c) => c.peerId === peerId);
                const summary: ConversationSummary = {
                  conversationId: dm.conversationId,
                  peerId,
                  peerName: isMine ? (existing?.peerName || "Player") : (dm.senderName || existing?.peerName || "Player"),
                  peerAvatar: isMine ? (existing?.peerAvatar || "Atlas") : (dm.senderAvatar || existing?.peerAvatar || "Atlas"),
                  lastMessage: dm.type === "invite" ? `Challenge: ${dm.inviteMeta?.gameName || "Game"}` : dm.text,
                  lastMessageAt: dm.createdAt,
                };
                const next = [summary, ...prev.filter((c) => c.peerId !== peerId)];
                try { localStorage.setItem("fumik_conv_cache", JSON.stringify(next)); } catch {}
                return next;
              });
              if (!isMine) {
                setUnreadByPeer((prev) => ({ ...prev, [peerId]: (prev[peerId] || 0) + 1 }));
                if (dm.type === "invite" && dm.inviteMeta?.roomCode) {
                  addNotice(`${dm.senderName || "Player"} challenged you to ${dm.inviteMeta.gameName || "a game"}!`, "invite", {
                    fromName: dm.senderName,
                    roomCode: dm.inviteMeta.roomCode,
                    gameId: dm.inviteMeta.gameId,
                  });
                } else {
                  addNotice(`${dm.senderName || "Player"}: ${dm.text.slice(0, 60)}`, "info");
                }
              }
              ws.send(JSON.stringify({ type: "dm:conversations" }));
            } else if (msg.type === "dm:history" && msg.peerId) {
              setDmMessagesByPeer((prev) => {
                const serverList = Array.isArray(msg.messages) ? msg.messages : [];
                const merged = serverList.length >= (prev[msg.peerId]?.length || 0) ? serverList : prev[msg.peerId];
                return { ...prev, [msg.peerId]: merged };
              });
            } else if (msg.type === "dm:conversations") {
              const incoming: ConversationSummary[] = Array.isArray(msg.conversations) ? msg.conversations : [];
              setConversations((prev) => {
                const map = new Map<string, ConversationSummary>();
                for (const c of prev) map.set(c.peerId, c);
                for (const c of incoming) map.set(c.peerId, c);
                const merged = Array.from(map.values()).sort(
                  (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
                );
                try { localStorage.setItem("fumik_conv_cache", JSON.stringify(merged)); } catch {}
                return merged;
              });
            } else if (msg.type === "dm:typing" && msg.fromUserId) {
              const pid = String(msg.fromUserId);
              setTypingByPeer((prev) => ({ ...prev, [pid]: true }));
              if (typingTimersRef.current[pid]) window.clearTimeout(typingTimersRef.current[pid]);
              typingTimersRef.current[pid] = window.setTimeout(() => {
                setTypingByPeer((prev) => ({ ...prev, [pid]: false }));
              }, 2400);
            }
          } catch {
            // ignore bad frames
          }
        };

        ws.onclose = () => {
          setIsPresenceConnected(false);
          if (!cancelled) {
            timer = window.setTimeout(connect, 2500);
          }
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        timer = window.setTimeout(connect, 3500);
      }
    };

    connect();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      presenceWsRef.current?.close();
    };
  }, [userId, addNotice]);

  const sendPresence = useCallback((payload: unknown) => {
    const ws = presenceWsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const saveProfile = useCallback(
    (name: string, avatar: string) => {
      const clean = name.trim().slice(0, 20);
      setProfileName(clean);
      setProfileAvatar(avatar);
      localStorage.setItem("fumik_user_name", clean);
      localStorage.setItem("fumik_user_avatar", avatar);
      if (clean && userId) {
        sendPresence({ type: "presence:register", username: clean, token: userId, avatar });
      }
    },
    [userId, sendPresence]
  );

  const registerSocial = useCallback(
    (username: string, avatar: string) => saveProfile(username, avatar),
    [saveProfile]
  );

  const searchUsers = useCallback(
    (query: string) => sendPresence({ type: "presence:search", query }),
    [sendPresence]
  );

  const sendFriendRequest = useCallback(
    (toUserId: string) => {
      sendPresence({ type: "presence:friend-request", toUserId });
      addNotice("Friend request sent.", "success");
    },
    [sendPresence, addNotice]
  );

  const acceptFriendRequest = useCallback(
    (fromUserId: string) => sendPresence({ type: "presence:accept-friend", fromUserId }),
    [sendPresence]
  );

  const sendInvite = useCallback(
    (toUserId: string, roomCode: string, gameId?: string) => {
      sendPresence({ type: "presence:invite", toUserId, roomCode, gameId });
      addNotice("Invite sent!", "success");
    },
    [sendPresence, addNotice]
  );

  const sendDm = useCallback(
    (
      toUserId: string,
      text: string,
      dmType: "text" | "invite" = "text",
      inviteMeta?: { roomCode: string; gameId?: string; gameName?: string }
    ) => {
      sendPresence({ type: "dm:send", toUserId, text, dmType, inviteMeta });
    },
    [sendPresence]
  );

  const loadDmHistory = useCallback(
    (peerId: string) => sendPresence({ type: "dm:history", peerId }),
    [sendPresence]
  );

  const loadConversations = useCallback(
    () => sendPresence({ type: "dm:conversations" }),
    [sendPresence]
  );

  const markDmRead = useCallback((peerId: string) => {
    setUnreadByPeer((prev) => {
      if (!prev[peerId]) return prev;
      const next = { ...prev };
      delete next[peerId];
      return next;
    });
  }, []);

  const sendTyping = useCallback(
    (toUserId: string) => sendPresence({ type: "dm:typing", toUserId }),
    [sendPresence]
  );

  const totalUnread = Object.values(unreadByPeer).reduce((a, b) => a + b, 0);

  const disconnectFromRoom = useCallback(() => {
    currentRoomCodeRef.current = null;
    if (roomReconnectTimerRef.current) {
      window.clearTimeout(roomReconnectTimerRef.current);
      roomReconnectTimerRef.current = null;
    }
    if (roomWsRef.current) {
      roomWsRef.current.close();
      roomWsRef.current = null;
    }
    setIsRoomConnected(false);
    setRoom(null);
    setChatMessages([]);
  }, []);

  const connectToRoom = useCallback(
    (code: string, initialGame?: MultiplayerGameId) => {
      const normalized = code.toUpperCase().trim();
      if (!normalized || !userId) return;
      if (currentRoomCodeRef.current === normalized && roomWsRef.current?.readyState === WebSocket.OPEN) {
        return;
      }

      if (roomWsRef.current) {
        roomWsRef.current.close();
      }
      currentRoomCodeRef.current = normalized;

      const openSocket = () => {
        if (currentRoomCodeRef.current !== normalized) return;
        const ws = new WebSocket(`${urlsRef.current.ws}/ws/room/${normalized}`);
        roomWsRef.current = ws;

        ws.onopen = () => {
          setIsRoomConnected(true);
          const name = localStorage.getItem("fumik_user_name") || "Player";
          const avatar = localStorage.getItem("fumik_user_avatar") || AVATARS[0];
          const joinMsg: ClientRoomMessage = {
            type: "room:join",
            userId,
            name,
            avatar,
            initialGame,
          };
          ws.send(JSON.stringify(joinMsg));
        };

        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(String(evt.data)) as ServerRoomMessage;
            if (msg.type === "room:state") {
              setRoom(msg.room);
            } else if (msg.type === "chat:history") {
              setChatMessages(msg.messages);
            } else if (msg.type === "chat:message") {
              setChatMessages((prev) => [...prev.slice(-59), msg.message]);
            } else if (msg.type === "game:event") {
              eventSeqRef.current += 1;
              setLastGameEvent({ event: msg.event, payload: msg.payload, seq: eventSeqRef.current });
            } else if (msg.type === "system:notice") {
              addNotice(msg.message, msg.level || "info");
            } else if (msg.type === "error") {
              addNotice(msg.message, "error");
            }
          } catch {
            // ignore
          }
        };

        ws.onclose = () => {
          setIsRoomConnected(false);
          if (currentRoomCodeRef.current === normalized) {
            roomReconnectTimerRef.current = window.setTimeout(openSocket, 1800);
          }
        };

        ws.onerror = () => ws.close();
      };

      openSocket();
    },
    [userId, addNotice]
  );

  const sendRoom = useCallback((msg: ClientRoomMessage) => {
    const ws = roomWsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const leaveRoom = useCallback(() => {
    sendRoom({ type: "room:leave" });
    disconnectFromRoom();
    router.push("/");
  }, [sendRoom, disconnectFromRoom, router]);

  const createAndJoinRoom = useCallback(
    async (gameId: MultiplayerGameId = "chess") => {
      let code = generateLocalCode();
      try {
        const res = await fetch(`${urlsRef.current.http}/api/rooms`, { method: "POST" });
        if (res.ok) {
          const data = await res.json();
          if (data?.code) code = data.code;
        }
      } catch {
        // Fallback to local code — Durable Object creates lazily on WS join!
      }
      router.push(`/lobby/${code}?game=${gameId}`);
    },
    [router]
  );

  return (
    <RealtimeContext.Provider
      value={{
        userId,
        socialUserId,
        profileName,
        profileAvatar,
        saveProfile,
        isPresenceConnected,
        isRoomConnected,
        onlineCount,
        onlineUsers,
        friends,
        friendRequests,
        searchResults,
        room,
        chatMessages,
        lastGameEvent,
        notices,
        dismissNotice,
        addNotice,
        registerSocial,
        searchUsers,
        sendFriendRequest,
        acceptFriendRequest,
        sendInvite,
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
        createAndJoinRoom,
        connectToRoom,
        disconnectFromRoom,
        sendRoom,
        leaveRoom,
        serverHttpUrl: urlsRef.current.http,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error("useRealtime must be used inside RealtimeProvider");
  return ctx;
}
