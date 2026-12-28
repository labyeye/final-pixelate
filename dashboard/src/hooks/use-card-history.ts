import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { apiFetch } from "@/lib/api-fetch";

// All cards of a page go in one request, and each card at most once per visit: one value a day is enough.
const answers = new Map<string, Promise<number[]>>();
let waiting: Record<string, number> = {};
let sending: Promise<Record<string, number[]>> | null = null;

function ask(key: string, value: number): Promise<number[]> {
  const known = answers.get(key);
  if (known) return known;
  waiting[key] = value;
  sending ??= new Promise((resolve, reject) =>
    setTimeout(() => {
      const cards = waiting;
      waiting = {};
      sending = null;
      apiFetch("/api/card-history", { quiet: true, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cards }) })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Card history: ${r.status}`))))
        .then(resolve, reject);
    }, 200),
  );
  const answer = sending.then((all) => all[key] ?? []);
  answers.set(key, answer);
  answer.catch(() => answers.delete(key)); // try again next time
  return answer;
}

/** Saved daily values of a card, ending with the value it shows now. Null while loading, or without a card. */
export function useCardHistory(name?: string, value?: number | null): number[] | null {
  const page = (usePathname() ?? "").replace(/^\/|\/$/g, "") || "home";
  const key = name && value != null && Number.isFinite(value) ? `${page}:${name}` : null;
  const [saved, setSaved] = useState<{ key: string; points: number[] } | null>(null);
  useEffect(() => {
    if (!key) return;
    let gone = false;
    ask(key, value!).then((points) => !gone && setSaved({ key, points }), () => {});
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the first value of the visit is the one that is stored
  }, [key]);
  return key && saved?.key === key ? [...saved.points.slice(0, -1), value!] : null;
}
