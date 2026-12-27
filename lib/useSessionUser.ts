import { useSyncExternalStore } from "react";
import type { SessionUser } from "@/lib/data";

export const AV_SESSION_EVENT = "av-session-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(AV_SESSION_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(AV_SESSION_EVENT, callback);
  };
}

function getSnapshot(): string | null {
  try {
    return localStorage.getItem("av_user");
  } catch {
    return null;
  }
}

function getServerSnapshot(): string | null {
  return null;
}

export function useSessionUser(): SessionUser | null {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSessionUser(user: SessionUser) {
  localStorage.setItem("av_user", JSON.stringify(user));
  window.dispatchEvent(new Event(AV_SESSION_EVENT));
}

export function clearSessionUser() {
  localStorage.removeItem("av_user");
  window.dispatchEvent(new Event(AV_SESSION_EVENT));
}
