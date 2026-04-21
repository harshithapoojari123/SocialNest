import { authChangeEvent, authStorageKey } from "@/lib/auth-constants";

export { authChangeEvent, authStorageKey };

export function getAuthToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(authStorageKey);
}

export function setAuthToken(token: string) {
  window.localStorage.setItem(authStorageKey, token);
  window.dispatchEvent(new Event(authChangeEvent));
}

export function clearAuthToken() {
  window.localStorage.removeItem(authStorageKey);
  window.dispatchEvent(new Event(authChangeEvent));
}
