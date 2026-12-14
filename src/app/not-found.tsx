import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="page-title">Not found</h1>
      <p className="mt-2 text-sm text-gray-600">
        This page doesn&apos;t exist, or you don&apos;t have permission to see it.
      </p>
      <Link href="/home" className="btn-primary mt-6">Go to FamilyVault</Link>
    </main>
  );
}
