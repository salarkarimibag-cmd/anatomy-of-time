import { useSyncExternalStore } from "react";
import watchModel from "@/config/watchModel.json";

type LoadState = {
  status: "loading" | "ready" | "failed";
  /** Share of the model that has arrived, in whole hundredths from 0 to 1. */
  progress: number;
};

const INITIAL: LoadState = { status: "loading", progress: 0 };

/**
 * Lives outside React because it is written inside the canvas and read outside
 * it, and React state does not cross that border.
 */
let state = INITIAL;
const listeners = new Set<() => void>();

function update(change: Partial<LoadState>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

/**
 * The total comes from our own file, not from the event: a server that sends
 * the model compressed does not tell the browser how large it is.
 */
export function reportProgress({ loaded }: ProgressEvent) {
  const share = Math.min(loaded / watchModel.bytes, 1);
  const progress = Math.floor(share * 100) / 100;
  if (progress !== state.progress) update({ progress });
}

export function reportReady() {
  update({ status: "ready", progress: 1 });
}

export function reportFailure() {
  update({ status: "failed" });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLoadState() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL,
  );
}
