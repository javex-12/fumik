"use client";

import { useRealtime } from "@/lib/realtime";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Gamepad2, UserPlus, X, AlertCircle, Info } from "lucide-react";

export default function ToastCenter() {
  const { notices, dismissNotice, acceptFriendRequest } = useRealtime();
  const router = useRouter();

  return (
    <div className="fixed top-4 right-4 z-[200] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none">
      <AnimatePresence initial={false}>
        {notices.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto rounded-2xl border border-white/10 bg-[#111520]/95 backdrop-blur-xl p-3.5 shadow-2xl flex items-start gap-3"
          >
            <div className="mt-0.5 shrink-0">
              {n.type === "error" && <AlertCircle className="w-4 h-4 text-rose-400" />}
              {n.type === "success" && <Check className="w-4 h-4 text-emerald-400" />}
              {n.type === "invite" && <Gamepad2 className="w-4 h-4 text-amber-400" />}
              {n.type === "friend-request" && <UserPlus className="w-4 h-4 text-blue-400" />}
              {n.type === "info" && <Info className="w-4 h-4 text-slate-400" />}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <p className="text-xs font-medium text-slate-100 leading-snug">{n.message}</p>

              {n.type === "invite" && n.roomCode && (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      dismissNotice(n.id);
                      const qs = n.gameId ? `?game=${n.gameId}` : "";
                      router.push(`/lobby/${n.roomCode}${qs}`);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold transition"
                  >
                    Join Game
                  </button>
                  <button
                    onClick={() => dismissNotice(n.id)}
                    className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-semibold transition"
                  >
                    Later
                  </button>
                </div>
              )}

              {n.type === "friend-request" && n.fromUserId && (
                <button
                  onClick={() => {
                    acceptFriendRequest(n.fromUserId!);
                    dismissNotice(n.id);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-400 text-white text-[11px] font-bold transition"
                >
                  Accept Friend
                </button>
              )}
            </div>

            <button
              onClick={() => dismissNotice(n.id)}
              className="text-slate-500 hover:text-white p-0.5 transition"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
