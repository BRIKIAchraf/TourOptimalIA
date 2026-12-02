import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Locale, Currency, Period, Role, Review, Status } from "./model";
export interface Prefs {
  lang: Locale;
  currency: Currency;
  property: string;
  period: Period;
  theme: "light" | "dark";
  collapsed: boolean;
  role: Role;
}
interface Store extends Prefs {
  reviews: Record<string, Review>;
  read: string[];
  set: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;
  mark: (id: string) => void;
  record: (
    key: string,
    action: Status | "Comment",
    alt: number,
    note: string,
  ) => boolean;
}
export const emptyReview: Review = {
  status: "Pending",
  alternative: 0,
  history: [],
};
export const mayApprove = (r: Role) => r === "General Manager";
export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      lang: "en",
      currency: "EUR",
      property: "lumiere",
      period: "2026-10",
      theme: "light",
      collapsed: false,
      role: "General Manager",
      reviews: {},
      read: [],
      set: (k, v) => set({ [k]: v }),
      mark: (id) => set((s) => ({ read: [...new Set([...s.read, id])] })),
      record: (key, action, alt, note) => {
        const s = get(),
          old = s.reviews[key] ?? emptyReview;
        if (
          action === "Comment"
            ? !note.trim()
            : !mayApprove(s.role) ||
              (old.status === action && old.alternative === alt)
        )
          return false;
        const event = {
          id: crypto.randomUUID(),
          action,
          date: new Date().toISOString(),
          note: note.trim(),
          role: s.role,
        };
        set({
          reviews: {
            ...s.reviews,
            [key]: {
              status: action === "Comment" ? old.status : action,
              alternative: action === "Comment" ? old.alternative : alt,
              history: [...old.history, event],
            },
          },
        });
        return true;
      },
    }),
    { name: "touroptima-os-1", skipHydration: true },
  ),
);
