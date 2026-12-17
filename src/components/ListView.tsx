"use client";

import { useState } from "react";
import { COLUMNS, groupByColumn, type ColumnId, type Task } from "@/lib/board";
import { InlineTitle } from "./InlineTitle";
import { PencilIcon, TrashIcon } from "./icons";

interface Props {
  tasks: Task[];
  disabled: boolean;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  /** Move to the end of another column. */
  onSetStatus: (id: string, column: ColumnId) => void;
}

/** The same shared data as the board, as a table. Edits here show up on everyone's board view. */
export function ListView({ tasks, disabled, onRename, onDelete, onSetStatus }: Props) {
  const groups = groupByColumn(tasks);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">All tasks, grouped by status</caption>
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="w-10 px-3 py-2"><span className="sr-only">Done</span></th>
            <th scope="col" className="px-3 py-2">Task</th>
            <th scope="col" className="w-44 px-3 py-2">Status</th>
            <th scope="col" className="w-24 px-3 py-2"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        {COLUMNS.map((col) => (
          <tbody key={col.id} className="border-t border-slate-200">
            <tr className="bg-slate-50/60">
              <th colSpan={4} scope="colgroup" className="px-3 py-1.5 text-xs font-semibold text-slate-600">
                {col.title} <span className="font-normal text-slate-400">· {groups[col.id].length}</span>
              </th>
            </tr>
            {groups[col.id].map((t) => (
              <Row key={t.id} task={t} disabled={disabled} onRename={onRename} onDelete={onDelete} onSetStatus={onSetStatus} />
            ))}
            {groups[col.id].length === 0 && (
              <tr><td colSpan={4} className="px-3 py-2 text-xs italic text-slate-400">No tasks</td></tr>
            )}
          </tbody>
        ))}
      </table>
    </div>
  );
}

function Row({ task, disabled, onRename, onDelete, onSetStatus }: { task: Task } & Omit<Props, "tasks">) {
  const [editing, setEditing] = useState(false);
  const done = task.column === "done";
  return (
    <tr className="group border-t border-slate-100 hover:bg-slate-50/70">
      <td className="px-3 py-2">
        <input
          type="checkbox"
          checked={done}
          disabled={disabled}
          onChange={() => onSetStatus(task.id, done ? "todo" : "done")}
          aria-label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
          className="h-4 w-4 accent-indigo-600"
        />
      </td>
      <td className={`px-3 py-2 ${done ? "text-slate-400 line-through" : "text-slate-800"}`}>
        <InlineTitle title={task.title} editing={editing} onEditingChange={setEditing} onSave={(title) => onRename(task.id, title)} />
      </td>
      <td className="px-3 py-2">
        <select
          value={task.column}
          disabled={disabled}
          onChange={(e) => onSetStatus(task.id, e.target.value as ColumnId)}
          aria-label={`Status of "${task.title}"`}
          className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-sm"
        >
          {COLUMNS.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">
        <div className="flex justify-end gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <button onClick={() => setEditing(true)} disabled={disabled} aria-label={`Rename task: ${task.title}`} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500">
            <PencilIcon />
          </button>
          <button onClick={() => onDelete(task.id)} disabled={disabled} aria-label={`Delete task: ${task.title}`} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-indigo-500">
            <TrashIcon />
          </button>
        </div>
      </td>
    </tr>
  );
}
