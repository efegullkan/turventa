"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { TourDepartureDTO } from "@turventa/shared";

export function isDepartureBookable(departure: TourDepartureDTO): boolean {
  return departure.status === "active" && departure.remainingCapacity > 0;
}

interface TourBookingState {
  departures: TourDepartureDTO[];
  selected: TourDepartureDTO | null;
  selectDeparture: (id: string) => void;
  adults: number;
  children: number;
  setAdults: (value: number) => void;
  setChildren: (value: number) => void;
  /** Most travelers the selected departure can still take. */
  maxTravelers: number;
  /** Adult + child price × counts, before any campaign discount. */
  subtotal: number;
}

const TourBookingContext = createContext<TourBookingState | null>(null);

/** Single source of truth for what the visitor has picked on a tour page —
 * the departure and the traveler counts — so the selectable date cards in
 * the content column and the sticky price card never drift apart. */
export function TourBookingProvider({
  departures,
  children,
}: {
  departures: TourDepartureDTO[];
  children: React.ReactNode;
}) {
  const [selectedId, setSelectedId] = useState(departures.find(isDepartureBookable)?.id ?? "");
  const [adults, setAdultsState] = useState(1);
  const [childCount, setChildCountState] = useState(0);

  const selected = departures.find((departure) => departure.id === selectedId) ?? null;
  const maxTravelers = selected ? selected.remainingCapacity : 0;

  const value = useMemo<TourBookingState>(() => {
    function clampAdults(next: number, kids: number, max: number) {
      return Math.max(1, Math.min(next, Math.max(1, max - kids)));
    }
    function clampChildren(next: number, grown: number, max: number) {
      return Math.max(0, Math.min(next, Math.max(0, max - grown)));
    }

    return {
      departures,
      selected,
      selectDeparture: (id) => {
        const next = departures.find((departure) => departure.id === id);
        if (!next || !isDepartureBookable(next)) return;
        setSelectedId(id);
        // Keep the party within the new departure's remaining seats.
        const grown = Math.max(1, Math.min(adults, next.remainingCapacity));
        setAdultsState(grown);
        setChildCountState(clampChildren(childCount, grown, next.remainingCapacity));
      },
      adults,
      children: childCount,
      setAdults: (next) => setAdultsState(clampAdults(next, childCount, maxTravelers)),
      setChildren: (next) => setChildCountState(clampChildren(next, adults, maxTravelers)),
      maxTravelers,
      subtotal: selected ? selected.adultPrice * adults + selected.childPrice * childCount : 0,
    };
  }, [departures, selected, adults, childCount, maxTravelers]);

  return <TourBookingContext.Provider value={value}>{children}</TourBookingContext.Provider>;
}

export function useTourBooking(): TourBookingState {
  const context = useContext(TourBookingContext);
  if (!context) throw new Error("useTourBooking must be used inside <TourBookingProvider>");
  return context;
}
