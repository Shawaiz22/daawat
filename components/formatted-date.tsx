"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

function formatPartyDate(iso: string, local: boolean) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...(local ? {} : { timeZone: "UTC" }),
  }).format(date);
}

export function FormattedDate({ iso }: { iso: string }) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return <span suppressHydrationWarning>{formatPartyDate(iso, isClient)}</span>;
}
