"use client";

import { useEffect } from "react";
import { showResult } from "@/lib/action-flow";

/** Reports a success in the shared action modal. */
export function SuccessModal({ message }: { message: string }) {
  useEffect(() => { showResult(true, message); }, [message]);
  return null;
}
