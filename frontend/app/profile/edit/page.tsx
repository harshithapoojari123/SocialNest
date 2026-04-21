"use client";

import { useEffect, useState, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth-guard";
import type { UserProfile } from "@/lib/types";
import { apiRequest, updateProfile } from "@/lib/frontend-api";
import { Upload, Link as LinkIcon } from "lucide-react";

export default function EditProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [website, setWebsite] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [uploadMode, setUploadMode] = useState<"link" | "file">("file");

  useEffect(() => {
    apiRequest("/api/users/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          setBio(data.user.bio || "");
          setAvatarUrl(data.user.avatar_url || "");
          setWebsite(data.user.website || "");
          setLocation(data.user.location || "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAvatarFile(e.target.files?.[0] ?? null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);

    try {
      let finalAvatarUrl = avatarUrl;

      // Handle file upload if in file mode and file is selected
      if (uploadMode === "file" && avatarFile) {
        const formData = new FormData();
        formData.set("file", avatarFile);
        const uploadRes = await apiRequest("/api/uploads/image", {
          method: "POST",
          body: formData
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) throw new Error(uploadData.error || "Avatar upload failed");
        finalAvatarUrl = uploadData.url;
      }

      const res = await updateProfile({ bio, avatar_url: finalAvatarUrl, website, location });
      if (res.ok) {
        setStatus("Profile updated successfully!");
        setTimeout(() => {
          if (user) router.push(`/profile/${user.id}`);
        }, 1500);
      } else {
        const data = await res.json();
        setStatus(data.error || "Failed to update profile");
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AuthGuard>
        <div className="flex items-center justify-center py-20 text-slate-400">Loading settings...</div>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-amber-300">Settings</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">Edit Profile</h1>
            <p className="mt-2 text-slate-400">Update your public information.</p>
          </div>
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-amber-400 text-xl font-bold text-slate-950">
            {avatarFile ? (
              <img src={URL.createObjectURL(avatarFile)} alt="Preview" className="h-full w-full object-cover" />
            ) : avatarUrl ? (
              <img src={avatarUrl} alt="Current" className="h-full w-full object-cover" />
            ) : (
              user?.first_name[0]
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="glass space-y-6 rounded-[2.5rem] p-8 shadow-soft">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Avatar (Profile Picture)
            </label>
            <div className="mb-4 flex gap-2">
              <button
                type="button"
                onClick={() => setUploadMode("file")}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium transition ${
                  uploadMode === "file" ? "bg-amber-400 text-slate-950" : "bg-white/5 text-slate-400 hover:bg-white/10"
                }`}
              >
                <Upload className="h-4 w-4" /> Upload
              </button>
              <button
                type="button"
                onClick={() => setUploadMode("link")}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium transition ${
                  uploadMode === "link" ? "bg-amber-400 text-slate-950" : "bg-white/5 text-slate-400 hover:bg-white/10"
                }`}
              >
                <LinkIcon className="h-4 w-4" /> URL Link
              </button>
            </div>
            {uploadMode === "file" ? (
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none file:mr-4 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-1 file:text-xs file:font-semibold file:text-white"
              />
            ) : (
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none transition focus:border-amber-300/50"
              />
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200" htmlFor="bio">
              Bio
            </label>
            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about yourself..."
              rows={4}
              maxLength={160}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-amber-300/50"
            />
            <p className="mt-1 text-right text-xs text-slate-500">{bio.length}/160</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200" htmlFor="location">
                Location
              </label>
              <input
                id="location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="San Francisco, CA"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-amber-300/50"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200" htmlFor="website">
                Website
              </label>
              <input
                id="website"
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://yourlink.com"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-amber-300/50"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4">
            {status && (
              <p className={`text-sm font-medium ${status.includes("success") ? "text-emerald-400" : "text-rose-400"}`}>
                {status}
              </p>
            )}
            <div className="flex gap-4 ml-auto">
              <button
                type="button"
                onClick={() => user && router.push(`/profile/${user.id}`)}
                className="rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-amber-400 px-8 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </form>
      </main>
    </AuthGuard>
  );
}
