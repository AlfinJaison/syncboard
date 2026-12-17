import * as Y from "yjs";

/**
 * The shared board model. Everything that two people can edit at the same time
 * lives in one Y.Doc, so concurrent edits merge without a central lock:
 *
 *   doc.getMap("tasks")  id -> Y.Map { title, column, order, createdAt }
 *   doc.getMap("meta")   "seeded" -> true once the template tasks were written
 *
 * Order inside a column is a float. Moving a card writes the midpoint between
 * its new neighbours, so a move touches one task instead of re-indexing the
 * whole column, and two people moving different cards never conflict.
 */

export const COLUMNS = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "In progress" },
  { id: "done", title: "Done" },
] as const;

export type ColumnId = (typeof COLUMNS)[number]["id"];

export interface Task {
  id: string;
  title: string;
  column: ColumnId;
  order: number;
  createdAt: number;
}

export interface SeedTask {
  id: string;
  title: string;
  column: ColumnId;
}

/** Transaction origin for edits made by this client, so undo only reverts our own changes. */
export const LOCAL_ORIGIN = Symbol("syncboard-local");

export function isColumnId(value: unknown): value is ColumnId {
  return COLUMNS.some((c) => c.id === value);
}

export function tasksMap(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>("tasks");
}

function toTask(id: string, m: Y.Map<unknown>): Task | null {
  const title = m.get("title");
  const column = m.get("column");
  const order = m.get("order");
  if (typeof title !== "string" || !isColumnId(column) || typeof order !== "number") {
    return null;
  }
  const createdAt = m.get("createdAt");
  return { id, title, column, order, createdAt: typeof createdAt === "number" ? createdAt : 0 };
}

function byOrder(a: Task, b: Task): number {
  return a.order - b.order || a.id.localeCompare(b.id);
}

/** All tasks, sorted by order. Ties break on id so every client renders the same sequence. */
export function readTasks(doc: Y.Doc): Task[] {
  const out: Task[] = [];
  tasksMap(doc).forEach((m, id) => {
    const t = toTask(id, m);
    if (t) out.push(t);
  });
  return out.sort(byOrder);
}

export function groupByColumn(tasks: Task[]): Record<ColumnId, Task[]> {
  const groups = { todo: [], doing: [], done: [] } as Record<ColumnId, Task[]>;
  for (const t of [...tasks].sort(byOrder)) groups[t.column].push(t);
  return groups;
}

export function isSeeded(doc: Y.Doc): boolean {
  return doc.getMap("meta").get("seeded") === true;
}

/**
 * Write the template tasks once. Seed ids are fixed, so if two clients seed
 * at the same moment they write the same keys and converge on one copy
 * instead of duplicating the board.
 */
export function seedBoard(doc: Y.Doc, seed: SeedTask[]): void {
  if (isSeeded(doc)) return;
  doc.transact(() => {
    const tasks = tasksMap(doc);
    const counters: Record<ColumnId, number> = { todo: 0, doing: 0, done: 0 };
    for (const s of seed) {
      if (tasks.has(s.id)) continue;
      counters[s.column] += 1;
      const m = new Y.Map<unknown>();
      m.set("title", s.title);
      m.set("column", s.column);
      m.set("order", counters[s.column]);
      m.set("createdAt", 0);
      tasks.set(s.id, m);
    }
    doc.getMap("meta").set("seeded", true);
  });
}

function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `t-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function addTask(doc: Y.Doc, column: ColumnId, title: string, id: string = newId()): string | null {
  const clean = title.trim();
  if (!clean) return null;
  const inColumn = readTasks(doc).filter((t) => t.column === column);
  const last = inColumn[inColumn.length - 1];
  doc.transact(() => {
    const m = new Y.Map<unknown>();
    m.set("title", clean.slice(0, 280));
    m.set("column", column);
    m.set("order", last ? last.order + 1 : 1);
    m.set("createdAt", Date.now());
    tasksMap(doc).set(id, m);
  }, LOCAL_ORIGIN);
  return id;
}

export function renameTask(doc: Y.Doc, id: string, title: string): void {
  const clean = title.trim();
  const m = tasksMap(doc).get(id);
  if (!m || !clean || m.get("title") === clean) return;
  doc.transact(() => m.set("title", clean.slice(0, 280)), LOCAL_ORIGIN);
}

export function deleteTask(doc: Y.Doc, id: string): void {
  if (!tasksMap(doc).has(id)) return;
  doc.transact(() => tasksMap(doc).delete(id), LOCAL_ORIGIN);
}

/** Order value for a slot between two neighbours (either may be missing). */
export function orderBetween(before: number | undefined, after: number | undefined): number {
  if (before === undefined && after === undefined) return 1;
  if (before === undefined) return (after as number) - 1;
  if (after === undefined) return before + 1;
  return (before + after) / 2;
}

/**
 * Move a task to `toIndex` within `toColumn`, where the index counts the
 * column as it looks with the moved task taken out.
 */
export function moveTask(doc: Y.Doc, id: string, toColumn: ColumnId, toIndex: number): void {
  const m = tasksMap(doc).get(id);
  if (!m) return;
  const others = readTasks(doc).filter((t) => t.column === toColumn && t.id !== id);
  const index = Math.max(0, Math.min(toIndex, others.length));
  const order = orderBetween(others[index - 1]?.order, others[index]?.order);
  if (m.get("column") === toColumn && m.get("order") === order) return;
  doc.transact(() => {
    m.set("column", toColumn);
    m.set("order", order);
  }, LOCAL_ORIGIN);
}
