"use client";
import { useEffect, useState } from "react";

export default function CustomCursor() {
  const [cursor, setCursor] = useState({ x: 0, y: 0, active: false });

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      setCursor({ x: event.clientX, y: event.clientY, active: true });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div>
      <div
        className="pointer-events-none fixed left-0 top-0 z-[9999] h-4 w-4 rounded-full bg-accent shadow-[0_0_24px_rgba(124,58,237,0.45)] transition-transform duration-150"
        style={{ transform: `translate3d(${cursor.x - 8}px, ${cursor.y - 8}px, 0)` }}
      />
      <div
        className="pointer-events-none fixed left-0 top-0 z-[9998] h-14 w-14 rounded-full border border-white/20 bg-white/5 blur-xl"
        style={{ transform: `translate3d(${cursor.x - 28}px, ${cursor.y - 28}px, 0)` }}
      />
    </div>
  );
}
