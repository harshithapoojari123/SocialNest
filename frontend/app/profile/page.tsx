"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth-guard";
import { apiRequest } from "@/lib/frontend-api";

export default function ProfileRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    apiRequest("/api/users/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user?.id) {
          router.replace(`/profile/${data.user.id}`);
        }
      });
  }, [router]);

  return (
    <AuthGuard>
      <main className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-4 py-16 text-slate-300">
        Redirecting to your profile...
      </main>
    </AuthGuard>
  );
}
