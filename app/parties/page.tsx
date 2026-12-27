import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar, Plus, QrCode, Sparkles } from "lucide-react";
import { auth } from "@/auth";
import { getUserParties, type PartyListItem } from "@/lib/parties";
import { getTheme } from "@/lib/themes";
import { FormattedDate } from "@/components/formatted-date";
import { CountdownTimer } from "@/components/countdown-timer";

export const metadata: Metadata = {
  title: "My parties",
  description: "Parties you are hosting or attending on Daawat.",
  robots: { index: false, follow: false },
};

function StatusBadge({ party }: { party: PartyListItem }) {
  if (party.role === "host") {
    return (
      <span className="rounded-full bg-emerald-900/10 px-2.5 py-0.5 text-xs font-medium text-emerald-900">
        Host
      </span>
    );
  }

  const styles: Record<PartyListItem["status"], string> = {
    approved: "bg-emerald-100 text-emerald-900",
    requested: "bg-amber-100 text-amber-900",
    rejected: "bg-rose-100 text-rose-900",
    removed: "bg-zinc-200 text-zinc-700",
  };

  const labels: Record<PartyListItem["status"], string> = {
    approved: "Approved",
    requested: "Pending",
    rejected: "Declined",
    removed: "Removed",
  };

  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[party.status]}`}>
      {labels[party.status]}
    </span>
  );
}

function PartyCard({ party }: { party: PartyListItem }) {
  const theme = getTheme(party.themeId);
  const canOpenRoom = party.role === "host" || party.status === "approved";
  const href = canOpenRoom ? `/p/${party.id}` : `/join/${party.inviteCode}`;

  return (
    <div className="rounded-3xl border border-emerald-900/10 bg-white p-4 shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-emerald-900/20 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10 shadow-2xs"
              style={{ backgroundColor: theme.bg }}
              aria-hidden="true"
            />
            <h3 className="truncate text-base font-bold text-emerald-950">
              {party.name}
            </h3>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-900/70">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <FormattedDate iso={party.startsAt} />
          </p>
          {party.venue ? (
            <p className="mt-1 truncate text-xs text-emerald-900/70">
              {party.venue}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <StatusBadge party={party} />
          {party.calledOffAt ? (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-900">
              Called off
            </span>
          ) : (
            <CountdownTimer targetIso={party.startsAt} variant="pill" />
          )}
        </div>
      </div>

      <div className="mt-3.5 flex items-center gap-2">
        <Link
          href={href}
          className="flex-1 rounded-xl bg-emerald-900 px-3 py-2.5 text-center text-xs font-semibold text-amber-50 transition hover:bg-emerald-800 active:scale-[0.98]"
        >
          {canOpenRoom ? "Open party" : "View status"}
        </Link>
        {canOpenRoom ? (
          <Link
            href={`/p/${party.id}/pass`}
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-900/15 px-3 py-2.5 text-xs font-semibold text-emerald-950 transition hover:bg-emerald-950/5 active:scale-[0.98]"
          >
            <QrCode className="h-3.5 w-3.5" />
            Pass
          </Link>
        ) : null}
        {party.role === "host" ? (
          <Link
            href={`/p/${party.id}/host`}
            className="rounded-xl border border-emerald-900/15 px-3 py-2.5 text-xs font-semibold text-emerald-950 transition hover:bg-emerald-950/5 active:scale-[0.98]"
          >
            Manage
          </Link>
        ) : null}
      </div>
    </div>
  );
}

async function PartiesContent() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/");
  }

  const { hosting, attending } = await getUserParties(session.user.id);

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-emerald-900/70">
            Hosting ({hosting.length})
          </h2>
        </div>
        {hosting.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-900/20 bg-white/60 p-5 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-amber-600" />
            <p className="mt-2 text-sm font-medium text-emerald-950">
              No parties hosted yet
            </p>
            <p className="mt-1 text-xs text-emerald-900/70">
              Create your first Daawat and share the invite link on WhatsApp.
            </p>
            <Link
              href="/parties/new"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-amber-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Host a party
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {hosting.map((party) => (
              <PartyCard key={party.id} party={party} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-emerald-900/70">
          Attending ({attending.length})
        </h2>
        {attending.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-900/20 bg-white/60 p-5 text-center">
            <p className="text-sm text-emerald-900/75">
              Parties you join from an invite link will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {attending.map((party) => (
              <PartyCard key={party.id} party={party} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function PartiesPage() {
  return (
    <div className="min-h-full flex-1 bg-[#fbf7ef] px-4 py-6 text-emerald-950">
      <div className="mx-auto w-full max-w-md">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <Link
              href="/"
              className="text-xs font-medium text-emerald-900/70 hover:text-emerald-950"
            >
              ← Daawat
            </Link>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight">
              My parties
            </h1>
          </div>
          <Link
            href="/parties/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-3.5 py-2 text-xs font-semibold text-amber-50 shadow-sm transition hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            New
          </Link>
        </header>

        <Suspense
          fallback={
            <div className="space-y-3">
              <div className="h-28 animate-pulse rounded-2xl bg-emerald-900/10" />
              <div className="h-28 animate-pulse rounded-2xl bg-emerald-900/10" />
            </div>
          }
        >
          <PartiesContent />
        </Suspense>
      </div>
    </div>
  );
}
