import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-24 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">Board not found</h1>
      <p className="mt-2 text-slate-600">That board doesn&apos;t exist.</p>
      <Link href="/" className="mt-6 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
        Back to boards
      </Link>
    </main>
  );
}
