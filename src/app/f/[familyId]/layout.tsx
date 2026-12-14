import Link from "next/link";
import { ChevronDown, Check, Plus, UserCircle } from "lucide-react";
import { getFamilyContext, getMyMemberships } from "@/lib/data";
import { Logo } from "@/components/logo";
import { SideNav, BottomNav } from "./nav";
import { RememberFamily } from "./remember-family";

export default async function FamilyLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ familyId: string }>;
}) {
  const { familyId } = await params;
  const { family, me } = await getFamilyContext(familyId);
  const memberships = await getMyMemberships();

  return (
    <div className="min-h-dvh md:flex">
      <RememberFamily familyId={familyId} />

      {/* Sidebar: tablets and up */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-gray-200 bg-white p-4 md:flex">
        <Logo href="/home" />
        <div className="mt-6">
          <FamilySwitcher current={family.name} familyId={familyId} memberships={memberships} />
        </div>
        <SideNav familyId={familyId} />
        <div className="mt-auto space-y-1 border-t border-gray-100 pt-3">
          <Link href="/account" className="btn-ghost w-full justify-start">
            <UserCircle className="size-5" aria-hidden /> {me.display_name}
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar: phones */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-gray-200 bg-white/95 px-4 py-2 backdrop-blur md:hidden">
          <FamilySwitcher current={family.name} familyId={familyId} memberships={memberships} compact />
          <Link href="/account" className="btn-ghost px-2" aria-label="Your account">
            <UserCircle className="size-6" aria-hidden />
          </Link>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-28 sm:px-6 md:pb-10">
          {children}
        </main>
      </div>

      <BottomNav familyId={familyId} />
    </div>
  );
}

function FamilySwitcher({
  current,
  familyId,
  memberships,
  compact,
}: {
  current: string;
  familyId: string;
  memberships: Awaited<ReturnType<typeof getMyMemberships>>;
  compact?: boolean;
}) {
  return (
    <details className="group relative min-w-0">
      <summary
        className={`flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 font-semibold text-gray-900 hover:bg-gray-100 [&::-webkit-details-marker]:hidden ${compact ? "max-w-[70vw]" : "w-full border border-gray-200"}`}
      >
        <span className="truncate">{current}</span>
        <ChevronDown className="size-4 shrink-0 text-gray-500 transition group-open:rotate-180" aria-hidden />
      </summary>
      <div className="absolute left-0 z-30 mt-1 w-64 rounded-xl border border-gray-200 bg-white p-1 shadow-lg">
        <p className="px-3 py-2 text-xs font-medium tracking-wide text-gray-500 uppercase">Your families</p>
        {memberships.map((m) => (
          <Link
            key={m.family_id}
            href={`/f/${m.family_id}`}
            className="flex min-h-11 items-center justify-between rounded-lg px-3 text-sm hover:bg-gray-100"
          >
            <span className="truncate">{m.families.name}</span>
            {m.family_id === familyId && <Check className="size-4 text-brand-600" aria-label="Current" />}
          </Link>
        ))}
        <Link
          href="/onboarding"
          className="mt-1 flex min-h-11 items-center gap-2 rounded-lg border-t border-gray-100 px-3 text-sm text-brand-700 hover:bg-gray-100"
        >
          <Plus className="size-4" aria-hidden /> Create or join a family
        </Link>
      </div>
    </details>
  );
}
