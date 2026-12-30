"use client";

import { useEffect } from "react";
import { catchError } from "next/error";
import { reportFailure } from "@/lib/loadState";

/** The canvas is hidden from screen readers, so LoadingDial shows the message. */
function SceneFallback() {
  useEffect(() => reportFailure(), []);
  return null;
}

/** Without it, a model that fails to load would take the whole page down. */
export const SceneBoundary = catchError(SceneFallback);
