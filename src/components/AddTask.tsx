"use client";

import { useState } from "react";
import { PlusIcon } from "./icons";

/** "Add task" button that opens a field. Enter adds and keeps the field open for the next one. */
export function AddTask({ columnTitle, onAdd }: { columnTitle: string; onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-slate-500 hover:bg-white hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-indigo-500"
      >
        <PlusIcon /> Add task
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.trim()) onAdd(draft);
        setDraft("");
      }}
    >
      <input
        autoFocus
        aria-label={`New task in ${columnTitle}`}
        placeholder="What needs doing?"
        value={draft}
        maxLength={280}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (!draft.trim()) setOpen(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setDraft("");
            setOpen(false);
          }
        }}
        className="w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-2 text-sm outline-none ring-2 ring-indigo-200 placeholder:text-slate-400"
      />
      <p className="mt-1 px-1 text-[11px] text-slate-400">Enter to add, Esc to close</p>
    </form>
  );
}
