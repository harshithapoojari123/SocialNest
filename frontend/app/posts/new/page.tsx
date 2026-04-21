"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useState } from "react";
import { AuthGuard } from "@/components/auth-guard";
import { apiRequest } from "@/lib/frontend-api";

export default function NewPostPage() {
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);

    let imageUrl = "";
    if (imageFile) {
      const formData = new FormData();
      formData.set("file", imageFile);
      const uploadResponse = await apiRequest("/api/uploads/image", {
        method: "POST",
        body: formData
      });
      const uploadData = await uploadResponse.json();
      if (!uploadResponse.ok) {
        setStatus(uploadData?.error ?? "Image upload failed");
        return;
      }
      imageUrl = uploadData.url ?? "";
    }

    const response = await apiRequest("/api/posts", {
      method: "POST",
      body: JSON.stringify({ content, image_url: imageUrl })
    });
    const data = await response.json();
    if (!response.ok) {
      setStatus(data?.error ?? "Post creation failed");
      return;
    }

    setStatus("Post published");
    setContent("");
    setImageFile(null);
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    setImageFile(event.target.files?.[0] ?? null);
  }

  return (
    <AuthGuard>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-sm uppercase tracking-[0.28em] text-amber-300">Create</p>
          <h1 className="mt-2 text-3xl font-semibold text-white">Create a new post</h1>
          <p className="mt-2 text-slate-400">This form uploads to the backend and stores media in Supabase Storage.</p>
        </div>
        <form onSubmit={onSubmit} className="glass space-y-5 rounded-[2rem] p-6">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200" htmlFor="content">
              Content
            </label>
            <textarea
              id="content"
              name="content"
              maxLength={280}
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share something with SocialNest..."
              className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-amber-300/50"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200" htmlFor="image">
              Image file
            </label>
            <input
              id="image"
              type="file"
              accept="image/png,image/jpeg"
              onChange={onFileChange}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none transition file:mr-4 file:rounded-full file:border-0 file:bg-amber-400 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-slate-950 hover:file:bg-amber-300"
            />
          </div>
          {status ? <p className="text-sm text-slate-300">{status}</p> : null}
          <button className="rounded-full bg-amber-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300">
            Publish post
          </button>
        </form>
      </main>
    </AuthGuard>
  );
}
