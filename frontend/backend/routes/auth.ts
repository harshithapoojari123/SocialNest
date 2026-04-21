import { registerUser, loginUser, logoutUser } from "../lib/backend";
import { errorJson, responseJson, readJson, usernameRule } from "../lib/api";

export async function handleAuthRoutes(request: Request, pathname: string, method: string) {
  if (pathname === "/api/auth/register" && method === "POST") {
    const body = (await readJson(request)) as Record<string, unknown>;
    const { email, username, password, first_name, last_name } = body as Record<string, string>;
    
    if (!email || !username || !password || !first_name || !last_name) {
      return errorJson("Missing required fields", 400);
    }
    
    if (!usernameRule.test(username)) {
      return errorJson("Username must be 3-30 chars and use letters, numbers, or underscore", 400);
    }
    
    try {
      return responseJson(await registerUser({ email, username, password, first_name, last_name }), 201);
    } catch (error) {
      return errorJson(error instanceof Error ? error.message : "Registration failed", 400);
    }
  }

  if (pathname === "/api/auth/login" && method === "POST") {
    const body = (await readJson(request)) as Record<string, unknown>;
    const identity = String(body.identity ?? body.email ?? body.username ?? "").trim();
    const password = String(body.password ?? "");
    
    try {
      return responseJson(await loginUser({ identity, password }));
    } catch (error) {
      return errorJson(error instanceof Error ? error.message : "Invalid credentials", 401);
    }
  }

  if (pathname === "/api/auth/logout" && method === "POST") {
    return responseJson(await logoutUser(request));
  }

  return null;
}
