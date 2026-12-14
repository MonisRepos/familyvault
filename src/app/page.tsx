import Link from "next/link";
import { redirect } from "next/navigation";
import { FileLock2, Share2, Users, Smartphone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/logo";

export default async function Landing() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/home");

  const features = [
    { icon: FileLock2, title: "Private by default", text: "Only you see your documents until you choose to share." },
    { icon: Share2, title: "Share on your terms", text: "Share one document, a whole category, or with the entire family." },
    { icon: Users, title: "For the whole family", text: "Manage papers for children and elders who don't use the app." },
    { icon: Smartphone, title: "Works everywhere", text: "Phone, tablet or laptop. Install it on your home screen." },
  ];

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 py-6 sm:px-6">
      <header className="flex items-center justify-between">
        <Logo />
        <Link href="/login" className="btn-secondary">Sign in</Link>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center py-12 text-center sm:py-20">
        <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-gray-900 sm:text-5xl">
          Every family document, there when you need it.
        </h1>
        <p className="mt-4 max-w-xl text-base text-gray-600 sm:text-lg">
          Aadhaar, passports, marksheets, medical reports, insurance. Store your own, and
          get to your family&apos;s with their permission, from any device.
        </p>
        <Link href="/login" className="btn-primary mt-8 px-6 text-base">
          Get started free
        </Link>
      </section>

      <section className="grid gap-3 pb-8 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card p-5">
            <Icon className="size-6 text-brand-600" aria-hidden />
            <h2 className="mt-3 font-semibold text-gray-900">{title}</h2>
            <p className="mt-1 text-sm text-gray-600">{text}</p>
          </div>
        ))}
      </section>

      <footer className="py-4 text-center text-xs text-gray-500">
        <Link href="/privacy" className="underline">Privacy</Link>
      </footer>
    </main>
  );
}
