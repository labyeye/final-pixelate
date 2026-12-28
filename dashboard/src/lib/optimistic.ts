import type { Dispatch, SetStateAction } from "react";

import { ActionCancelled, allowWrite } from "@/lib/action-flow";

type SetList<T> = Dispatch<SetStateAction<T[]>>;

async function check(request: Promise<Response>) {
  const res = await request;
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error || `Request failed (${res.status})`);
  }
  return res;
}

/** Changes one row on screen now, then sends the request. If it fails, only that row goes back, and this throws. */
export async function optimisticPatch<T>(
  setList: SetList<T>,
  isRow: (row: T) => boolean,
  patch: Partial<T>,
  send: () => Promise<Response>,
) {
  if (!(await allowWrite("PATCH"))) throw new ActionCancelled();
  let before: T | undefined;
  setList((list) => {
    before = list.find(isRow);
    return list.map((row) => (isRow(row) ? { ...row, ...patch } : row));
  });
  try {
    return await check(send());
  } catch (e) {
    setList((list) => list.map((row) => (isRow(row) && before ? before : row)));
    throw e;
  }
}

/** Removes one row on screen now, then sends the request. If it fails, the row returns to its place, and this throws. */
export async function optimisticRemove<T>(setList: SetList<T>, isRow: (row: T) => boolean, send: () => Promise<Response>) {
  if (!(await allowWrite("DELETE"))) throw new ActionCancelled();
  let index = -1;
  let before: T | undefined;
  setList((list) => {
    index = list.findIndex(isRow);
    before = list[index];
    return list.filter((row) => !isRow(row));
  });
  try {
    return await check(send());
  } catch (e) {
    setList((list) =>
      before === undefined || list.some(isRow) ? list : [...list.slice(0, index), before, ...list.slice(index)],
    );
    throw e;
  }
}
