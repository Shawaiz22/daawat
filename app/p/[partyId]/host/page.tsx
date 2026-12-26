import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getHostConsoleData } from "@/lib/parties";
import { HostConsole } from "@/components/host-console";

export const metadata: Metadata = {
  title: "Host console",
  description: "Manage invite link, guest requests, and door check-in.",
  robots: { index: false, follow: false },
};

async function HostConsoleGuard({
  params,
}: {
  params: Promise<{ partyId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/");
  }

  const { partyId } = await params;
  const data = await getHostConsoleData(partyId, session.user.id);

  if (!data) {
    return (
      <div className="mx-auto w-full max-w-sm rounded-3xl border border-emerald-900/10 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-emerald-950">Host only</h1>
        <p className="mt-2 text-sm text-emerald-900/75">
          Only the host of this party can open the host console.
        </p>
        <Link
          href="/parties"
          className="mt-5 inline-block rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-amber-50"
        >
          Back to my parties
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-5">
      <header className="flex items-center justify-between">
        <div>
          <Link
            href={`/p/${data.party.id}`}
            className="text-xs font-medium text-emerald-900/75 hover:text-emerald-950"
          >
            ← Party room
          </Link>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight">
            Host console
          </h1>
        </div>
        <Link
          href="/parties"
          className="text-xs font-semibold text-emerald-900/80 hover:text-emerald-950"
        >
          My parties
        </Link>
      </header>

      <HostConsole initialParty={data.party} initialMembers={data.members} />
    </div>
  );
}

export default function HostConsolePage({
  params,
}: {
  params: Promise<{ partyId: string }>;
}) {
  return (
    <div className="min-h-full flex-1 bg-[#fbf7ef] px-4 py-6 text-emerald-950">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-md space-y-4">
            <div className="h-44 animate-pulse rounded-3xl bg-emerald-900/10" />
            <div className="h-44 animate-pulse rounded-3xl bg-emerald-900/10" />
          </div>
        }
      >
        <HostConsoleGuard params={params} />
      </Suspense>
    </div>
  );
}
