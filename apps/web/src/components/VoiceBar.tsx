"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Headphones, Mic, MicOff, PhoneOff } from "lucide-react";
import { useRealtime } from "@/lib/realtime";

const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

export default function VoiceBar() {
  const { userId, sendRoom, lastGameEvent, addNotice } = useRealtime();
  const [joined, setJoined] = useState(false);
  const [muted, setMuted] = useState(true); // Muted by default!
  const [peerCount, setPeerCount] = useState(0);

  const localStreamRef = useRef<MediaStream | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audiosRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const joinedRef = useRef(false);
  const lastSeqRef = useRef(0);

  const cleanupPeer = useCallback((peerId: string) => {
    const pc = pcsRef.current.get(peerId);
    if (pc) {
      pc.close();
      pcsRef.current.delete(peerId);
    }
    const audio = audiosRef.current.get(peerId);
    if (audio) {
      audio.srcObject = null;
      audio.remove();
      audiosRef.current.delete(peerId);
    }
    setPeerCount(pcsRef.current.size);
  }, []);

  const createPeerConnection = useCallback(
    (peerId: string) => {
      const existing = pcsRef.current.get(peerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          sendRoom({ type: "voice:signal", toUserId: peerId, signal: { candidate: e.candidate } });
        }
      };

      pc.ontrack = (e) => {
        const stream = e.streams[0];
        if (!stream) return;
        let audio = audiosRef.current.get(peerId);
        if (!audio) {
          audio = document.createElement("audio");
          audio.autoplay = true;
          audio.setAttribute("playsinline", "true");
          document.body.appendChild(audio);
          audiosRef.current.set(peerId, audio);
        }
        audio.srcObject = stream;
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "closed") {
          cleanupPeer(peerId);
        }
      };

      pcsRef.current.set(peerId, pc);
      setPeerCount(pcsRef.current.size);
      return pc;
    },
    [sendRoom, cleanupPeer]
  );

  const joinVoice = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      // Mic starts MUTED by default!
      stream.getAudioTracks().forEach((t) => { t.enabled = false; });
      localStreamRef.current = stream;
      joinedRef.current = true;
      setJoined(true);
      setMuted(true);
      sendRoom({ type: "voice:join" });
      addNotice("Voice connected (mic muted by default)", "success");
    } catch {
      addNotice("Allow microphone access to join voice chat.", "error");
    }
  };

  const leaveVoice = useCallback(() => {
    joinedRef.current = false;
    setJoined(false);
    setMuted(true);
    sendRoom({ type: "voice:leave" });
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    for (const peerId of Array.from(pcsRef.current.keys())) {
      cleanupPeer(peerId);
    }
  }, [sendRoom, cleanupPeer]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !next; });
    sendRoom({ type: "voice:mute", muted: next });
  };

  useEffect(() => {
    return () => {
      if (joinedRef.current) leaveVoice();
    };
  }, [leaveVoice]);

  useEffect(() => {
    if (!lastGameEvent || lastGameEvent.seq === lastSeqRef.current) return;
    const { event, payload } = lastGameEvent;
    if (!event.startsWith("voice:")) return;
    lastSeqRef.current = lastGameEvent.seq;

    if (!joinedRef.current) return;

    if (event === "voice:peer-joined" && payload?.userId && payload.userId !== userId) {
      const pc = createPeerConnection(payload.userId);
      pc.createOffer()
        .then((offer) => pc.setLocalDescription(offer).then(() => offer))
        .then((offer) => {
          sendRoom({ type: "voice:signal", toUserId: payload.userId, signal: { sdp: offer } });
        })
        .catch(() => {});
    } else if (event === "voice:peer-left" && payload?.userId) {
      cleanupPeer(payload.userId);
    } else if (event === "voice:signal" && payload?.fromUserId && payload?.signal) {
      const from = String(payload.fromUserId);
      const pc = createPeerConnection(from);
      const sig = payload.signal;
      if (sig.sdp) {
        pc.setRemoteDescription(new RTCSessionDescription(sig.sdp))
          .then(async () => {
            if (sig.sdp.type === "offer") {
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              sendRoom({ type: "voice:signal", toUserId: from, signal: { sdp: answer } });
            }
          })
          .catch(() => {});
      } else if (sig.candidate) {
        pc.addIceCandidate(new RTCIceCandidate(sig.candidate)).catch(() => {});
      }
    }
  }, [lastGameEvent, userId, createPeerConnection, cleanupPeer, sendRoom]);

  if (!joined) {
    return (
      <button
        onClick={joinVoice}
        className="h-9 px-2.5 sm:px-3 rounded-xl fumik-btn-ghost text-xs flex items-center gap-1.5"
        title="Join Live Voice (starts muted)"
      >
        <Headphones className="w-4 h-4 text-[#18d88b]" />
        <span className="hidden md:inline">Voice</span>
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1 bg-[#111622] border border-[#18d88b]/35 rounded-xl p-0.5">
      <button
        onClick={toggleMute}
        className={`h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
          muted
            ? "bg-white/5 text-slate-300 hover:bg-white/10"
            : "bg-[#18d88b] text-[#07110d]"
        }`}
        title={muted ? "Unmute mic" : "Mute mic"}
      >
        {muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        <span className="hidden sm:inline">{muted ? "Muted" : "Live"}</span>
        {peerCount > 0 && <span className="font-mono text-[10px] opacity-80">({peerCount + 1})</span>}
      </button>
      <button
        onClick={leaveVoice}
        className="w-8 h-8 rounded-lg hover:bg-rose-500/20 text-rose-400 flex items-center justify-center transition"
        title="Leave voice"
      >
        <PhoneOff className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
