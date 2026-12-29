"use client";

import Link from "next/link";
import { ArrowLeft, Gamepad2 } from "lucide-react";

interface FumikGameShellProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  statusPill?: React.ReactNode;
  children: React.ReactNode;
}

export default function FumikGameShell({
  title,
  subtitle,
  backHref = "/",
  onBack,
  rightSlot,
  statusPill,
  children,
}: FumikGameShellProps) {
  return (
    <div className="min-h-screen flex flex-col text-slate-50">
      <header className="sticky top-0 z-40 h-14 border-b border-white/[0.08] bg-[#07090e]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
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

            <div className="w-7 h-7 rounded-lg bg-[#ff5c28] flex items-center justify-center shrink-0 hidden sm:flex">
              <Gamepad2 className="w-4 h-4 text-[#0b0d12]" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-sm sm:text-[15px] text-white truncate">
                  {title}
                </span>
                {statusPill}
              </div>
              {subtitle && (
                <div className="text-[11px] text-[#8b95a7] truncate leading-none mt-0.5">
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8 flex flex-col">
        {children}
      </main>
    </div>
  );
}
