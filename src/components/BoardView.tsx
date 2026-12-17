"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { COLUMNS, groupByColumn, isColumnId, type ColumnId, type Task } from "@/lib/board";
import type { Peer } from "@/lib/presence";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { CardFace, SortableTaskCard } from "./TaskCard";
import { AddTask } from "./AddTask";

type Layout = Record<ColumnId, string[]>;

interface Props {
  tasks: Task[];
  peers: Peer[];
  disabled: boolean;
  onAdd: (column: ColumnId, title: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, column: ColumnId, index: number) => void;
  onDragStateChange: (taskId: string | null) => void;
}

/**
 * Up/Down use dnd-kit's sortable default. Left/Right jump to the neighbouring column:
 * the default compares bounding boxes, and the tilted drag overlay sits a pixel left of
 * its own column, so "right" would otherwise pick a card in the same column.
 */
const columnKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  if (event.code !== "ArrowLeft" && event.code !== "ArrowRight") {
    return sortableKeyboardCoordinates(event, args);
  }
  event.preventDefault();
  const { active, over, droppableRects } = args.context;
  if (!active) return undefined;
  const sortable = active.data.current?.sortable as { containerId?: UniqueIdentifier } | undefined;
  const from = isColumnId(over?.id) ? over?.id : sortable?.containerId;
  const index = COLUMNS.findIndex((c) => c.id === from);
  const next = COLUMNS[index + (event.code === "ArrowRight" ? 1 : -1)];
  const rect = next ? droppableRects.get(next.id) : undefined;
  // Land just under the column heading, so the card slots in at the top.
  return rect ? { x: rect.left + 12, y: rect.top + 36 } : undefined;
};

function layoutOf(tasks: Task[]): Layout {
  const g = groupByColumn(tasks);
  return { todo: g.todo.map((t) => t.id), doing: g.doing.map((t) => t.id), done: g.done.map((t) => t.id) };
}

function columnOf(layout: Layout, id: UniqueIdentifier): ColumnId | null {
  if (isColumnId(id)) return id;
  return COLUMNS.find((c) => layout[c.id].includes(String(id)))?.id ?? null;
}

/**
 * Kanban view. While a card is dragged we keep a local `preview` layout so the
 * card can cross columns smoothly; the shared document is written once, on drop.
 */
export function BoardView({ tasks, peers, disabled, onAdd, onRename, onDelete, onMove, onDragStateChange }: Props) {
  const reducedMotion = useReducedMotion();
  // Stable id so dnd-kit's aria-describedby matches between server HTML and hydration.
  const dndId = useId();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [preview, setPreview] = useState<Layout | null>(null);

  const byId = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const layout = preview ?? layoutOf(tasks);
  const movedBy = useMemo(() => {
    const m = new Map<string, Peer>();
    peers.forEach((p) => p.dragging && m.set(p.dragging, p));
    return m;
  }, [peers]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: columnKeyboardCoordinates }),
  );

  const titleOf = (id: UniqueIdentifier) => byId.get(String(id))?.title ?? "task";
  const columnTitle = (id: ColumnId | null) => COLUMNS.find((c) => c.id === id)?.title ?? "";
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${titleOf(active.id)} is over ${columnTitle(columnOf(preview ?? layout, over.id))}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `Dropped ${titleOf(active.id)} in ${columnTitle(columnOf(preview ?? layout, over.id))}.` : `Dropped ${titleOf(active.id)}.`,
    onDragCancel: ({ active }) => `Cancelled. ${titleOf(active.id)} returned to where it was.`,
  };

  const reset = () => {
    setActiveId(null);
    setPreview(null);
    onDragStateChange(null);
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id));
    setPreview(layoutOf(tasks));
    onDragStateChange(String(active.id));
  };

  // Crossing into another column: move the card in the preview so the target column opens a gap.
  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !preview) return;
    const from = columnOf(preview, active.id);
    const to = columnOf(preview, over.id);
    if (!from || !to || from === to) return;
    const id = String(active.id);
    const target = preview[to];
    const overIndex = target.indexOf(String(over.id));
    const insertAt = overIndex >= 0 ? overIndex : target.length;
    setPreview({
      ...preview,
      [from]: preview[from].filter((x) => x !== id),
      [to]: [...target.slice(0, insertAt), id, ...target.slice(insertAt)],
    });
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    const current = preview;
    reset();
    if (!over || !current) return;
    const id = String(active.id);
    const column = columnOf(current, active.id);
    if (!column) return;
    let list = current[column];
    const overIndex = list.indexOf(String(over.id));
    if (overIndex >= 0) list = arrayMove(list, list.indexOf(id), overIndex);
    // Index among the other cards in the column, which is what moveTask expects.
    onMove(id, column, list.indexOf(id));
  };

  const active = activeId ? byId.get(activeId) : undefined;

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={closestCorners}
      accessibility={{ announcements }}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={reset}
    >
      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => (
          <Column key={col.id} id={col.id} title={col.title} count={layout[col.id].length}>
            <SortableContext id={col.id} items={layout[col.id]} strategy={verticalListSortingStrategy} disabled={disabled}>
              <ul className="flex min-h-12 flex-col gap-2">
                {layout[col.id].map((id) => {
                  const task = byId.get(id);
                  if (!task) return null;
                  return (
                    <SortableTaskCard
                      key={id}
                      task={task}
                      movedBy={movedBy.get(id)}
                      onRename={(title) => onRename(id, title)}
                      onDelete={() => onDelete(id)}
                    />
                  );
                })}
              </ul>
            </SortableContext>
            {!disabled && <AddTask columnTitle={col.title} onAdd={(title) => onAdd(col.id, title)} />}
          </Column>
        ))}
      </div>
      <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
        {active ? <CardFace task={active} lifted /> : null}
      </DragOverlay>
    </DndContext>
  );
}

function Column({ id, title, count, children }: { id: ColumnId; title: string; count: number; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section
      ref={setNodeRef}
      aria-label={`${title}, ${count} ${count === 1 ? "task" : "tasks"}`}
      className={`flex flex-col gap-2 rounded-xl border p-3 transition-colors ${
        isOver ? "border-indigo-300 bg-indigo-50/60" : "border-slate-200 bg-slate-100/70"
      }`}
    >
      <h2 className="flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500">{count}</span>
      </h2>
      {children}
    </section>
  );
}
