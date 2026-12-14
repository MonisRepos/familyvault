"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, Upload, Users, Share2, Settings } from "lucide-react";

function items(familyId: string) {
  const base = `/f/${familyId}`;
  return [
    { href: base, label: "Documents", icon: FileText, match: [base, `${base}/d`] },
    { href: `${base}/upload`, label: "Upload", icon: Upload, match: [`${base}/upload`] },
    { href: `${base}/members`, label: "Members", icon: Users, match: [`${base}/members`] },
    { href: `${base}/sharing`, label: "Sharing", icon: Share2, match: [`${base}/sharing`] },
    { href: `${base}/settings`, label: "Settings", icon: Settings, match: [`${base}/settings`] },
  ];
}

function isActive(path: string, match: string[], base: string) {
  return match.some((m) => (m === base ? path === base : path.startsWith(m)));
}

export function SideNav({ familyId }: { familyId: string }) {
  const path = usePathname();
  const base = `/f/${familyId}`;
  return (
    <nav className="mt-4 space-y-1" aria-label="Main">
      {items(familyId).map(({ href, label, icon: Icon, match }) => {
        const active = isActive(path, match, base);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium ${
              active ? "bg-brand-50 text-brand-700" : "text-gray-700 hover:bg-gray-100"
            }`}
          >
            <Icon className="size-5" aria-hidden /> {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ familyId }: { familyId: string }) {
  const path = usePathname();
  const base = `/f/${familyId}`;
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {items(familyId).map(({ href, label, icon: Icon, match }) => {
        const active = isActive(path, match, base);
        const upload = label === "Upload";
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              active ? "text-brand-700" : "text-gray-600"
            }`}
          >
            <span
              className={
                upload
                  ? "grid size-9 place-items-center rounded-full bg-brand-600 text-white"
                  : "grid size-6 place-items-center"
              }
            >
              <Icon className={upload ? "size-5" : "size-6"} aria-hidden />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
