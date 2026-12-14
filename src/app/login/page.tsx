import { Suspense } from "react";
import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-4 py-6">
      <Logo />
      <div className="flex flex-1 flex-col justify-center py-10">
        <h1 className="page-title">Sign in or create an account</h1>
        <p className="mt-1 text-sm text-gray-600">We&apos;ll email you a 6-digit code. No password needed.</p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
