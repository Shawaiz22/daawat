"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Pencil,
  Sparkles,
  Users,
  Utensils,
} from "lucide-react";
import type { PartyPhotoView, PartyRoomMemberView } from "@/lib/parties";
import { computeArrivalMap, type ArrivalBadge } from "@/lib/arrival-badges";
import { getTheme } from "@/lib/themes";
import { PartyGallery } from "@/components/party-gallery";
import {
  DISH_CATEGORIES,
  DISH_CATEGORY_LABELS,
  updateDishSchema,
  type DishCategory,
  type UpdateDishInput,
} from "@/lib/validators";

type TabId = "guests" | "dishes" | "gallery";
type GuestFilter = "all" | "arrived" | "waiting";

const emptySubscribe = () => () => {};

function LocalTime({ iso }: { iso: string }) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const label = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    ...(isClient ? {} : { timeZone: "UTC" }),
  }).format(date);
  return <span suppressHydrationWarning>{label}</span>;
}

const BADGE_STYLES: Record<ArrivalBadge["tone"], string> = {
  gold: "bg-amber-100 text-amber-950 border-amber-300",
  emerald: "bg-emerald-100 text-emerald-950 border-emerald-300",
  amber: "bg-orange-100 text-orange-950 border-orange-300",
  purple: "bg-purple-100 text-purple-950 border-purple-300",
};

function getImbalanceWarning(
  grouped: Record<DishCategory, PartyRoomMemberView[]>
): string | null {
  const coreCategories: DishCategory[] = ["main", "starter", "sweet", "drink"];
  const totalDishes = DISH_CATEGORIES.reduce(
    (sum, cat) => sum + grouped[cat].length,
    0
  );

  if (totalDishes < 3) return null;

  let topCat: DishCategory = "main";
  let topCount = 0;
  for (const cat of DISH_CATEGORIES) {
    if (grouped[cat].length > topCount) {
      topCount = grouped[cat].length;
      topCat = cat;
    }
  }

  const minCore = Math.min(...coreCategories.map((c) => grouped[c].length));
  if (topCount < 3 || (topCount / totalDishes < 0.55 && topCount - minCore < 3)) {
    return null;
  }

  const lightCategories = coreCategories
    .filter((c) => c !== topCat && grouped[c].length === minCore)
    .slice(0, 2)
    .map((c) => DISH_CATEGORY_LABELS[c].toLowerCase());

  const suggestion =
    lightCategories.length > 0
      ? ` Consider bringing a ${lightCategories.join(" or ")} to balance the table.`
      : "";

  return `There are ${topCount} ${DISH_CATEGORY_LABELS[topCat].toLowerCase()} dishes so far.${suggestion}`;
}

export function PartyRoomTabs({
  partyId,
  partyStartsAt,
  themeId,
  blobAccess,
  initialMembers,
  initialPhotos,
  myInitialDish,
}: {
  partyId: string;
  partyStartsAt: string;
  themeId: string;
  blobAccess: "public" | "private";
  initialMembers: PartyRoomMemberView[];
  initialPhotos: PartyPhotoView[];
  myInitialDish: {
    dishName: string;
    dishCategory: DishCategory;
    dishNote: string;
  };
}) {
  const router = useRouter();
  const theme = getTheme(themeId);
  const [activeTab, setActiveTab] = useState<TabId>("guests");
  const [guestFilter, setGuestFilter] = useState<GuestFilter>("all");
  const [selectedBadgeId, setSelectedBadgeId] = useState<string | null>(null);
  const [applyingBadge, setApplyingBadge] = useState(false);
  const [appliedBadgeMsg, setAppliedBadgeMsg] = useState<string | null>(null);
  const [editingDish, setEditingDish] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UpdateDishInput>({
    resolver: zodResolver(updateDishSchema),
    defaultValues: {
      dishName: myInitialDish.dishName,
      dishCategory: myInitialDish.dishCategory,
      dishNote: myInitialDish.dishNote,
    },
  });

  async function onSaveDish(values: UpdateDishInput) {
    setSaveError(null);
    const res = await fetch(`/api/parties/${partyId}/dish`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setSaveError(data.error || "Could not update dish");
      return;
    }

    setEditingDish(false);
    router.refresh();
  }

  const groupedDishes = DISH_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat] = initialMembers.filter(
        (m) => m.dishName.trim().length > 0 && m.dishCategory === cat
      );
      return acc;
    },
    {} as Record<DishCategory, PartyRoomMemberView[]>
  );

  const arrivalMap = computeArrivalMap(initialMembers, partyStartsAt);
  const guestMembers = initialMembers.filter((m) => m.role !== "host");
  const hostMembers = initialMembers.filter((m) => m.role === "host");
  const arrivedMembers = guestMembers
    .filter((m) => Boolean(m.checkedInAt))
    .sort(
      (a, b) =>
        Date.parse(a.checkedInAt as string) -
        Date.parse(b.checkedInAt as string)
    );
  const waitingMembers = guestMembers.filter((m) => !m.checkedInAt);
  const visibleMembers =
    guestFilter === "arrived"
      ? arrivedMembers
      : guestFilter === "waiting"
      ? waitingMembers
      : [...hostMembers, ...arrivedMembers, ...waitingMembers];

  const me = initialMembers.find((m) => m.isMe);
  const myArrival = me ? arrivalMap.get(me.id) : null;
  const arrivalPct =
    guestMembers.length > 0
      ? Math.round((arrivedMembers.length / guestMembers.length) * 100)
      : 0;

  async function applyBadgeToCard(badge: ArrivalBadge) {
    setApplyingBadge(true);
    setAppliedBadgeMsg(null);
    const res = await fetch(`/api/parties/${partyId}/card`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cardTitle: `${badge.emoji} ${badge.label}`,
        stickers: [],
      }),
    });
    setApplyingBadge(false);
    if (res.ok) {
      setAppliedBadgeMsg("Applied to your Share Card!");
    }
  }

  const totalDishes = DISH_CATEGORIES.reduce(
    (sum, cat) => sum + groupedDishes[cat].length,
    0
  );
  const imbalanceWarning = getImbalanceWarning(groupedDishes);

  const tabs: Array<{ id: TabId; label: string; icon: typeof Users }> = [
    { id: "guests", label: `Guests (${initialMembers.length})`, icon: Users },
    { id: "dishes", label: `Dishes (${totalDishes})`, icon: Utensils },
    { id: "gallery", label: "Gallery", icon: Camera },
  ];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Party room sections"
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-emerald-900/10 bg-white p-1.5 shadow-sm"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition"
              style={
                active
                  ? { backgroundColor: theme.bg, color: theme.fg }
                  : { color: "#10261d" }
              }
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "guests" ? (
        <div className="space-y-3">
          {/* Arrival Progress & Filter */}
          <section className="rounded-3xl border border-emerald-900/10 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-600" />
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-950">
                  Arrival checklist
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-900/75 tabular-nums">
                {arrivedMembers.length} of {guestMembers.length} guests arrived
              </span>
            </div>

            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-emerald-950/10">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${arrivalPct}%`, backgroundColor: theme.bg }}
              />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "all", label: `All (${initialMembers.length})` },
                  { id: "arrived", label: `Arrived (${arrivedMembers.length})` },
                  { id: "waiting", label: `On the way (${waitingMembers.length})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setGuestFilter(pill.id)}
                  className={`cursor-pointer rounded-xl px-2 py-1.5 text-[11px] font-semibold transition ${
                    guestFilter === pill.id
                      ? "bg-emerald-900 text-amber-50"
                      : "bg-emerald-950/5 text-emerald-900/75 hover:bg-emerald-950/10"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </section>

          {/* Celebratory My Badge Banner */}
          {myArrival?.badge ? (
            <section className="rounded-3xl border border-amber-300/70 bg-amber-50/90 p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-900/75">
                    Your party badge
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-amber-950">
                    {myArrival.badge.emoji} {myArrival.badge.label}
                    {myArrival.order ? ` · #${myArrival.order} in` : ""}
                  </p>
                  <p className="text-xs text-amber-900/80">
                    {myArrival.badge.blurb}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={applyingBadge}
                  onClick={() => applyBadgeToCard(myArrival.badge!)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-amber-900 px-3 py-2 text-[11px] font-semibold text-amber-50 transition hover:bg-amber-800 active:scale-[0.98] disabled:opacity-50"
                >
                  <Sparkles className="h-3 w-3" />
                  {applyingBadge ? "Saving..." : "Use on card"}
                </button>
              </div>
              {appliedBadgeMsg ? (
                <p className="mt-2 text-xs font-medium text-emerald-900">
                  {appliedBadgeMsg}{" "}
                  <Link href={`/p/${partyId}/pass`} className="underline">
                    View share card
                  </Link>
                </p>
              ) : null}
            </section>
          ) : null}

          {/* Guest List */}
          <section className="rounded-3xl border border-emerald-900/10 bg-white p-4 shadow-sm">
            {visibleMembers.length === 0 ? (
              <p className="py-6 text-center text-sm text-emerald-900/70">
                {guestFilter === "arrived"
                  ? "No one has checked in yet."
                  : guestFilter === "waiting"
                  ? "Everyone is here!"
                  : "No guests have joined yet."}
              </p>
            ) : (
              <ul className="divide-y divide-emerald-900/10">
                {visibleMembers.map((member) => {
                  const arrival = arrivalMap.get(member.id);
                  const isBadgeOpen = selectedBadgeId === member.id;
                  return (
                    <li key={member.id} className="py-3 first:pt-1 last:pb-1">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative shrink-0">
                            {member.image ? (
                              <img
                                src={member.image}
                                alt={member.name}
                                referrerPolicy="no-referrer"
                                className="h-10 w-10 rounded-full object-cover"
                              />
                            ) : (
                              <div
                                className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold"
                                style={{
                                  backgroundColor: theme.bg,
                                  color: theme.fg,
                                }}
                              >
                                {member.name[0]?.toUpperCase() || "G"}
                              </div>
                            )}
                            {arrival?.order ? (
                              <span className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-900 px-1 text-[10px] font-bold text-amber-50 ring-2 ring-white">
                                #{arrival.order}
                              </span>
                            ) : null}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-emerald-950">
                                {member.name}
                                {member.isMe ? " (You)" : ""}
                              </p>
                              {member.role === "host" ? (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                                  Host
                                </span>
                              ) : null}
                            </div>

                            <p className="truncate text-xs text-emerald-900/70">
                              {member.dishName
                                ? `${DISH_CATEGORY_LABELS[member.dishCategory]} · ${member.dishName}`
                                : "No dish added yet"}
                            </p>

                            {member.role === "host" ? (
                              <p className="mt-0.5 text-[11px] font-medium text-amber-800">
                                Hosting · no check-in needed
                              </p>
                            ) : member.checkedInAt ? (
                              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-emerald-800">
                                <CheckCircle2 className="h-3 w-3 shrink-0" />
                                <LocalTime iso={member.checkedInAt} />
                                {arrival?.deltaLabel ? (
                                  <span className="text-emerald-900/60">
                                    · {arrival.deltaLabel}
                                  </span>
                                ) : null}
                              </p>
                            ) : (
                              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-emerald-900/50">
                                <Clock className="h-3 w-3 shrink-0" />
                                Not checked in yet
                              </p>
                            )}
                          </div>
                        </div>

                        {arrival?.badge ? (
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedBadgeId(isBadgeOpen ? null : member.id)
                            }
                            className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${BADGE_STYLES[arrival.badge.tone]}`}
                          >
                            <span>{arrival.badge.emoji}</span>
                            <span>{arrival.badge.label}</span>
                          </button>
                        ) : null}
                      </div>

                      {isBadgeOpen && arrival?.badge ? (
                        <div className="mt-2 ml-13 rounded-xl bg-[#fbf7ef] px-3 py-1.5 text-[11px] text-emerald-900/80">
                          {arrival.badge.blurb}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {activeTab === "dishes" ? (
        <div className="space-y-4">
          {/* Edit my dish card */}
          <section className="rounded-3xl border border-emerald-900/10 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-900/60">
                  Your dish
                </p>
                {!editingDish ? (
                  <p className="mt-0.5 truncate text-sm font-semibold text-emerald-950">
                    {myInitialDish.dishName
                      ? `${myInitialDish.dishName} (${DISH_CATEGORY_LABELS[myInitialDish.dishCategory]})`
                      : "Not added yet"}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setEditingDish((v) => !v)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-emerald-900/15 px-3 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-950/5"
              >
                <Pencil className="h-3 w-3" />
                {editingDish ? "Cancel" : myInitialDish.dishName ? "Edit" : "Add dish"}
              </button>
            </div>

            {editingDish ? (
              <form onSubmit={handleSubmit(onSaveDish)} className="mt-3 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-emerald-950">
                    Dish name
                  </label>
                  <input
                    type="text"
                    placeholder="Chicken Biryani"
                    {...register("dishName")}
                    className="mt-1 w-full rounded-xl border border-emerald-900/20 px-3 py-2 text-sm text-emerald-950 outline-none focus:border-emerald-900"
                  />
                  {errors.dishName ? (
                    <p className="mt-1 text-xs text-rose-700">
                      {errors.dishName.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="block text-xs font-medium text-emerald-950">
                    Category
                  </label>
                  <select
                    {...register("dishCategory")}
                    className="mt-1 w-full rounded-xl border border-emerald-900/20 bg-white px-3 py-2 text-sm text-emerald-950 outline-none focus:border-emerald-900"
                  >
                    {DISH_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {DISH_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-emerald-950">
                    Note (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Medium spice, nut-free"
                    {...register("dishNote")}
                    className="mt-1 w-full rounded-xl border border-emerald-900/20 px-3 py-2 text-sm text-emerald-950 outline-none focus:border-emerald-900"
                  />
                  {errors.dishNote ? (
                    <p className="mt-1 text-xs text-rose-700">
                      {errors.dishNote.message}
                    </p>
                  ) : null}
                </div>

                {saveError ? (
                  <p className="text-xs text-rose-700">{saveError}</p>
                ) : null}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full cursor-pointer rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:opacity-60"
                  style={{ backgroundColor: theme.bg, color: theme.fg }}
                >
                  {isSubmitting ? "Saving..." : "Save dish"}
                </button>
              </form>
            ) : null}
          </section>

          {imbalanceWarning ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>{imbalanceWarning}</p>
            </div>
          ) : null}

          {/* Quick category count strip */}
          <div className="grid grid-cols-5 gap-1.5">
            {DISH_CATEGORIES.map((cat) => (
              <div
                key={`count-${cat}`}
                className="rounded-2xl border border-emerald-900/10 bg-white px-1.5 py-2 text-center shadow-2xs"
              >
                <div className="text-sm font-extrabold text-emerald-950 tabular-nums">
                  {groupedDishes[cat].length}
                </div>
                <div className="truncate text-[10px] font-medium text-emerald-900/65">
                  {DISH_CATEGORY_LABELS[cat]}
                </div>
              </div>
            ))}
          </div>

          {/* Category summary & grouped dishes */}
          <section className="space-y-3">
            {DISH_CATEGORIES.map((cat) => {
              const items = groupedDishes[cat];
              return (
                <div
                  key={cat}
                  className="rounded-3xl border border-emerald-900/10 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-emerald-950">
                      {DISH_CATEGORY_LABELS[cat]}
                    </h3>
                    <span className="rounded-full bg-emerald-950/5 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="mt-2 text-xs text-emerald-900/55">
                      No {DISH_CATEGORY_LABELS[cat].toLowerCase()} dishes yet.
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-2">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-2xl bg-[#fbf7ef] px-3 py-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-emerald-950">
                              {item.dishName}
                            </p>
                            <span className="shrink-0 text-xs text-emerald-900/70">
                              {item.isMe ? "You" : item.name}
                            </span>
                          </div>
                          {item.dishNote ? (
                            <p className="mt-0.5 text-xs text-emerald-900/70">
                              {item.dishNote}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </section>
        </div>
      ) : null}

      {activeTab === "gallery" ? (
        <PartyGallery
          partyId={partyId}
          themeId={themeId}
          blobAccess={blobAccess}
          initialPhotos={initialPhotos}
        />
      ) : null}
    </div>
  );
}
