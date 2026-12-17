import { afterAll, beforeAll, describe, expect, it } from "vitest";
import http from "node:http";
import type { AddressInfo } from "node:net";
import WebSocket, { WebSocketServer } from "ws";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
// The same handler the `npm run sync` server uses.
import { setupWSConnection } from "@y/websocket-server/utils";
import { addTask, groupByColumn, moveTask, readTasks, seedBoard } from "./board";

/**
 * End-to-end check through the real sync server: two clients on one board must
 * see each other's edits. (Guards against a server whose Yjs version can't read
 * the client's updates: presence still works in that case, so it is easy to miss.)
 */

let server: http.Server;
let wss: WebSocketServer;
let url = "";

beforeAll(async () => {
  server = http.createServer();
  wss = new WebSocketServer({ server });
  wss.on("connection", (conn, req) => setupWSConnection(conn, req));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  wss.clients.forEach((c) => c.terminate());
  await new Promise((resolve) => server.close(resolve));
});

function client(room: string) {
  const doc = new Y.Doc();
  const provider = new WebsocketProvider(url, room, doc, {
    WebSocketPolyfill: WebSocket as unknown as typeof globalThis.WebSocket,
    disableBc: true,
  });
  const synced = new Promise<void>((resolve) => {
    if (provider.synced) resolve();
    else provider.once("sync", () => resolve());
  });
  return { doc, provider, synced };
}

async function eventually(check: () => boolean, ms = 3000) {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > ms) throw new Error("timed out waiting for sync");
    await new Promise((r) => setTimeout(r, 20));
  }
}

describe("sync server", () => {
  it("relays board edits between two clients in both directions", async () => {
    const a = client("room-1");
    const b = client("room-1");
    await Promise.all([a.synced, b.synced]);

    seedBoard(a.doc, [{ id: "t1", title: "First", column: "todo" }]);
    await eventually(() => readTasks(b.doc).length === 1);

    moveTask(a.doc, "t1", "done", 0);
    addTask(b.doc, "doing", "From B");
    await eventually(
      () =>
        groupByColumn(readTasks(b.doc)).done.length === 1 &&
        groupByColumn(readTasks(a.doc)).doing.some((t) => t.title === "From B"),
    );
    expect(readTasks(a.doc)).toEqual(readTasks(b.doc));

    a.provider.destroy();
    b.provider.destroy();
  });

  it("shares presence (awareness) between clients", async () => {
    const a = client("room-2");
    const b = client("room-2");
    await Promise.all([a.synced, b.synced]);

    a.provider.awareness.setLocalStateField("user", { name: "Ada", color: "#000" });
    await eventually(() =>
      [...b.provider.awareness.getStates().values()].some((s) => s.user?.name === "Ada"),
    );

    a.provider.destroy();
    b.provider.destroy();
  });
});
