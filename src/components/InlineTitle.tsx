"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  title: string;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onSave: (title: string) => void;
  className?: string;
}

/** Task title that turns into a text field. Enter or blur saves, Escape cancels. */
export function InlineTitle({ title, editing, onEditingChange, onSave, className = "" }: Props) {
  if (!editing) {
    return (
      <span className={`break-words ${className}`} onDoubleClick={() => onEditingChange(true)}>
        {title}
      </span>
    );
  }
  // Mounted fresh each time editing starts, so the draft begins from the latest (possibly remote) title.
  return <TitleField title={title} onDone={() => onEditingChange(false)} onSave={onSave} />;
}

function TitleField({ title, onDone, onSave }: { title: string; onDone: () => void; onSave: (t: string) => void }) {
  const [draft, setDraft] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);
  // Set once we finish, so the blur that can follow Enter/Escape doesn't save a second time (or after a cancel).
  const finished = useRef(false);

  useEffect(() => {
    inputRef.current?.select();
  }, []);

  const finish = (save: boolean) => {
    if (finished.current) return;
    finished.current = true;
    if (save && draft.trim() && draft.trim() !== title) onSave(draft);
    onDone();
  };
  const commit = () => finish(true);

  return (
    <input
      ref={inputRef}
      aria-label="Task title"
      value={draft}
      maxLength={280}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") commit();
        if (e.key === "Escape") finish(false);
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className="w-full rounded-md border border-indigo-300 bg-white px-2 py-1 text-sm text-slate-900 outline-none ring-2 ring-indigo-200"
    />
  );
}
