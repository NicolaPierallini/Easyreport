"use client";

import React, { useEffect } from "react";

type SideDrawerProps = {
  open: boolean;
  title: string;
  subtitle?: string;
  badge?: string;
  widthClass?: string; // es: "max-w-lg", "max-w-xl", "max-w-3xl"
  onClose: () => void;
  children: React.ReactNode;
};

const SideDrawer: React.FC<SideDrawerProps> = ({
  open,
  title,
  subtitle,
  badge,
  widthClass = "max-w-lg",
  onClose,
  children,
}) => {
  useEffect(() => {
    if (!open) return;

    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className={`relative z-50 flex h-full w-full ${widthClass} flex-col border-l border-slate-800 bg-slate-950/95 shadow-2xl`}
      >
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div>
            {badge && (
              <p className="text-xs uppercase tracking-wide text-slate-500">
                {badge}
              </p>
            )}
            <h2 className="text-sm font-semibold text-slate-50">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-[11px] text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Chiudi"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
};

export default SideDrawer;
