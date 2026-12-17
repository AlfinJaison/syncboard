"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import type { SeedTask } from "@/lib/board";
import { useBoard } from "@/hooks/useBoard";
import { BoardView } from "./BoardView";
import { ListView } from "./ListView";
import { CursorLayer } from "./CursorLayer";
import { PresenceBar, StatusPill } from "./Presence";
import { ArrowLeftIcon, BoardIcon, LinkIcon, ListIcon, RedoIcon, UndoIcon } from "./icons";

interface Props {
  boardId: string;
  name: string;
  description: string;
  accent: string;
  seed: SeedTask[];
}

type View = "board" | "list";

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
}

/** The interactive part of a board page: shared state, presence, and the two views. */
export function BoardRoom({ boardId, name, description, accent, seed }: Props) {
  const { store, ready, tasks, peers, me, status, canUndo, canRedo } = useBoard(boardId, seed);
  const [view, setView] = useState<View>("board");
  const [copied, setCopied] = useState(false);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);

  // Undo/redo shortcuts, except while typing (fields keep their own undo).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || isTyping(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        store.undo();
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault();
        store.redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store]);

  // Share the pointer position at most once per animation frame.
  const onPointerMove = useCallback(
    (e: ReactPointerEvent) => {
      const el = surfaceRef.current;
      if (!el || frame.current !== null) return;
      const { clientX, clientY } = e;
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        const rect = el.getBoundingClientRect();
        store.setCursor({ x: Math.round(clientX - rect.left), y: Math.round(clientY - rect.top) });
      });
    },
    [store],
  );

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked; the address bar still has the link.
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link href="/" className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-800">
            <ArrowLeftIcon /> <span className="font-semibold text-slate-800">SyncBoard</span>
          </Link>
          <span className="h-5 w-px bg-slate-200" aria-hidden="true" />
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: accent }} aria-hidden="true" />
            <h1 className="truncate text-base font-semibold text-slate-900">{name}</h1>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-3">
            <StatusPill status={status} />
            <PresenceBar me={me} peers={peers} />
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button onClick={store.undo} disabled={!canUndo} aria-label="Undo (Ctrl+Z)" title="Undo (Ctrl+Z)" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent">
                <UndoIcon />
              </button>
              <button onClick={store.redo} disabled={!canRedo} aria-label="Redo (Ctrl+Shift+Z)" title="Redo (Ctrl+Shift+Z)" className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent">
                <RedoIcon />
              </button>
            </div>
            <div role="group" aria-label="View" className="flex rounded-lg border border-slate-200 bg-white p-0.5">
              {(["board", "list"] as const).map((v) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm capitalize ${
                    view === v ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {v === "board" ? <BoardIcon /> : <ListIcon />} {v}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-500">{description}</p>
          <button onClick={copyLink} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100">
            <LinkIcon /> {copied ? "Link copied" : "Copy link and open it in a second window"}
          </button>
        </div>

        <div
          ref={surfaceRef}
          className="relative"
          onPointerMove={onPointerMove}
          onPointerLeave={() => store.setCursor(null)}
          aria-busy={!ready}
        >
          {view === "board" ? (
            <BoardView
              tasks={tasks}
              peers={peers}
              disabled={!ready}
              onAdd={store.add}
              onRename={store.rename}
              onDelete={store.remove}
              onMove={store.move}
              onDragStateChange={store.setDragging}
            />
          ) : (
            <ListView
              tasks={tasks}
              disabled={!ready}
              onRename={store.rename}
              onDelete={store.remove}
              onSetStatus={(id, column) => store.move(id, column, Number.MAX_SAFE_INTEGER)}
            />
          )}
          <CursorLayer peers={peers} />
        </div>
      </div>
    </div>
  );
}
