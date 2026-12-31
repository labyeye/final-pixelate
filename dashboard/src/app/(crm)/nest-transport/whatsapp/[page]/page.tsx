"use client";

import { useParams } from "next/navigation";
import { WaPage } from "@/components/nest-hr-wa/pages";

export default function Page() {
  return <WaPage product="transport" page={String(useParams().page)} />;
}
