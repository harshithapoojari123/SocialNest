import { getCurrentUserFromRequest } from "../lib/backend";
import { errorJson, responseJson } from "../lib/api";
import { getSupabaseAdminClient } from "../lib/supabase-server";

export async function handleUploadRoutes(request: Request, pathname: string, method: string) {
  if (pathname === "/api/uploads/image" && method === "POST") {
    const user = await getCurrentUserFromRequest(request);
    if (!user) return errorJson("Unauthorized", 401);
    const supabase = getSupabaseAdminClient();
    if (!supabase) return errorJson("Supabase not configured for storage", 400);
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return errorJson("File is required", 400);
    const allowedTypes = new Set(["image/jpeg", "image/png"]);
    if (!allowedTypes.has(file.type)) return errorJson("Only JPEG and PNG files are allowed", 400);
    if (file.size > 2 * 1024 * 1024) return errorJson("File must be 2MB or smaller", 400);
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "socialnest-media";
    const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error } = await supabase.storage.from(bucket).upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false
    });
    if (error) return errorJson(error.message, 400);
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return responseJson({ url: data.publicUrl });
  }

  return null;
}
