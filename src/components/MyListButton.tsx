"use client";

import { useState, useTransition } from "react";
import { toggleMyList } from "@/app/actions/catalog";

export default function MyListButton({
  titleId,
  initialInList,
}: {
  titleId: string;
  initialInList: boolean;
}) {
  const [inList, setInList] = useState(initialInList);
  const [pending, startTransition] = useTransition();

  return (
    <button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await toggleMyList(titleId);
          setInList(result.inList);
        })
      }
      className="flex items-center gap-2 rounded-md border border-border bg-white/10 px-6 py-2.5 text-sm font-semibold backdrop-blur hover:bg-white/20 disabled:opacity-60"
    >
      {inList ? "✓ In My List" : "+ My List"}
    </button>
  );
}
