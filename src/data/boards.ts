import type { SeedTask } from "@/lib/board";

export interface BoardTemplate {
  id: string;
  name: string;
  description: string;
  accent: string;
  tasks: SeedTask[];
}

/**
 * Board templates. Read only by Server Components: the home page lists them
 * and each board route is prerendered from them at build time.
 */
const BOARDS: BoardTemplate[] = [
  {
    id: "product-launch",
    name: "Product launch",
    description: "Ship the v2 launch: site, docs, announcement and support.",
    accent: "#6366f1",
    tasks: [
      { id: "pl-1", title: "Write launch announcement", column: "todo" },
      { id: "pl-2", title: "Record a 60-second demo video", column: "todo" },
      { id: "pl-3", title: "Prepare support FAQ", column: "todo" },
      { id: "pl-4", title: "Update pricing page", column: "doing" },
      { id: "pl-5", title: "Final QA on onboarding flow", column: "doing" },
      { id: "pl-6", title: "Lock the launch date", column: "done" },
      { id: "pl-7", title: "Draft press list", column: "done" },
    ],
  },
  {
    id: "sprint-24",
    name: "Sprint 24",
    description: "Two-week engineering sprint for the editor team.",
    accent: "#0ea5e9",
    tasks: [
      { id: "sp-1", title: "Keyboard shortcuts for the editor", column: "todo" },
      { id: "sp-2", title: "Fix cursor jump on paste", column: "todo" },
      { id: "sp-3", title: "Offline mode: queue edits in IndexedDB", column: "doing" },
      { id: "sp-4", title: "Presence avatars in the header", column: "doing" },
      { id: "sp-5", title: "Split bundle for the mind-map view", column: "done" },
    ],
  },
  {
    id: "team-offsite",
    name: "Team offsite",
    description: "Plan a three-day offsite for twelve people.",
    accent: "#10b981",
    tasks: [
      { id: "to-1", title: "Shortlist three venues", column: "todo" },
      { id: "to-2", title: "Collect dietary requirements", column: "todo" },
      { id: "to-3", title: "Draft the agenda", column: "doing" },
      { id: "to-4", title: "Confirm budget with finance", column: "done" },
    ],
  },
];

export function getBoards(): BoardTemplate[] {
  return BOARDS;
}

export function getBoard(id: string): BoardTemplate | undefined {
  return BOARDS.find((b) => b.id === id);
}
