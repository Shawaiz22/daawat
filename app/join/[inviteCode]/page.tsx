import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Calendar, Clock, Lock, CheckCircle2, XCircle } from "lucide-react";
import { auth, signIn } from "@/auth";
import { getInvitePreview, getMembershipForUser } from "@/lib/parties";
import { getTheme } from "@/lib/themes";
import { ThemeSurface } from "@/components/theme-surface";
import { FormattedDate } from "@/components/formatted-date";
import { JoinRequestForm } from "@/components/join-request-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ inviteCode: string }>;
}): Promise<Metadata> {
  const { inviteCode } = await params;
  const preview = await getInvitePreview(inviteCode).catch(() => null);

  if (!preview) {
    return {
      title: "Invite not found",
      description: "This Daawat invite link is invalid or has expired.",
    };
  }

  const dateText = new Date(preview.party.startsAt).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const description = `Hosted by ${preview.host.name} · ${dateText}. Tap to request to join on Daawat.`;

  return {
    title: preview.party.name,
    description,
    openGraph: {
      title: `${preview.party.name} — You're invited`,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${preview.party.name} — You're invited`,
      description,
    },
  };
}

async function JoinContent({
  params,
}: {
  params: Promise<{ inviteCode: string }>;
}) {
  const { inviteCode } = await params;
  const preview = await getInvitePreview(inviteCode);

  if (!preview) {
    return (
      <div className="mx-auto w-full max-w-sm rounded-3xl border border-emerald-900/10 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-emerald-950">Invite not found</h1>
        <p className="mt-2 text-sm text-emerald-900/75">
          This invite link may have expired or been replaced by the host.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-amber-50"
        >
          Go home
        </Link>
      </div>
    );
  }

  const session = await auth();
  const theme = getTheme(preview.party.themeId);
  const membership = session?.user?.id
    ? await getMembershipForUser(preview.party.id, session.user.id)
    : null;

  return (
    <div className="mx-auto w-full max-w-md space-y-5">
      <ThemeSurface
        themeId={preview.party.themeId}
        patternId={preview.party.patternId}
        className="rounded-3xl p-6 shadow-md"
      >
        <span
          className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
          style={{ backgroundColor: theme.accent, color: theme.accentFg }}
        >
          You&apos;re invited
        </span>

        <h1 className="mt-3 text-2xl font-bold leading-snug">
          {preview.party.name}
        </h1>

        <p className="mt-2 flex items-center gap-1.5 text-sm" style={{ color: theme.mutedFg }}>
          <Calendar className="h-4 w-4 shrink-0" />
          <FormattedDate iso={preview.party.startsAt} />
        </p>

        <div className="mt-4 flex items-center gap-2.5">
          {preview.host.image ? (
            <img
              src={preview.host.image}
              alt={preview.host.name}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full object-cover"
            />
          ) : (
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
              style={{ backgroundColor: theme.accent, color: theme.accentFg }}
            >
              {preview.host.name[0]?.toUpperCase() || "H"}
            </div>
          )}
          <span className="text-sm font-medium">
            Hosted by {preview.host.name}
          </span>
        </div>

        {preview.party.note ? (
          <p
            className="mt-4 rounded-2xl px-3.5 py-2.5 text-sm"
            style={{ backgroundColor: theme.surface, color: theme.surfaceFg }}
          >
            {preview.party.note}
          </p>
        ) : null}
      </ThemeSurface>

      <div className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        {!session?.user?.id ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-emerald-900/80">
              Sign in with Google to request to join this party. The venue
              address is shared after the host approves you.
            </p>
            <form
              action={async () => {
                "use server";
                await signIn("google", { redirectTo: `/join/${inviteCode}` });
              }}
            >
              <button
                type="submit"
                className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-emerald-900 px-5 py-3.5 text-sm font-semibold text-amber-50 transition hover:bg-emerald-800"
              >
                Sign in with Google
              </button>
            </form>
          </div>
        ) : membership ? (
          membership.role === "host" || membership.status === "approved" ? (
            <div className="space-y-3 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
              <h2 className="text-base font-semibold text-emerald-950">
                You&apos;re in!
              </h2>
              <p className="text-sm text-emerald-900/75">
                Open the party room to see the venue, guests, and dishes.
              </p>
              <Link
                href={`/p/${preview.party.id}`}
                className="block w-full rounded-2xl bg-emerald-900 px-5 py-3 text-sm font-semibold text-amber-50"
              >
                Open party room
              </Link>
            </div>
          ) : membership.status === "requested" ? (
            <div className="space-y-2 text-center">
              <Clock className="mx-auto h-8 w-8 text-amber-600" />
              <h2 className="text-base font-semibold text-emerald-950">
                Request sent
              </h2>
              <p className="text-sm text-emerald-900/75">
                Waiting for {preview.host.name} to approve your request. You&apos;ll
                see the venue once approved.
              </p>
              <Link
                href="/parties"
                className="mt-2 inline-block text-xs font-semibold text-emerald-900 underline"
              >
                Go to my parties
              </Link>
            </div>
          ) : (
            <div className="space-y-2 text-center">
              <XCircle className="mx-auto h-8 w-8 text-rose-600" />
              <h2 className="text-base font-semibold text-emerald-950">
                {membership.status === "rejected"
                  ? "Request declined"
                  : "Removed from party"}
              </h2>
              <p className="text-sm text-emerald-900/75">
                Contact the host directly if you think this was a mistake.
              </p>
            </div>
          )
        ) : !preview.party.joiningOpen ? (
          <div className="space-y-2 text-center">
            <Lock className="mx-auto h-8 w-8 text-emerald-900/50" />
            <h2 className="text-base font-semibold text-emerald-950">
              Joining is closed
            </h2>
            <p className="text-sm text-emerald-900/75">
              The host has closed new join requests for this party.
            </p>
          </div>
        ) : (
          <JoinRequestForm inviteCode={inviteCode} />
        )}
      </div>
    </div>
  );
}

export default function JoinPage({
  params,
}: {
  params: Promise<{ inviteCode: string }>;
}) {
  return (
    <div className="min-h-full flex-1 bg-[#fbf7ef] px-4 py-6 text-emerald-950">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-md space-y-4">
            <div className="h-48 animate-pulse rounded-3xl bg-emerald-900/10" />
            <div className="h-40 animate-pulse rounded-3xl bg-emerald-900/10" />
          </div>
        }
      >
        <JoinContent params={params} />
      </Suspense>
    </div>
  );
}
