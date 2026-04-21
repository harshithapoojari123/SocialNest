"use client";

import { useEffect, useState } from "react";
import { PostCard } from "@/components/post-card";
import { AuthGuard } from "@/components/auth-guard";
import type { FeedPost, UserProfile } from "@/lib/types";
import { apiRequest } from "@/lib/frontend-api";

export default function FeedPage() {
  const [feed, setFeed] = useState<FeedPost[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    
    // Fetch user and feed in parallel
    Promise.all([
      apiRequest("/api/users/me").then(res => res.ok ? res.json() : { user: null }),
      apiRequest("/api/feed").then(res => res.ok ? res.json() : { results: [] })
    ]).then(([userData, feedData]) => {
      if (active) {
        setUser(userData.user);
        setFeed(feedData.results ?? []);
      }
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AuthGuard>
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-12">
          <p className="text-sm uppercase tracking-[0.28em] text-amber-300">Social Feed</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Recent updates from the community
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-400">
            Stay connected with the latest posts, comments, and interactions.
          </p>
        </div>
        
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <p className="text-slate-400 animate-pulse text-lg">Loading your feed...</p>
          </div>
        ) : (
          <div className="grid gap-8">
            {feed.map((post) => (
              <PostCard 
                key={post.id} 
                post={post} 
                currentUserId={user?.id} 
                onDelete={(id) => setFeed(feed.filter(p => p.id !== id))}
              />
            ))}
            {feed.length === 0 && (
              <div className="rounded-[2rem] border border-white/5 bg-white/5 px-10 py-20 text-center">
                <p className="text-lg text-slate-300">No posts to show yet.</p>
                <p className="mt-2 text-slate-500 text-sm">Be the first to share something with the world!</p>
              </div>
            )}
          </div>
        )}
      </main>
    </AuthGuard>
  );
}
