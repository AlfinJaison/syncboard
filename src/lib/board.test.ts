import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  addTask,
  deleteTask,
  groupByColumn,
  isSeeded,
  moveTask,
  orderBetween,
  readTasks,
  renameTask,
  seedBoard,
  type SeedTask,
} from "./board";

const SEED: SeedTask[] = [
  { id: "a", title: "Alpha", column: "todo" },
  { id: "b", title: "Bravo", column: "todo" },
  { id: "c", title: "Charlie", column: "todo" },
  { id: "d", title: "Delta", column: "doing" },
];

function seeded(): Y.Doc {
  const doc = new Y.Doc();
  seedBoard(doc, SEED);
  return doc;
}

function titles(doc: Y.Doc, column: "todo" | "doing" | "done") {
  return groupByColumn(readTasks(doc))[column].map((t) => t.title);
}

/** Exchange full state both ways, as two clients would after reconnecting. */
function sync(a: Y.Doc, b: Y.Doc) {
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a, Y.encodeStateVector(b)));
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b, Y.encodeStateVector(a)));
}

describe("seedBoard", () => {
  it("writes the template once, in order", () => {
    const doc = seeded();
    expect(isSeeded(doc)).toBe(true);
    expect(titles(doc, "todo")).toEqual(["Alpha", "Bravo", "Charlie"]);
    seedBoard(doc, SEED);
    expect(readTasks(doc)).toHaveLength(4);
  });

  it("does not duplicate cards when two clients seed at the same time", () => {
    const a = new Y.Doc();
    const b = new Y.Doc();
    seedBoard(a, SEED);
    seedBoard(b, SEED);
    sync(a, b);
    expect(readTasks(a)).toHaveLength(4);
    expect(readTasks(a)).toEqual(readTasks(b));
  });
});

describe("editing", () => {
  it("adds to the end of a column and ignores blank titles", () => {
    const doc = seeded();
    addTask(doc, "todo", "  Echo  ");
    expect(addTask(doc, "todo", "   ")).toBeNull();
    expect(titles(doc, "todo")).toEqual(["Alpha", "Bravo", "Charlie", "Echo"]);
  });

  it("renames and deletes", () => {
    const doc = seeded();
    renameTask(doc, "a", "Alpha 2");
    deleteTask(doc, "b");
    expect(titles(doc, "todo")).toEqual(["Alpha 2", "Charlie"]);
  });
});

describe("moveTask", () => {
  it("reorders within a column", () => {
    const doc = seeded();
    moveTask(doc, "c", "todo", 0);
    expect(titles(doc, "todo")).toEqual(["Charlie", "Alpha", "Bravo"]);
    moveTask(doc, "c", "todo", 1);
    expect(titles(doc, "todo")).toEqual(["Alpha", "Charlie", "Bravo"]);
  });

  it("moves across columns, including into an empty one", () => {
    const doc = seeded();
    moveTask(doc, "a", "doing", 0);
    moveTask(doc, "b", "done", 0);
    expect(titles(doc, "doing")).toEqual(["Alpha", "Delta"]);
    expect(titles(doc, "done")).toEqual(["Bravo"]);
  });

  it("clamps an index past the end", () => {
    const doc = seeded();
    moveTask(doc, "a", "doing", 99);
    expect(titles(doc, "doing")).toEqual(["Delta", "Alpha"]);
  });
});

describe("concurrent edits", () => {
  it("converges when two people move different cards at the same time", () => {
    const a = seeded();
    const b = new Y.Doc();
    sync(a, b);

    moveTask(a, "a", "done", 0); // person A finishes Alpha
    moveTask(b, "c", "todo", 0); // person B puts Charlie first
    renameTask(b, "d", "Delta (renamed)");
    sync(a, b);

    expect(readTasks(a)).toEqual(readTasks(b));
    expect(titles(a, "todo")).toEqual(["Charlie", "Bravo"]);
    expect(titles(a, "done")).toEqual(["Alpha"]);
    expect(titles(a, "doing")).toEqual(["Delta (renamed)"]);
  });

  it("converges when both move the same card to different places", () => {
    const a = seeded();
    const b = new Y.Doc();
    sync(a, b);

    moveTask(a, "b", "doing", 0);
    moveTask(b, "b", "done", 0);
    sync(a, b);

    expect(readTasks(a)).toEqual(readTasks(b));
    expect(readTasks(a).filter((t) => t.id === "b")).toHaveLength(1);
  });

  it("keeps a card deleted by one person even if the other renamed it", () => {
    const a = seeded();
    const b = new Y.Doc();
    sync(a, b);

    deleteTask(a, "a");
    renameTask(b, "a", "Alpha edited");
    sync(a, b);

    expect(readTasks(a)).toEqual(readTasks(b));
    expect(readTasks(a).some((t) => t.id === "a")).toBe(false);
  });
});

describe("orderBetween", () => {
  it("places between, before and after neighbours", () => {
    expect(orderBetween(1, 2)).toBe(1.5);
    expect(orderBetween(undefined, 1)).toBe(0);
    expect(orderBetween(3, undefined)).toBe(4);
    expect(orderBetween(undefined, undefined)).toBe(1);
  });
});
