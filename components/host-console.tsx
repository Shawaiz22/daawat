"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  LogOut,
  RefreshCw,
  Share2,
  UserCheck,
  UserMinus,
  UserX,
} from "lucide-react";
import type { AuthorizedPartyRoom, HostMemberView } from "@/lib/parties";
import { computeArrivalMap } from "@/lib/arrival-badges";
import { QrScanner } from "@/components/qr-scanner";
import {
  PATTERNS,
  PATTERN_IDS,
  THEMES,
  THEME_IDS,
  type PatternId,
  type ThemeId,
} from "@/lib/themes";
import { DISH_CATEGORY_LABELS } from "@/lib/validators";

const emptySubscribe = () => () => {};

function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function HostConsole({
  initialParty,
  initialMembers,
}: {
  initialParty: AuthorizedPartyRoom["party"];
  initialMembers: HostMemberView[];
}) {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState(initialParty.inviteCode);
  const [joiningOpen, setJoiningOpen] = useState(initialParty.joiningOpen);
  const [calledOffAt, setCalledOffAt] = useState(initialParty.calledOffAt);
  const [confirmCallOff, setConfirmCallOff] = useState(false);
  const [members, setMembers] = useState(initialMembers);
  const [copied, setCopied] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Party settings state
  const [name, setName] = useState(initialParty.name);
  const [startsAt, setStartsAt] = useState(
    toLocalDateTimeInput(initialParty.startsAt)
  );
  const [venue, setVenue] = useState(initialParty.venue);
  const [note, setNote] = useState(initialParty.note);
  const [themeId, setThemeId] = useState<ThemeId>(initialParty.themeId);
  const [patternId, setPatternId] = useState<PatternId>(initialParty.patternId);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ""
  );

  const invitePath = `/join/${inviteCode}`;
  const inviteUrl = origin ? `${origin}${invitePath}` : invitePath;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    calledOffAt
      ? `Update: ${name} has been called off. Details: ${inviteUrl}`
      : `You're invited to ${name}! Request to join here: ${inviteUrl}`
  )}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy link");
    }
  }

  async function handleToggleJoining() {
    setError(null);
    setBusyId("joining");
    const next = !joiningOpen;
    const res = await fetch(`/api/parties/${initialParty.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ joiningOpen: next }),
    });
    const data = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) {
      setError(data.error || "Could not update joining setting");
      return;
    }
    setJoiningOpen(data.joiningOpen);
  }

  async function handleRegenerateInvite() {
    setError(null);
    setBusyId("regen");
    const res = await fetch(`/api/parties/${initialParty.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regenerateInvite: true }),
    });
    const data = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) {
      setError(data.error || "Could not create new invite link");
      return;
    }
    setInviteCode(data.inviteCode);
  }

  async function handleMemberStatus(
    memberId: string,
    status: "approved" | "rejected" | "removed"
  ) {
    setError(null);
    setBusyId(memberId);
    const res = await fetch(
      `/api/parties/${initialParty.id}/members/${memberId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }
    );
    const data = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) {
      setError(data.error || "Could not update guest");
      return;
    }
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, status } : m))
    );
  }

  async function handleManualCheckIn(memberId: string) {
    setError(null);
    setBusyId(`checkin-${memberId}`);
    const res = await fetch(`/api/parties/${initialParty.id}/checkin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId }),
    });
    const data = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) {
      setError(data.error || "Could not check in guest");
      return;
    }
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId ? { ...m, checkedInAt: data.checkedInAt } : m
      )
    );
  }

  async function handleManualCheckOut(memberId: string) {
    setError(null);
    setBusyId(`checkout-${memberId}`);
    const res = await fetch(`/api/parties/${initialParty.id}/checkin`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId }),
    });
    const data = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) {
      setError(data.error || "Could not check out guest");
      return;
    }
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, checkedInAt: null } : m))
    );
  }

  async function handleCallOffParty() {
    setError(null);
    setBusyId("calloff");
    const res = await fetch(`/api/parties/${initialParty.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callOff: true }),
    });
    const data = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) {
      setError(data.error || "Could not call off party");
      return;
    }
    setCalledOffAt(data.calledOffAt);
    setJoiningOpen(false);
    setConfirmCallOff(false);
    router.refresh();
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);
    setSavingSettings(true);

    const res = await fetch(`/api/parties/${initialParty.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
        venue,
        note,
        themeId,
        patternId,
      }),
    });

    const data = await res.json().catch(() => ({}));
    setSavingSettings(false);
    if (!res.ok) {
      setError(data.error || "Could not save settings");
      return;
    }
    setSavedNotice(true);
    router.refresh();
  }

  const pending = members.filter((m) => m.status === "requested");
  const approved = members.filter(
    (m) => m.status === "approved" && m.role !== "host"
  );
  const declined = members.filter(
    (m) => m.status === "rejected" || m.status === "removed"
  );
  const arrivalMap = computeArrivalMap(members, initialParty.startsAt);
  const checkedInCount = approved.filter((m) => Boolean(m.checkedInAt)).length;

  const isBeforeStart = useSyncExternalStore(
    emptySubscribe,
    () => Date.parse(initialParty.startsAt) > Date.now(),
    () => false
  );

  return (
    <div className="space-y-6">
      {calledOffAt ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3.5 text-xs text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
          <div>
            <p className="font-bold">This party has been called off</p>
            <p className="mt-0.5">
              All participants and anyone opening the invite link will see that
              it is called off. Use &ldquo;Share update on WhatsApp&rdquo; below
              to notify everyone.
            </p>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      ) : null}

      {/* Door Check-In Scanner */}
      <section className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        <QrScanner
          partyId={initialParty.id}
          onCheckedIn={(memberId, checkedInAt) => {
            setMembers((prev) =>
              prev.map((m) => (m.id === memberId ? { ...m, checkedInAt } : m))
            );
          }}
        />
      </section>

      {/* Invite & WhatsApp Share */}
      <section className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-emerald-950">
          Invite guests
        </h2>
        <p className="mt-1 text-xs text-emerald-900/70">
          Share this link on WhatsApp. Guests must sign in and be approved
          before seeing the venue.
        </p>

        <div className="mt-3 rounded-xl bg-emerald-950/5 px-3 py-2 font-mono text-xs text-emerald-950 break-all">
          {inviteUrl}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1f7a4c] px-3 py-2.5 text-xs font-semibold text-white transition hover:opacity-95"
          >
            <Share2 className="h-3.5 w-3.5" />
            {calledOffAt ? "Share update on WhatsApp" : "Share on WhatsApp"}
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-900/20 px-3 py-2.5 text-xs font-semibold text-emerald-950 transition hover:bg-emerald-950/5"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy link
              </>
            )}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-900/10 pt-3">
          <button
            type="button"
            disabled={busyId === "joining"}
            onClick={handleToggleJoining}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              joiningOpen
                ? "bg-emerald-100 text-emerald-900"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            {joiningOpen ? "Joining: Open" : "Joining: Closed"}
          </button>

          <button
            type="button"
            disabled={busyId === "regen"}
            onClick={handleRegenerateInvite}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-emerald-900/80 hover:bg-emerald-950/5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            New invite link
          </button>
        </div>
      </section>

      {/* Pending Requests */}
      <section className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-emerald-950">
          Requests ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <p className="mt-2 text-xs text-emerald-900/65">
            No pending requests right now.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {pending.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-emerald-900/10 bg-[#fbf7ef]/60 p-3.5"
              >
                <div className="flex items-center gap-3">
                  {m.image ? (
                    <img
                      src={m.image}
                      alt={m.name}
                      referrerPolicy="no-referrer"
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-900 text-xs font-semibold text-amber-50">
                      {m.name[0]?.toUpperCase() || "G"}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-emerald-950">
                      {m.name}
                    </p>
                    <p className="truncate text-xs text-emerald-900/75">
                      {DISH_CATEGORY_LABELS[m.dishCategory]} · {m.dishName}
                    </p>
                  </div>
                </div>
                {m.dishNote ? (
                  <p className="mt-2 text-xs text-emerald-900/70">
                    “{m.dishNote}”
                  </p>
                ) : null}
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === m.id}
                    onClick={() => handleMemberStatus(m.id, "approved")}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-900 px-3 py-2 text-xs font-semibold text-amber-50 disabled:opacity-50"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === m.id}
                    onClick={() => handleMemberStatus(m.id, "rejected")}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 disabled:opacity-50"
                  >
                    <UserX className="h-3.5 w-3.5" />
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Approved Guests */}
      <section className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-emerald-950">
            Approved guests ({approved.length})
          </h2>
          {approved.length > 0 ? (
            <span className="text-xs font-semibold text-emerald-900/70">
              {checkedInCount}/{approved.length} arrived
            </span>
          ) : null}
        </div>
        {approved.length === 0 ? (
          <p className="mt-2 text-xs text-emerald-900/65">
            Approved guests will appear here.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {approved.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 p-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {m.image ? (
                    <img
                      src={m.image}
                      alt={m.name}
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-900 text-xs font-semibold text-amber-50">
                      {m.name[0]?.toUpperCase() || "G"}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-emerald-950">
                      {m.name}
                    </p>
                    <p className="truncate text-xs text-emerald-900/70">
                      {m.dishName || "No dish listed"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                  {m.checkedInAt ? (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-2.5 py-1.5 text-xs font-semibold text-emerald-900">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {arrivalMap.get(m.id)?.badge?.emoji || "In"}{" "}
                        {new Date(m.checkedInAt).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === `checkout-${m.id}`}
                        onClick={() => handleManualCheckOut(m.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <LogOut className="h-3 w-3" />
                        Check out
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === `checkin-${m.id}`}
                      onClick={() => handleManualCheckIn(m.id)}
                      className="cursor-pointer rounded-xl bg-emerald-900 px-2.5 py-1.5 text-xs font-semibold text-amber-50 hover:bg-emerald-800 disabled:opacity-50"
                    >
                      Check in
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === m.id}
                    onClick={() => handleMemberStatus(m.id, "removed")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-900/15 px-2.5 py-1.5 text-xs font-medium text-emerald-900/80 hover:bg-rose-50 hover:text-rose-800 disabled:opacity-50"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {declined.length > 0 ? (
        <section className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-emerald-950">
            Declined / removed ({declined.length})
          </h2>
          <div className="mt-3 space-y-2">
            {declined.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs"
              >
                <span className="truncate font-medium text-emerald-950">
                  {m.name} ({m.status})
                </span>
                <button
                  type="button"
                  disabled={busyId === m.id}
                  onClick={() => handleMemberStatus(m.id, "approved")}
                  className="cursor-pointer font-semibold text-emerald-900 underline"
                >
                  Approve
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Party Settings */}
      <section className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-emerald-950">
          Party settings
        </h2>
        <form onSubmit={handleSaveSettings} className="mt-3 space-y-3">
          <div>
            <label className="block text-xs font-medium text-emerald-950">
              Party name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-emerald-900/20 px-3 py-2 text-sm text-emerald-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-emerald-950">
              Date & time
            </label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="mt-1 w-full rounded-xl border border-emerald-900/20 px-3 py-2 text-sm text-emerald-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-emerald-950">
              Venue address
            </label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="mt-1 w-full rounded-xl border border-emerald-900/20 px-3 py-2 text-sm text-emerald-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-emerald-950">
              Short note
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full rounded-xl border border-emerald-900/20 px-3 py-2 text-sm text-emerald-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-emerald-950">
                Theme
              </label>
              <select
                value={themeId}
                onChange={(e) => setThemeId(e.target.value as ThemeId)}
                className="mt-1 w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-emerald-950"
              >
                {THEME_IDS.map((id) => (
                  <option key={id} value={id}>
                    {THEMES[id].name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-emerald-950">
                Pattern
              </label>
              <select
                value={patternId}
                onChange={(e) => setPatternId(e.target.value as PatternId)}
                className="mt-1 w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-emerald-950"
              >
                {PATTERN_IDS.map((id) => (
                  <option key={id} value={id}>
                    {PATTERNS[id].name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {savedNotice ? (
            <p className="text-xs font-medium text-emerald-800">
              Settings saved.
            </p>
          ) : null}

          <button
            type="submit"
            disabled={savingSettings}
            className="w-full cursor-pointer rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-amber-50 disabled:opacity-60"
          >
            {savingSettings ? "Saving..." : "Save changes"}
          </button>
        </form>
      </section>

      {/* Call off party (only before start time) */}
      {!calledOffAt && isBeforeStart ? (
        <section className="rounded-3xl border border-rose-200 bg-rose-50/70 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-rose-950">
            Call off party
          </h2>
          <p className="mt-1 text-xs text-rose-900/80">
            If plans change before the party starts, call it off. All accepted
            and pending guests and anyone with the invite link will see that
            it&apos;s called off.
          </p>
          {confirmCallOff ? (
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                disabled={busyId === "calloff"}
                onClick={handleCallOffParty}
                className="flex-1 cursor-pointer rounded-xl bg-rose-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
              >
                {busyId === "calloff" ? "Calling off..." : "Confirm call off"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmCallOff(false)}
                className="cursor-pointer rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-xs font-semibold text-rose-900"
              >
                Keep party
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmCallOff(true)}
              className="mt-3 cursor-pointer rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
            >
              Call off party
            </button>
          )}
        </section>
      ) : null}
    </div>
  );
}
