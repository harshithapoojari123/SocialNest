"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authChangeEvent } from "@/lib/auth-constants";
import { clearAuthToken, getAuthToken } from "@/lib/auth-client";
import { apiRequest } from "@/lib/frontend-api";

const navItems = [
  { href: "/feed", label: "Feed" },
  { href: "/explore", label: "Explore" },
  { href: "/posts/new", label: "Create" },
  { href: "/profile", label: "Profile" },
  { href: "/login", label: "Login" },
  { href: "/register", label: "Register" }
];

export function SiteHeader() {
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    const syncAuth = () => setAuthed(Boolean(getAuthToken()));
    syncAuth();
    window.addEventListener(authChangeEvent, syncAuth);
    return () => window.removeEventListener(authChangeEvent, syncAuth);
  }, []);

  async function handleLogout() {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } catch {
      // best-effort logout
    }
    clearAuthToken();
    window.location.href = "/";
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/70 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20">
            SC
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-300">SocialConnect</p>
            <p className="text-sm text-slate-400">A calmer social network shell</p>
          </div>
        </div>
        <nav className="hidden gap-5 md:flex">
          {navItems
            .filter((item) => (authed ? item.href !== "/login" && item.href !== "/register" : item.href === "/login" || item.href === "/register"))
            .map((item) => (
              <Link key={item.href} href={item.href} className="text-sm text-slate-300 transition hover:text-white">
                {item.label}
              </Link>
            ))}
          {authed ? (
            <button onClick={handleLogout} className="text-sm text-slate-300 transition hover:text-white">
              Logout
            </button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
