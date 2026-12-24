"use client";

import { useCallback, useMemo, useRef, useSyncExternalStore, type MouseEvent } from "react";
import { useRouter } from "next/navigation";

/**
 * Modal-with-its-own-URL pattern for cards that link to a standalone detail
 * page (e.g. /en/procedures/rhinoplasty):
 *
 * - The card stays a real <a href> (crawlers, ctrl/middle-click, new tab).
 * - A plain left click / Enter opens the modal and pushes the detail URL with
 *   history.pushState (the App Router keeps usePathname in sync), tagging the
 *   history entry so Back closes the modal and Forward reopens it.
 * - Closing goes history.back() when this modal pushed the entry, otherwise
 *   router.replace(listingHref).
 * - A direct load/refresh of the detail URL renders the full standalone page.
 *
 * The open item is derived from the current history entry, so Back/Forward,
 * and returning to a modal entry from another page, all stay consistent.
 */

const STATE_KEY = "__urlModal";
const CHANGE_EVENT = "urlmodal:change";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** Pathname of the current history entry when it was pushed by a URL modal. */
function getSnapshot(): string | null {
  const state = window.history.state as Record<string, unknown> | null;
  return state && state[STATE_KEY] ? window.location.pathname : null;
}

function getServerSnapshot(): string | null {
  return null;
}

function normalizePath(path: string): string {
  let decoded = path;
  try {
    decoded = decodeURI(path);
  } catch {
    // keep the raw path
  }
  return decoded.replace(/\/+$/, "") || "/";
}

/** True for an unmodified primary click (or Enter) that would navigate in the same tab. */
export function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  const target = event.currentTarget.getAttribute("target");
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    (!target || target === "_self")
  );
}

export function useUrlModal<T>({
  items,
  getHref,
  listingHref,
}: {
  items: T[];
  /** Full, locale-prefixed detail URL of an item, e.g. "/en/procedures/rhinoplasty". */
  getHref: (item: T) => string;
  /** Where to go when closing a modal entry this page did not push. */
  listingHref: string;
}) {
  const router = useRouter();
  const triggerRef = useRef<HTMLElement | null>(null);
  const modalPath = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const selected = useMemo(() => {
    if (!modalPath) return null;
    const current = normalizePath(modalPath);
    return items.find((item) => normalizePath(getHref(item)) === current) ?? null;
  }, [items, getHref, modalPath]);

  const onCardClick = useCallback(
    (item: T) => (event: MouseEvent<HTMLAnchorElement>) => {
      if (!isPlainLeftClick(event)) return;
      event.preventDefault();
      triggerRef.current = event.currentTarget;
      const href = getHref(item);
      window.history.pushState(
        { [STATE_KEY]: { from: window.location.pathname + window.location.search } },
        "",
        href,
      );
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [getHref],
  );

  const close = useCallback(() => {
    const state = window.history.state as Record<string, unknown> | null;
    if (state && state[STATE_KEY]) {
      window.history.back();
    } else {
      router.replace(listingHref, { scroll: false });
    }
  }, [router, listingHref]);

  /** Returns focus to the card that opened the modal (when it is still on the page). */
  const onCloseAutoFocus = useCallback((event: Event) => {
    const trigger = triggerRef.current;
    if (trigger && trigger.isConnected) {
      event.preventDefault();
      trigger.focus({ preventScroll: true });
    }
  }, []);

  return { selected, onCardClick, close, onCloseAutoFocus };
}
