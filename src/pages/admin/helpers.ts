import { createContext, useContext } from "react";
import type { AdminStats } from "@/types/content";

/* ─── Shared admin context: stats for sidebar badges + toast notifications ─── */

export interface AdminContextValue {
  stats: AdminStats | null;
  refreshStats: () => void;
  notify: (message: string, tone?: "success" | "error") => void;
}

export const AdminContext = createContext<AdminContextValue>({
  stats: null,
  refreshStats: () => undefined,
  notify: () => undefined,
});

export function useAdmin() {
  return useContext(AdminContext);
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "The request could not be completed.";
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
}

export function formatDate(value: string, withTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export const inputClass =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15";

/** Tracks whether a draft differs from the last saved snapshot. */
export function useDirty<T>(draft: T, saved: T) {
  return JSON.stringify(draft) !== JSON.stringify(saved);
}
