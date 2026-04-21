import { 
  createPost, 
  deletePost, 
  getPost, 
  listPosts, 
  updatePost,
  feedForUser,
  getCurrentUserFromRequest,
  likePost,
  unlikePost,
  listComments,
  addComment,
  deleteComment
} from "../lib/backend";
import { errorJson, responseJson, readJson } from "../lib/api";

function parseId(pathname: string, pattern: RegExp) {
  const match = pathname.match(pattern);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function handlePostRoutes(request: Request, pathname: string, method: string) {
  if (pathname === "/api/posts" && method === "GET") {
    const viewer = await getCurrentUserFromRequest(request);
    const url = new URL(request.url);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 20)));
    const offset = Math.max(0, Number(url.searchParams.get("offset") ?? 0));
    return responseJson({ results: await listPosts(viewer?.id, limit, offset) });
  }

  if (pathname === "/api/posts" && method === "POST") {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    const body = (await readJson(request)) as Record<string, unknown>;
    const content = String(body.content ?? "").trim();
    const image_url = String(body.image_url ?? "");
    if (!content || content.length > 280) return errorJson("Content must be 1-280 characters", 400);
    return responseJson({ post: await createPost(user.id, content, image_url) }, 201);
  }

  const postId = parseId(pathname, /^\/api\/posts\/([^/]+)$/);
  if (postId && method === "GET") {
    const viewer = await getCurrentUserFromRequest(request);
    const post = await getPost(postId, viewer?.id);
    if (!post) return errorJson("Post not found", 404);
    return responseJson({ post });
  }
  if (postId && (method === "PATCH" || method === "PUT")) {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    const body = (await readJson(request)) as Record<string, unknown>;
    const post = await updatePost(postId, user.id, {
      content: typeof body.content === "string" ? body.content : undefined,
      image_url: typeof body.image_url === "string" ? body.image_url : undefined
    });
    if (!post) return errorJson("Post not found", 404);
    return responseJson({ post });
  }
  if (postId && method === "DELETE") {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    if (!(await deletePost(postId, user.id))) return errorJson("Post not found", 404);
    return responseJson({ success: true });
  }

  const likeId = parseId(pathname, /^\/api\/posts\/([^/]+)\/like$/);
  if (likeId && method === "POST") {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    if (!(await getPost(likeId))) return errorJson("Post not found", 404);
    await likePost(likeId, user.id);
    return responseJson({ success: true });
  }
  if (likeId && method === "DELETE") {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    await unlikePost(likeId, user.id);
    return responseJson({ success: true });
  }

  const commentsId = parseId(pathname, /^\/api\/posts\/([^/]+)\/comments$/);
  if (commentsId && method === "GET") {
    if (!(await getPost(commentsId))) return errorJson("Post not found", 404);
    return responseJson({ results: await listComments(commentsId) });
  }
  if (commentsId && method === "POST") {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    if (!(await getPost(commentsId))) return errorJson("Post not found", 404);
    const body = (await readJson(request)) as Record<string, unknown>;
    const content = String(body.content ?? "").trim();
    if (!content) return errorJson("Comment cannot be empty", 400);
    return responseJson({ comment: await addComment(commentsId, user.id, content) }, 201);
  }

  const commentMatch = pathname.match(/^\/api\/posts\/([^/]+)\/comments\/([^/]+)$/);
  if (commentMatch && method === "DELETE") {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    const postId = decodeURIComponent(commentMatch[1]);
    const commentId = decodeURIComponent(commentMatch[2]);
    if (!(await deleteComment(postId, commentId, user.id))) return errorJson("Comment not found", 404);
    return responseJson({ success: true });
  }

  if (pathname === "/api/feed" && method === "GET") {
    const viewer = await getCurrentUserFromRequest(request);
    return responseJson({ results: await feedForUser(viewer?.id) });
  }

  return null;
}
