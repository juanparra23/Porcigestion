"use client";
import { useSyncExternalStore } from "react";
import { today } from "@/shared/contracts/farm";

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}

// Defer the browser clock until hydration; refresh it across midnight in Bogotá.
const serverDate = () => null;

export function useCurrentDate() {
  return useSyncExternalStore(subscribe, today, serverDate);
}
