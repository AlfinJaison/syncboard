import Link from "next/link";
import { getBoards } from "@/data/boards";

// Server Component: the board list is rendered on the server (at build time for the static demo).

const FEATURES = [
  { title: "Conflict-free sync", body: "Every board is a Yjs document. Two people can move, rename and delete at once and every copy converges, with no locks." },
  { title: "Live presence", body: "See who is on the board, their cursors, and which card someone is dragging right now." },
  { title: "Offline-first", body: "Edits are saved to IndexedDB and merge when the connection comes back." },
  { title: "Accessible drag-and-drop", body: "Move cards with mouse, touch or keyboard, with screen-reader announcements and reduced-motion support." },
];

export default function Home() {
  const boards = getBoards();
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-14">
      <p className="text-sm font-medium text-indigo-600">Next.js · Yjs · WebSockets</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">SyncBoard</h1>
      <p className="mt-3 max-w-2xl text-lg text-slate-600">
        A real-time collaborative task board. Open a board in two windows, then drag a card in one and watch it move in
        the other.
      </p>

      <h2 className="mt-12 text-sm font-semibold uppercase tracking-wide text-slate-500">Boards</h2>
      <ul className="mt-3 grid gap-4 sm:grid-cols-3">
        {boards.map((b) => {
          const counts = { todo: 0, doing: 0, done: 0 };
          b.tasks.forEach((t) => counts[t.column]++);
          return (
            <li key={b.id}>
              <Link
                href={`/b/${b.id}`}
                className="group block h-full rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-indigo-500 motion-reduce:hover:translate-y-0"
              >
                <span className="block h-1.5 w-10 rounded-full" style={{ backgroundColor: b.accent }} aria-hidden="true" />
                <span className="mt-3 block font-semibold text-slate-900 group-hover:text-indigo-700">{b.name}</span>
                <span className="mt-1 block text-sm text-slate-500">{b.description}</span>
                <span className="mt-3 block text-xs text-slate-400">
                  {counts.todo} to do · {counts.doing} in progress · {counts.done} done
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-14 text-sm font-semibold uppercase tracking-wide text-slate-500">How it works</h2>
      <ul className="mt-3 grid gap-4 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <li key={f.title} className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-medium text-slate-900">{f.title}</h3>
            <p className="mt-1 text-sm text-slate-600">{f.body}</p>
          </li>
        ))}
      </ul>

      <footer className="mt-14 border-t border-slate-200 pt-5 text-sm text-slate-500">
        Built by Alfin Jaison ·{" "}
        <a className="text-indigo-600 hover:underline" href="https://github.com/AlfinJaison/syncboard">
          Source on GitHub
        </a>
      </footer>
    </main>
  );
}
