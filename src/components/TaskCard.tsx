"use client";

import { useState, type PointerEventHandler, type ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Task } from "@/lib/board";
import type { Peer } from "@/lib/presence";
import { InlineTitle } from "./InlineTitle";
import { GripIcon, PencilIcon, TrashIcon } from "./icons";

interface CardProps {
  task: Task;
  /** Someone else who is dragging this card right now. */
  movedBy?: Peer;
  onRename: (title: string) => void;
  onDelete: () => void;
}

/** A draggable card. Pointer drag works anywhere on the card; keyboard drag starts from the grip button. */
export function SortableTaskCard({ task, movedBy, onRename, onDelete }: CardProps) {
  const [editing, setEditing] = useState(false);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: editing,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      onPointerDown={listeners?.onPointerDown as PointerEventHandler<HTMLLIElement> | undefined}
      className={`group relative list-none ${isDragging ? "opacity-40" : ""}`}
    >
      <CardFace task={task} movedBy={movedBy}>
        <button
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move task: ${task.title}`}
          className="mt-0.5 cursor-grab rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-indigo-500 active:cursor-grabbing"
        >
          <GripIcon />
        </button>
        <div className="min-w-0 flex-1 text-sm text-slate-800">
          <InlineTitle title={task.title} editing={editing} onEditingChange={setEditing} onSave={onRename} />
        </div>
        {!editing && (
          <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <button
              onClick={() => setEditing(true)}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={`Rename task: ${task.title}`}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              <PencilIcon />
            </button>
            <button
              onClick={onDelete}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={`Delete task: ${task.title}`}
              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              <TrashIcon />
            </button>
          </div>
        )}
      </CardFace>
    </li>
  );
}

/** Visual shell shared by the in-list card and the drag overlay. */
export function CardFace({ task, movedBy, lifted, children }: {
  task: Task;
  movedBy?: Peer;
  lifted?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={`relative flex items-start gap-2 rounded-lg border bg-white p-2.5 shadow-sm transition-shadow ${
        lifted ? "border-indigo-300 shadow-xl motion-safe:rotate-2" : "border-slate-200 hover:shadow-md"
      }`}
      style={movedBy ? { boxShadow: `0 0 0 2px ${movedBy.user.color}` } : undefined}
    >
      {children ?? (
        <>
          <span className="mt-0.5 p-0.5 text-slate-400"><GripIcon /></span>
          <span className="min-w-0 flex-1 break-words text-sm text-slate-800">{task.title}</span>
        </>
      )}
      {movedBy && (
        <span
          className="absolute -top-2.5 right-2 rounded px-1.5 py-0.5 text-[10px] font-medium text-white shadow"
          style={{ backgroundColor: movedBy.user.color }}
        >
          {movedBy.user.name} is moving this
        </span>
      )}
    </div>
  );
}
