"use client";

import { useEffect } from "react";

/** Remembers the last family opened so /home can return to it. Holds only an ID. */
export function RememberFamily({ familyId }: { familyId: string }) {
  useEffect(() => {
    document.cookie = `fv_family=${familyId}; path=/; max-age=31536000; samesite=lax`;
  }, [familyId]);
  return null;
}
