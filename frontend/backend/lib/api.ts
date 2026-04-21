import { db } from "./mock-db";
import type { FeedPost, Post, UserProfile } from "./types";

export const usernameRule = /^[A-Za-z0-9_]{3,30}$/;
export const imageTypes = new Set(["image/jpeg", "image/png"]);
export const maxImageSize = 2 * 1024 * 1024;

export function responseJson(data: unknown, status = 200) {
  return Response.json(data, { status });
}

export function errorJson(message: string, status = 400, details?: Record<string, string[]>) {
  return responseJson({ error: message, details }, status);
}

export async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export function authUser(request: Request) {
  const header = request.headers.get("authorization") ?? request.headers.get("Authorization");
  return db.userFromToken(header);
}

export function formatPost(post: Post, viewerId?: string): FeedPost {
  const author = db.users.get(post.author_id);
  if (!author) throw new Error("Author not found");
  return {
    ...post,
    author: {
      id: author.id,
      username: author.username,
      first_name: author.first_name,
      last_name: author.last_name,
      avatar_url: author.avatar_url,
      bio: author.bio
    },
    liked_by_me: viewerId ? db.likedBy(post.id, viewerId) : false,
    comments: db.commentsFor(post.id)
  };
}

export function sortedFeed(viewerId?: string) {
  return [...db.posts.values()]
    .filter((post) => post.is_active)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((post) => formatPost(post, viewerId));
}

export function publicUsers(): UserProfile[] {
  return [...db.users.values()].map((user) => db.publicUser(user));
}
