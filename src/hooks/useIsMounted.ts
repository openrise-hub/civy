import { useSyncExternalStore } from "react";

function subscribeNoop(): () => void {
  return () => undefined;
}

export function useIsMounted(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
}
