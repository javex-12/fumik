"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

interface FumikGameShellProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  mobileBarSlot?: React.ReactNode;
  statusPill?: React.ReactNode;
  children: React.ReactNode;
}

export default function FumikGameShell({
  title,
  subtitle,
  backHref = "/",
  onBack,
  rightSlot,
  mobileBarSlot,
  statusPill,
  children,
}: FumikGameShellProps) {
  return (
    <div className="min-h-dvh flex flex-col text-slate-50 fumik-grid-bg">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#07090e]/88 backdrop-blur-xl">
        {/* Primary Row — spacious & collision-free even on 360px phones */}
        <div className="max-w-7xl mx-auto h-14 px-3 sm:px-6 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {onBack ? (
              <button
                onClick={onBack}
                className="w-9 h-9 rounded-xl fumik-btn-ghost flex items-center justify-center shrink-0"
                title="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <Link
                href={backHref}
                className="w-9 h-9 rounded-xl fumik-btn-ghost flex items-center justify-center shrink-0"
                title="Back to Fumik"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
            )}

            <img src="/icon.svg" alt="Fumik" className="w-7 h-7 rounded-lg shrink-0 hidden sm:block shadow" />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-display font-bold text-sm sm:text-[15px] text-white truncate">
                  {title}
                </span>
                {statusPill}
              </div>
              {subtitle && (
                <div className="text-[10px] sm:text-[11px] text-[#8b95a7] truncate leading-tight mt-0.5">
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">{rightSlot}</div>
        </div>

        {/* Optional clean second strip on mobile only so controls never mesh together */}
        {mobileBarSlot && (
          <div className="md:hidden border-t border-white/[0.05] px-3 py-1.5 flex items-center justify-between gap-2 bg-[#090c14]/90 overflow-x-auto scrollbar-thin">
            {mobileBarSlot}
          </div>
        )}
      </header>

      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-7 flex flex-col"
      >
        {children}
      </motion.main>
    </div>
  );
}
