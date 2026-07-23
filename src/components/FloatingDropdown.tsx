"use client";

import { useEffect, useLayoutEffect, useRef, useState, ReactNode } from "react";
import { createPortal } from "react-dom";

export default function FloatingDropdown({
  open,
  onOpenChange,
  trigger,
  children,
  minWidth = 200,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: (props: { onClick: (e: React.MouseEvent) => void }) => ReactNode;
  children: ReactNode;
  minWidth?: number;
}) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number; openUpward: boolean } | null>(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setPosition(null);
      return;
    }

    function updatePosition() {
      const rect = triggerRef.current!.getBoundingClientRect();
      const menuWidth = Math.max(rect.width, minWidth);
      const estimatedHeight = 280;

      let left = rect.left;
      if (left + menuWidth > window.innerWidth - 8) {
        left = Math.max(8, window.innerWidth - menuWidth - 8);
      }

      const openUpward = rect.bottom + estimatedHeight > window.innerHeight && rect.top > estimatedHeight;
      const top = openUpward ? rect.top - 4 : rect.bottom + 4;

      setPosition({ top, left, openUpward });
    }

    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open, minWidth]);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current && !triggerRef.current.contains(target) &&
        menuRef.current && !menuRef.current.contains(target)
      ) {
        onOpenChange(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open, onOpenChange]);

  return (
    <>
      <div ref={triggerRef} className="inline-block w-full">
        {trigger({ onClick: (e) => { e.stopPropagation(); onOpenChange(!open); } })}
      </div>

      {open && position && createPortal(
        <div
          ref={menuRef}
          data-floating-portal
          style={{
            position: "fixed",
            top: position.openUpward ? undefined : position.top,
            bottom: position.openUpward ? window.innerHeight - position.top : undefined,
            left: position.left,
            minWidth,
            zIndex: 9999,
          }}
          className="bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-slate-100 dark:border-slate-800 p-1.5 max-h-64 overflow-y-auto"
        >
          {children}
        </div>,
        document.body
      )}
    </>
  );
}
