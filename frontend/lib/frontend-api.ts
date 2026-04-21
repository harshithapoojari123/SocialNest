import { authStorageKey } from "@/lib/auth-constants";

export function backendUrl(path: string) {
  // Use absolute URL on server-side (for SSR), relative on client-side
  if (typeof window === "undefined") {
    const host = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000";
    return `${host}${path}`;
  }
  return path;
}

export function readAuthToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(authStorageKey);
}

export async function apiRequest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = readAuthToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!headers.has("Content-Type") && init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(backendUrl(path), {
    ...init,
    headers,
    cache: "no-store"
  });
}

export async function likePost(postId: string) {
  return apiRequest(`/api/posts/${postId}/like`, { method: "POST" });
}

export async function unlikePost(postId: string) {
  return apiRequest(`/api/posts/${postId}/like`, { method: "DELETE" });
}

export async function deletePost(postId: string) {
  return apiRequest(`/api/posts/${postId}`, { method: "DELETE" });
}

export async function updatePost(postId: string, content: string, imageUrl?: string) {
  return apiRequest(`/api/posts/${postId}`, {
    method: "PATCH",
    body: JSON.stringify({ content, image_url: imageUrl })
  });
}

export async function addComment(postId: string, content: string) {
  return apiRequest(`/api/posts/${postId}/comments`, {
    method: "POST",
    body: JSON.stringify({ content })
  });
}

export async function deleteComment(postId: string, commentId: string) {
  return apiRequest(`/api/posts/${postId}/comments/${commentId}`, { method: "DELETE" });
}

export async function followUser(userId: string) {
  return apiRequest(`/api/users/${userId}/follow`, { method: "POST" });
}

export async function unfollowUser(userId: string) {
  return apiRequest(`/api/users/${userId}/follow`, { method: "DELETE" });
}

export async function updateProfile(patch: {
  bio?: string;
  avatar_url?: string;
  website?: string;
  location?: string;
}) {
  return apiRequest("/api/users/me", {
    method: "PATCH",
    body: JSON.stringify(patch)
  });
}
