"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { errorMessage } from "@/business/errors";
import { useToast } from "./toast";

export interface Loaded<T> { data?: T; error?: string; reload: () => void }

/** Loads data on mount, and again whenever `key` changes or reload() is called. */
export function useLoad<T>(load: () => Promise<T>, key: string | number = ""): Loaded<T> {
  const [state, setState] = useState<{ key: string | number; data?: T; error?: string }>({ key });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let live = true;
    load().then(
      (data) => live && setState({ key, data }),
      (error) => live && setState({ key, error: errorMessage(error) }),
    );
    return () => { live = false; };
    // `load` is a new function each render; `key` says when its inputs really changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  return Object.is(state.key, key) ? { data: state.data, error: state.error, reload } : { reload };
}

/** Runs a change, blocks double clicks and reports the outcome. Resolves to true on success. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const run = async (action: () => Promise<unknown>, success?: string) => {
    if (busy) return false;
    setBusy(true);
    try {
      await action();
      if (success) toast(success);
      return true;
    } catch (error) {
      toast(errorMessage(error), true);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

/** Whether the screen matches a media query. False while rendering on the server. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback((changed: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
