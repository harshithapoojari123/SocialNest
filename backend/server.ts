import http from "http";
import fs from "fs";
import path from "path";
import { URL } from "url";

import { handleAuthRoutes } from "./routes/auth";
import { handleUserRoutes } from "./routes/users";
import { handlePostRoutes } from "./routes/posts";
import { handleUploadRoutes } from "./routes/uploads";

function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator < 0) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim();
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(process.cwd(), "backend", ".env.local"));
loadEnvFile(path.join(process.cwd(), "backend", ".env"));

const port = Number(process.env.BACKEND_PORT ?? 4000);
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";

function withCors(response: Response) {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", frontendOrigin);
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  headers.set("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

async function handleRoute(request: Request, rawPathname: string, method: string): Promise<Response> {
  // Support trailing slashes by normalizing the pathname
  const pathname = rawPathname === "/" ? "/" : rawPathname.replace(/\/+$/, "");

  // Delegate to modular route handlers
  const authResponse = await handleAuthRoutes(request, pathname, method);
  if (authResponse) return authResponse;

  const userResponse = await handleUserRoutes(request, pathname, method);
  if (userResponse) return userResponse;

  const postResponse = await handlePostRoutes(request, pathname, method);
  if (postResponse) return postResponse;

  const uploadResponse = await handleUploadRoutes(request, pathname, method);
  if (uploadResponse) return uploadResponse;

  return withCors(Response.json({ error: "Not found" }, { status: 404 }));
}

const server = http.createServer(async (req, res) => {
  if (!req.url || !req.method) {
    res.writeHead(400).end("Bad request");
    return;
  }

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": frontendOrigin,
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS"
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${port}`);
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const request = new Request(url.toString(), {
    method: req.method,
    headers: req.headers as HeadersInit,
    body: body && !["GET", "HEAD"].includes(req.method) ? body : undefined
  });

  try {
    const response = withCors(await handleRoute(request, url.pathname, req.method.toUpperCase()));
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Server error";
    const response = withCors(Response.json({ error: message }, { status: 500 }));
    res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    res.end(Buffer.from(await response.arrayBuffer()));
  }
});

server.listen(port, () => {
  console.log(`SocialConnect backend running on http://localhost:${port}`);
});
