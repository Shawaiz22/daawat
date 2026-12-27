import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  MapPin,
  QrCode,
  Settings,
} from "lucide-react";
import { auth } from "@/auth";
import {
  getAuthorizedPartyRoom,
  getPartyPhotos,
  getPartyRoomMembers,
} from "@/lib/parties";
import { getTheme } from "@/lib/themes";
import { ThemeSurface } from "@/components/theme-surface";
import { FormattedDate } from "@/components/formatted-date";
import { PartyRoomTabs } from "@/components/party-room-tabs";

export const metadata: Metadata = {
  title: "Party room",
  description: "Guests, dish board, and photo gallery.",
  robots: { index: false, follow: false },
};

async function PartyRoomContent({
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
          Access restricted
        </h1>
        <p className="mt-2 text-sm text-emerald-900/75">
          Only approved guests and the host can open this party room.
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
  const [members, photos] = await Promise.all([
    getPartyRoomMembers(party.id, session.user.id),
    getPartyPhotos(party.id, session.user.id, membership.role === "host"),
  ]);
  const blobAccess =
    process.env.BLOB_ACCESS === "private" ? "private" : "public";
  const theme = getTheme(party.themeId);

  return (
    <div className="mx-auto w-full max-w-md space-y-5">
      <div className="flex items-center justify-between">
        <Link
          href="/parties"
          className="text-xs font-medium text-emerald-900/75 hover:text-emerald-950"
        >
          ← My parties
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href={`/p/${party.id}/pass`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-3 py-1.5 text-xs font-semibold text-amber-50 shadow-sm hover:bg-emerald-800"
          >
            <QrCode className="h-3.5 w-3.5" />
            My QR pass
          </Link>
          {membership.role === "host" ? (
            <Link
              href={`/p/${party.id}/host`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-900/20 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-950 shadow-sm hover:bg-emerald-950/5"
            >
              <Settings className="h-3.5 w-3.5" />
              Host console
            </Link>
          ) : null}
        </div>
      </div>

      <ThemeSurface
        themeId={party.themeId}
        patternId={party.patternId}
        className="rounded-3xl p-6 shadow-md"
      >
        <span
          className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
          style={{ backgroundColor: theme.accent, color: theme.accentFg }}
        >
          {membership.role === "host" ? "Hosting" : "Approved guest"}
        </span>

        <h1 className="mt-3 text-2xl font-bold leading-snug">{party.name}</h1>

        <div className="mt-3 space-y-1.5 text-sm" style={{ color: theme.mutedFg }}>
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0" />
            <FormattedDate iso={party.startsAt} />
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            <span>{party.venue}</span>
          </p>
        </div>

        {party.note ? (
          <p
            className="mt-4 rounded-2xl px-3.5 py-2.5 text-sm"
            style={{ backgroundColor: theme.surface, color: theme.surfaceFg }}
          >
            {party.note}
          </p>
        ) : null}
      </ThemeSurface>

      {party.calledOffAt ? (
        <div className="flex items-start gap-2.5 rounded-3xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-950 shadow-sm">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
          <div>
            <p className="font-bold">This party has been called off</p>
            <p className="mt-0.5 text-xs text-rose-900/80">
              The host called off this gathering before it started.
            </p>
          </div>
        </div>
      ) : null}

      <PartyRoomTabs
        partyId={party.id}
        partyStartsAt={party.startsAt}
        themeId={party.themeId}
        blobAccess={blobAccess}
        initialMembers={members}
        initialPhotos={photos}
        myInitialDish={{
          dishName: membership.dishName,
          dishCategory: membership.dishCategory,
          dishNote: membership.dishNote,
        }}
      />
    </div>
  );
}

export default function PartyRoomPage({
  params,
}: {
  params: Promise<{ partyId: string }>;
}) {
  return (
    <div className="min-h-full flex-1 bg-[#fbf7ef] px-4 py-6 text-emerald-950">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-md space-y-4">
            <div className="h-48 animate-pulse rounded-3xl bg-emerald-900/10" />
            <div className="h-28 animate-pulse rounded-3xl bg-emerald-900/10" />
          </div>
        }
      >
        <PartyRoomContent params={params} />
      </Suspense>
    </div>
  );
}
