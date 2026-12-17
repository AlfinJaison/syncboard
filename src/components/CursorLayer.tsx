"use client";

import type { Peer } from "@/lib/presence";

/** Other people's pointers, drawn in board-surface coordinates. Purely visual, so hidden from screen readers. */
export function CursorLayer({ peers }: { peers: Peer[] }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden="true">
      {peers.map((p) =>
        p.cursor ? (
          <div
            key={p.clientId}
            className="absolute left-0 top-0 motion-safe:transition-transform motion-safe:duration-100 motion-safe:ease-out"
            style={{ transform: `translate(${p.cursor.x}px, ${p.cursor.y}px)` }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" className="drop-shadow">
              <path d="M2 2l5.5 14 2-6 6-2z" fill={p.user.color} stroke="white" strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
            <span
              className="ml-3 -mt-1 inline-block whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium text-white shadow"
              style={{ backgroundColor: p.user.color }}
            >
              {p.user.name}
            </span>
          </div>
        ) : null,
      )}
    </div>
  );
}
