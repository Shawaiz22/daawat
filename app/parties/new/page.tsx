import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { NewPartyForm } from "@/components/new-party-form";

export const metadata: Metadata = {
  title: "Host a party",
  description: "Create a private party with a custom theme and WhatsApp invite link.",
  robots: { index: false, follow: false },
};

async function NewPartyGuard() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/");
  }
  return <NewPartyForm />;
}

export default function NewPartyPage() {
  return (
    <div className="min-h-full flex-1 bg-[#fbf7ef] px-4 py-6 text-emerald-950">
      <div className="mx-auto w-full max-w-md">
        <header className="mb-5">
          <Link
            href="/parties"
            className="text-xs font-medium text-emerald-900/70 hover:text-emerald-950"
          >
            ← My parties
          </Link>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight">
            Host a party
          </h1>
        </header>

        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-2xl bg-emerald-900/10" />
          }
        >
          <NewPartyGuard />
        </Suspense>
      </div>
    </div>
  );
}
