import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBoard, getBoards } from "@/data/boards";
import { BoardRoom } from "@/components/BoardRoom";

// Server Component: resolves the board template at build time and hands it to the
// client-side room, which takes over with the live shared document.

export const dynamicParams = false;

export function generateStaticParams() {
  return getBoards().map((b) => ({ boardId: b.id }));
}

export async function generateMetadata({ params }: PageProps<"/b/[boardId]">): Promise<Metadata> {
  const { boardId } = await params;
  const board = getBoard(boardId);
  return board ? { title: board.name, description: board.description } : {};
}

export default async function BoardPage({ params }: PageProps<"/b/[boardId]">) {
  const { boardId } = await params;
  const board = getBoard(boardId);
  if (!board) notFound();

  return (
    <BoardRoom
      key={board.id}
      boardId={board.id}
      name={board.name}
      description={board.description}
      accent={board.accent}
      seed={board.tasks}
    />
  );
}
