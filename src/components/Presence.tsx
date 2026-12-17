"use client";

import { initials, type Peer, type PresenceUser } from "@/lib/presence";
import type { ConnectionStatus } from "@/lib/board-store";

export function Avatar({ user, label }: { user: PresenceUser; label?: string }) {
  return (
    <span
      title={label ?? user.name}
      className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-[11px] font-semibold text-white shadow-sm"
      style={{ backgroundColor: user.color }}
    >
      {initials(user.name)}
    </span>
  );
}

/** Overlapping avatars for you and everyone else on the board. */
export function PresenceBar({ me, peers }: { me: PresenceUser | null; peers: Peer[] }) {
  const total = peers.length + (me ? 1 : 0);
  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2" aria-hidden="true">
        {me && <Avatar user={me} label={`${me.name} (you)`} />}
        {peers.slice(0, 4).map((p) => (
          <Avatar key={p.clientId} user={p.user} />
        ))}
        {peers.length > 4 && (
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-[11px] font-semibold text-slate-700">
            +{peers.length - 4}
          </span>
        )}
      </div>
      <span className="sr-only">
        {total === 1 ? "Only you are here" : `${total} people here: ${[me?.name, ...peers.map((p) => p.user.name)].filter(Boolean).join(", ")}`}
      </span>
      <span className="hidden text-xs text-slate-500 sm:inline">{total} online</span>
    </div>
  );
}

const STATUS_COPY: Record<ConnectionStatus, { label: string; hint: string; dot: string }> = {
  live: { label: "Live", hint: "Connected to the sync server. Everyone on this board sees edits instantly.", dot: "bg-emerald-500" },
  connecting: { label: "Reconnecting", hint: "Your edits are saved locally and will sync when the server is back.", dot: "bg-amber-500" },
  local: { label: "Live across tabs", hint: "Demo mode: no sync server, so tabs in this browser sync with each other. Edits are saved locally.", dot: "bg-indigo-500" },
};

export function StatusPill({ status }: { status: ConnectionStatus }) {
  const s = STATUS_COPY[status];
  return (
    <span
      role="status"
      title={s.hint}
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
    >
      <span className={`h-2 w-2 rounded-full ${s.dot} motion-safe:animate-pulse`} aria-hidden="true" />
      {s.label}
      <span className="sr-only">. {s.hint}</span>
    </span>
  );
}
