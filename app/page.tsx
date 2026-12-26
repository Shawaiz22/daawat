import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  Calendar,
  MapPin,
  Plus,
  QrCode,
  Sparkles,
  Utensils,
} from "lucide-react";
import { auth, signIn, signOut } from "@/auth";
import { getUserParties, type PartyListItem } from "@/lib/parties";
import { getTheme } from "@/lib/themes";
import { ThemeSurface } from "@/components/theme-surface";
import { FormattedDate } from "@/components/formatted-date";
import { CountdownTimer } from "@/components/countdown-timer";

function getRoleStatusLabel(party: PartyListItem): string {
  if (party.role === "host") return "Hosting";
  if (party.status === "approved") return "Attending";
  if (party.status === "requested") return "Pending approval";
  if (party.status === "rejected") return "Declined";
  return "Removed";
}

function UpcomingPartyRow({ party }: { party: PartyListItem }) {
  const theme = getTheme(party.themeId);
  const canOpen = party.role === "host" || party.status === "approved";
  const href = canOpen ? `/p/${party.id}` : `/join/${party.inviteCode}`;

  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-white p-3.5 shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-emerald-900/25 hover:shadow-md active:scale-[0.99]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold shadow-xs"
          style={{ backgroundColor: theme.bg, color: theme.fg }}
        >
          {party.name[0]?.toUpperCase() || "D"}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-emerald-950">
            {party.name}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-emerald-900/70">
            <span>{getRoleStatusLabel(party)}</span>
            <span>·</span>
            <FormattedDate iso={party.startsAt} />
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <CountdownTimer targetIso={party.startsAt} variant="pill" />
        <ArrowRight className="h-4 w-4 text-emerald-900/40 transition group-hover:translate-x-0.5 group-hover:text-emerald-950" />
      </div>
    </Link>
  );
}

async function HomeContent() {
  await connection();

  let session = null;
  let authError: string | null = null;

  try {
    session = await auth();
  } catch (err) {
    authError =
      err instanceof Error ? err.message : "Auth configuration is incomplete.";
  }

  if (authError) {
    return (
      <div className="mx-auto w-full max-w-sm rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">Sign-in is not configured yet.</p>
        <p className="mt-1 text-amber-800">
          Add <code className="font-mono text-xs">MONGODB_URI</code>,{" "}
          <code className="font-mono text-xs">AUTH_SECRET</code>,{" "}
          <code className="font-mono text-xs">AUTH_GOOGLE_ID</code>, and{" "}
          <code className="font-mono text-xs">AUTH_GOOGLE_SECRET</code> to
          enable Google sign-in.
        </p>
      </div>
    );
  }

  if (!session?.user?.id) {
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col items-center text-center">
        <ThemeSurface
          themeId="mehfil"
          patternId="jaali"
          className="w-full rounded-3xl p-7 shadow-lg"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4a64a] px-3 py-1 text-xs font-bold tracking-wide text-[#10261d]">
            <Sparkles className="h-3.5 w-3.5" />
            Private Gatherings
          </span>

          <h1 className="mt-4 text-4xl font-extrabold tracking-tight">
            Daawat
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#d9e3dc]">
            Host a private party, invite guests with a WhatsApp link, coordinate
            dishes, check in with a QR pass, and keep the photos.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2 text-left">
            <div className="rounded-2xl bg-white/10 p-2.5">
              <Utensils className="h-4 w-4 text-[#d4a64a]" />
              <p className="mt-1.5 text-[11px] font-semibold">Dish board</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-2.5">
              <QrCode className="h-4 w-4 text-[#d4a64a]" />
              <p className="mt-1.5 text-[11px] font-semibold">QR pass</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-2.5">
              <Sparkles className="h-4 w-4 text-[#d4a64a]" />
              <p className="mt-1.5 text-[11px] font-semibold">Share card</p>
            </div>
          </div>
        </ThemeSurface>

        <form
          className="mt-5 w-full"
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/" });
          }}
        >
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-emerald-900 px-5 py-4 text-base font-semibold text-amber-50 shadow-md transition duration-150 hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-lg active:scale-[0.98]"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            Sign in with Google
          </button>
        </form>
      </div>
    );
  }

  const { hosting, attending, upcoming } = await getUserParties(session.user.id);
  const nextParty = upcoming[0] || null;
  const otherUpcoming = upcoming.slice(1, 5);
  const firstName = (session.user.name || "Friend").split(" ")[0];
  const nextTheme = nextParty ? getTheme(nextParty.themeId) : null;
  const canOpenNext =
    nextParty && (nextParty.role === "host" || nextParty.status === "approved");

  return (
    <div className="mx-auto w-full max-w-md space-y-5">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {session.user.image ? (
            <img
              src={session.user.image}
              alt={session.user.name || "Profile"}
              referrerPolicy="no-referrer"
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-amber-400/60"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-900 text-sm font-bold text-amber-50">
              {firstName[0]?.toUpperCase() || "D"}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-medium text-emerald-900/65">Daawat</p>
            <h1 className="truncate text-lg font-bold tracking-tight text-emerald-950">
              Hey, {firstName}
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/parties/new"
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-900 px-3 py-2 text-xs font-semibold text-amber-50 shadow-xs transition hover:bg-emerald-800 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            Host
          </Link>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="cursor-pointer rounded-xl border border-emerald-900/15 bg-white px-3 py-2 text-xs font-medium text-emerald-900/80 transition hover:bg-emerald-950/5 hover:text-emerald-950"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>

      {/* Next Upcoming Party with Live Countdown */}
      {nextParty && nextTheme ? (
        <ThemeSurface
          themeId={nextParty.themeId}
          patternId={nextParty.patternId}
          className="rounded-3xl p-5 shadow-lg"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
              style={{
                backgroundColor: nextTheme.accent,
                color: nextTheme.accentFg,
              }}
            >
              <Sparkles className="h-3 w-3" />
              Next up · {getRoleStatusLabel(nextParty)}
            </span>
          </div>

          <h2 className="mt-3 text-2xl font-extrabold leading-snug">
            {nextParty.name}
          </h2>

          <div
            className="mt-2 space-y-1 text-xs"
            style={{ color: nextTheme.mutedFg }}
          >
            <p className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <FormattedDate iso={nextParty.startsAt} />
            </p>
            {nextParty.venue ? (
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{nextParty.venue}</span>
              </p>
            ) : null}
          </div>

          <div className="mt-4">
            <CountdownTimer
              targetIso={nextParty.startsAt}
              accentBg={nextTheme.accent}
              accentFg={nextTheme.accentFg}
              surfaceBg="rgba(255, 255, 255, 0.14)"
              surfaceFg={nextTheme.fg}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={
                canOpenNext
                  ? `/p/${nextParty.id}`
                  : `/join/${nextParty.inviteCode}`
              }
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition hover:opacity-95 active:scale-[0.98]"
              style={{
                backgroundColor: nextTheme.accent,
                color: nextTheme.accentFg,
              }}
            >
              {canOpenNext ? "Open party room" : "View request status"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            {canOpenNext ? (
              <Link
                href={`/p/${nextParty.id}/pass`}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition hover:opacity-90 active:scale-[0.98]"
                style={{
                  backgroundColor: nextTheme.surface,
                  color: nextTheme.surfaceFg,
                }}
              >
                <QrCode className="h-3.5 w-3.5" />
                Pass
              </Link>
            ) : null}

            {nextParty.role === "host" ? (
              <Link
                href={`/p/${nextParty.id}/host`}
                className="inline-flex items-center justify-center rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition hover:bg-white/10"
                style={{ borderColor: nextTheme.border, color: nextTheme.fg }}
              >
                Manage
              </Link>
            ) : null}
          </div>
        </ThemeSurface>
      ) : (
        <div className="rounded-3xl border border-dashed border-emerald-900/20 bg-white/80 p-6 text-center shadow-xs">
          <Sparkles className="mx-auto h-7 w-7 text-amber-600" />
          <h2 className="mt-2 text-base font-bold text-emerald-950">
            No upcoming parties yet
          </h2>
          <p className="mt-1 text-xs text-emerald-900/70">
            Start a Daawat and invite your friends or family on WhatsApp.
          </p>
          <Link
            href="/parties/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2.5 text-xs font-semibold text-amber-50 transition hover:bg-emerald-800 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Host a party
          </Link>
        </div>
      )}

      {/* Other Upcoming Parties */}
      {otherUpcoming.length > 0 ? (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-emerald-900/70">
              More upcoming ({otherUpcoming.length})
            </h3>
            <Link
              href="/parties"
              className="text-xs font-semibold text-emerald-900 hover:underline"
            >
              See all
            </Link>
          </div>
          <div className="space-y-2.5">
            {otherUpcoming.map((party) => (
              <UpcomingPartyRow key={party.id} party={party} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Quick Navigation */}
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          href="/parties"
          className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-900/15 bg-white px-4 py-3 text-xs font-semibold text-emerald-950 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-900/30 hover:shadow-sm active:scale-[0.98]"
        >
          All my parties ({hosting.length + attending.length})
        </Link>
        <Link
          href="/parties/new"
          className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-900 px-4 py-3 text-xs font-semibold text-amber-50 shadow-xs transition hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-sm active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          Host a party
        </Link>
      </div>
    </div>
  );
}

function HomeFallback() {
  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <div className="h-12 animate-pulse rounded-2xl bg-emerald-900/10" />
      <div className="h-64 animate-pulse rounded-3xl bg-emerald-900/10" />
      <div className="h-20 animate-pulse rounded-2xl bg-emerald-900/10" />
    </div>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col justify-center bg-[#fbf7ef] px-4 py-6 text-emerald-950">
      <Suspense fallback={<HomeFallback />}>
        <HomeContent />
      </Suspense>
    </div>
  );
}
