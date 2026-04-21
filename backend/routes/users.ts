import { 
  getCurrentUserFromRequest, 
  getUserById, 
  listUsers, 
  updateOwnProfile,
  followUser,
  unfollowUser,
  listFollowers,
  listFollowing
} from "../lib/backend";
import { errorJson, responseJson, readJson } from "../lib/api";

function parseId(pathname: string, pattern: RegExp) {
  const match = pathname.match(pattern);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function handleUserRoutes(request: Request, pathname: string, method: string) {
  if (pathname === "/api/users" && method === "GET") {
    return responseJson({ results: await listUsers() });
  }

  if (pathname === "/api/users/me" && method === "GET") {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    return responseJson({ user });
  }

  if (pathname === "/api/users/me" && (method === "PATCH" || method === "PUT")) {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    const body = (await readJson(request)) as Record<string, unknown>;
    const updated = await updateOwnProfile(user.id, {
      bio: typeof body.bio === "string" ? body.bio : undefined,
      avatar_url: typeof body.avatar_url === "string" ? body.avatar_url : undefined,
      website: typeof body.website === "string" ? body.website : undefined,
      location: typeof body.location === "string" ? body.location : undefined
    });
    return responseJson({ user: updated });
  }

  const userId = parseId(pathname, /^\/api\/users\/([^/]+)$/);
  if (userId && method === "GET") {
    const user = await getUserById(userId);
    if (!user) return errorJson("User not found", 404);
    return responseJson({ user });
  }

  const followUserId = parseId(pathname, /^\/api\/users\/([^/]+)\/follow$/);
  if (followUserId && method === "POST") {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    if (user.id === followUserId) return errorJson("You cannot follow yourself", 400);
    if (!(await getUserById(followUserId))) return errorJson("User not found", 404);
    await followUser(user.id, followUserId);
    return responseJson({ success: true });
  }
  if (followUserId && method === "DELETE") {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    await unfollowUser(user.id, followUserId);
    return responseJson({ success: true });
  }

  const followersId = parseId(pathname, /^\/api\/users\/([^/]+)\/followers$/);
  if (followersId && method === "GET") {
    if (!(await getUserById(followersId))) return errorJson("User not found", 404);
    return responseJson({ results: await listFollowers(followersId) });
  }

  const followingId = parseId(pathname, /^\/api\/users\/([^/]+)\/following$/);
  if (followingId && method === "GET") {
    if (!(await getUserById(followingId))) return errorJson("User not found", 404);
    return responseJson({ results: await listFollowing(followingId) });
  }

  return null;
}
