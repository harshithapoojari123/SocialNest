import { handleAuthRoutes } from "@/backend/routes/auth";
import { handleUserRoutes } from "@/backend/routes/users";
import { handlePostRoutes } from "@/backend/routes/posts";
import { handleUploadRoutes } from "@/backend/routes/uploads";

async function handle(req: Request) {
  const url = new URL(req.url);
  const pathname = url.pathname;
  const method = req.method;

  // Delegate to modular route handlers
  const authResponse = await handleAuthRoutes(req, pathname, method);
  if (authResponse) return authResponse;

  const userResponse = await handleUserRoutes(req, pathname, method);
  if (userResponse) return userResponse;

  const postResponse = await handlePostRoutes(req, pathname, method);
  if (postResponse) return postResponse;

  const uploadResponse = await handleUploadRoutes(req, pathname, method);
  if (uploadResponse) return uploadResponse;

  return Response.json({ error: "Not found" }, { status: 404 });
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const PUT = handle;
export const DELETE = handle;
export const OPTIONS = handle;
