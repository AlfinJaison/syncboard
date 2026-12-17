import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { IndexeddbPersistence } from "y-indexeddb";
import {
  LOCAL_ORIGIN,
  addTask,
  deleteTask,
  isSeeded,
  moveTask,
  readTasks,
  renameTask,
  seedBoard,
  tasksMap,
  type ColumnId,
  type SeedTask,
  type Task,
} from "./board";
import { getOrCreateUser, type Peer, type PresenceState, type PresenceUser } from "./presence";

/**
 * live:       connected to the sync server, edits reach everyone
 * connecting: a sync server is configured but not reachable yet
 * local:      no server configured; tabs of this browser sync over BroadcastChannel
 */
export type ConnectionStatus = "connecting" | "live" | "local";

export interface BoardSnapshot {
  /** False until the board has its tasks (stored, synced or seeded); until then `tasks` is the template preview. */
  ready: boolean;
  tasks: Task[];
  peers: Peer[];
  me: PresenceUser | null;
  status: ConnectionStatus;
  canUndo: boolean;
  canRedo: boolean;
}

const SYNC_URL = process.env.NEXT_PUBLIC_SYNC_URL ?? "";

/** Wait this long for other tabs or the server before writing the template ourselves. */
const SEED_GRACE_MS = 400;
const SERVER_FALLBACK_MS = 2500;

function previewTasks(seed: SeedTask[]): Task[] {
  const counters: Record<ColumnId, number> = { todo: 0, doing: 0, done: 0 };
  return seed.map((s) => ({ ...s, order: ++counters[s.column], createdAt: 0 }));
}

function isPresence(value: unknown): value is PresenceState {
  const v = value as PresenceState | undefined;
  return !!v && typeof v.user?.name === "string" && typeof v.user?.color === "string";
}

/**
 * Owns one board's Y.Doc and its providers. React reads it through
 * useSyncExternalStore; the constructor has no side effects, and
 * connect()/disconnect() can run more than once (React Strict Mode does).
 */
export class BoardStore {
  readonly doc = new Y.Doc();
  private readonly room: string;
  private readonly seed: SeedTask[];
  private snapshot: BoardSnapshot;
  private readonly listeners = new Set<() => void>();
  private teardown: (() => void) | null = null;
  private provider: WebsocketProvider | null = null;
  private undoManager: Y.UndoManager | null = null;

  constructor(boardId: string, seed: SeedTask[]) {
    this.room = `syncboard-${boardId}`;
    this.seed = seed;
    this.snapshot = {
      ready: false,
      tasks: previewTasks(seed),
      peers: [],
      me: null,
      status: SYNC_URL ? "connecting" : "local",
      canUndo: false,
      canRedo: false,
    };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): BoardSnapshot => this.snapshot;

  private update(patch: Partial<BoardSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((l) => l());
  }

  connect(): void {
    if (this.teardown) return;
    const { doc } = this;
    const user = getOrCreateUser();
    const persistence = new IndexeddbPersistence(this.room, doc);
    const provider = new WebsocketProvider(SYNC_URL || "ws://localhost", this.room, doc, { connect: false });
    const awareness = provider.awareness;
    const undo = new Y.UndoManager(tasksMap(doc), { trackedOrigins: new Set([LOCAL_ORIGIN]), captureTimeout: 400 });
    this.provider = provider;
    this.undoManager = undo;

    const timers: ReturnType<typeof setTimeout>[] = [];
    const seedIfEmpty = () => {
      if (!isSeeded(doc)) seedBoard(doc, this.seed);
    };

    // Stay on the template preview until the board has its tasks (from storage, another
    // client, or our own seeding), so a first visit never flashes an empty board.
    let loaded = false;
    const meta = doc.getMap("meta");
    const markReadyIfSeeded = () => {
      if (loaded && isSeeded(doc) && !this.snapshot.ready) this.update({ ready: true, tasks: readTasks(doc) });
    };
    const onTasks = () => {
      if (this.snapshot.ready) this.update({ tasks: readTasks(doc) });
    };
    const onUndoStack = () => this.update({ canUndo: undo.canUndo(), canRedo: undo.canRedo() });
    const onAwareness = () => {
      // A reloaded tab keeps its identity but gets a new Yjs client id, and the old
      // client lingers until awareness times out (~30s). Key peers by identity so
      // that person shows once, and never show this tab's own previous client.
      const meKey = `${user.name}|${user.color}`;
      const byIdentity = new Map<string, Peer>();
      awareness.getStates().forEach((state, clientId) => {
        if (clientId === doc.clientID || !isPresence(state)) return;
        const key = `${state.user.name}|${state.user.color}`;
        if (key === meKey) return;
        const seen = byIdentity.get(key);
        if (!seen || clientId > seen.clientId) byIdentity.set(key, { ...state, clientId });
      });
      const peers = [...byIdentity.values()].sort((a, b) => a.user.name.localeCompare(b.user.name));
      this.update({ peers });
    };
    const onStatus = ({ status }: { status: string }) => {
      if (status === "connected") this.update({ status: "live" });
      else this.update({ status: "connecting" });
    };
    const onSync = (synced: boolean) => {
      if (synced) seedIfEmpty();
    };

    tasksMap(doc).observeDeep(onTasks);
    meta.observe(markReadyIfSeeded);
    undo.on("stack-item-added", onUndoStack);
    undo.on("stack-item-popped", onUndoStack);
    undo.on("stack-cleared", onUndoStack);
    awareness.on("change", onAwareness);
    provider.on("status", onStatus);
    provider.on("sync", onSync);

    awareness.setLocalState({ user, cursor: null, dragging: null } satisfies PresenceState);
    if (SYNC_URL) provider.connect();
    else provider.connectBc();

    persistence.whenSynced.then(() => {
      loaded = true;
      this.update({ me: user });
      markReadyIfSeeded();
      // Give other tabs (or the server) a moment to hand us the board before seeding it ourselves.
      timers.push(setTimeout(seedIfEmpty, SYNC_URL ? SERVER_FALLBACK_MS : SEED_GRACE_MS));
    });

    this.teardown = () => {
      timers.forEach(clearTimeout);
      tasksMap(doc).unobserveDeep(onTasks);
      meta.unobserve(markReadyIfSeeded);
      awareness.off("change", onAwareness);
      provider.off("status", onStatus);
      provider.off("sync", onSync);
      undo.destroy();
      provider.destroy();
      persistence.destroy();
      this.provider = null;
      this.undoManager = null;
    };
  }

  disconnect(): void {
    this.teardown?.();
    this.teardown = null;
  }

  // ---- edits ----
  add = (column: ColumnId, title: string) => addTask(this.doc, column, title);
  rename = (id: string, title: string) => renameTask(this.doc, id, title);
  remove = (id: string) => deleteTask(this.doc, id);
  move = (id: string, column: ColumnId, index: number) => moveTask(this.doc, id, column, index);
  undo = () => this.undoManager?.undo();
  redo = () => this.undoManager?.redo();

  // ---- presence ----
  setCursor = (cursor: { x: number; y: number } | null) =>
    this.provider?.awareness.setLocalStateField("cursor", cursor);
  setDragging = (taskId: string | null) => this.provider?.awareness.setLocalStateField("dragging", taskId);
}
