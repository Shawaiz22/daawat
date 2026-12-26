import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { Calendar, CheckCircle2, MapPin, Sparkles } from "lucide-react";
import { auth } from "@/auth";
import { getAuthorizedPartyRoom } from "@/lib/parties";
import { getTheme } from "@/lib/themes";
import { ThemeSurface } from "@/components/theme-surface";
import { FormattedDate } from "@/components/formatted-date";

async function PassContent({
  params,
}: {
  params: Promise<{ partyId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/");
  }

  const { partyId } = await params;
  const data = await getAuthorizedPartyRoom(partyId, session.user.id);

  if (!data) {
    return (
      <div className="mx-auto w-full max-w-sm rounded-3xl border border-emerald-900/10 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-emerald-950">
          Pass unavailable
        </h1>
        <p className="mt-2 text-sm text-emerald-900/75">
          Only approved guests and the host can view a party pass.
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

  const { party, membership } = data;
  const theme = getTheme(party.themeId);

  // QR holds ONLY the passToken — no name or email.
  const qrDataUrl = await QRCode.toDataURL(membership.passToken, {
    width: 260,
    margin: 2,
    errorCorrectionLevel: "M",
  });

  return (
    <div className="mx-auto w-full max-w-md space-y-5">
      <div className="flex items-center justify-between">
        <Link
          href={`/p/${party.id}`}
          className="text-xs font-medium text-emerald-900/75 hover:text-emerald-950"
        >
          ← Party room
        </Link>
        <span className="text-xs font-semibold text-emerald-900/70">
          Door pass
        </span>
      </div>

      <ThemeSurface
        themeId={party.themeId}
        patternId={party.patternId}
        className="rounded-3xl p-6 shadow-md"
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{ backgroundColor: theme.accent, color: theme.accentFg }}
          >
            {membership.role === "host" ? "Host pass" : "Entry pass"}
          </span>

          {membership.checkedInAt ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Checked in
            </span>
          ) : null}
        </div>

        <h1 className="mt-3 text-2xl font-bold leading-snug">{party.name}</h1>

        <div className="mt-2 space-y-1 text-xs" style={{ color: theme.mutedFg }}>
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <FormattedDate iso={party.startsAt} />
          </p>
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>{party.venue}</span>
          </p>
        </div>

        <div
          className="mt-5 flex flex-col items-center rounded-2xl p-5 text-center"
          style={{ backgroundColor: theme.surface, color: theme.surfaceFg }}
        >
          <img
            src={qrDataUrl}
            alt="Your party entry QR code"
            width={220}
            height={220}
            className="h-52 w-52 rounded-xl bg-white p-2 shadow-sm"
          />
          <p className="mt-3 text-sm font-semibold">
            {session.user.name || "Guest"}
          </p>
          {membership.dishName ? (
            <p className="mt-0.5 text-xs opacity-75">
              Bringing: {membership.dishName}
            </p>
          ) : null}
          {membership.checkedInAt ? (
            <p className="mt-2 text-xs font-medium text-emerald-800">
              Checked in at <FormattedDate iso={membership.checkedInAt} />
            </p>
          ) : (
            <p className="mt-2 text-xs opacity-70">
              Show this QR code to the host at the door.
            </p>
          )}
        </div>
      </ThemeSurface>

      <div className="rounded-3xl border border-emerald-900/10 bg-white p-5 text-center shadow-sm">
        <Sparkles className="mx-auto h-6 w-6 text-amber-600" />
        <p className="mt-2 text-sm font-semibold text-emerald-950">
          Share card coming in Phase 5
        </p>
        <p className="mt-1 text-xs text-emerald-900/70">
          You&apos;ll be able to customize and export your portrait Daawat card
          here.
        </p>
      </div>
    </div>
  );
}

export default function PassPage({
  params,
}: {
  params: Promise<{ partyId: string }>;
}) {
  return (
    <div className="min-h-full flex-1 bg-[#fbf7ef] px-4 py-6 text-emerald-950">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-md space-y-4">
            <div className="h-96 animate-pulse rounded-3xl bg-emerald-900/10" />
          </div>
        }
      >
        <PassContent params={params} />
      </Suspense>
    </div>
  );
}
