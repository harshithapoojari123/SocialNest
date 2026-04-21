"use client";

import { useEffect, useState } from "react";
import { PostCard } from "@/components/post-card";
import { AuthGuard } from "@/components/auth-guard";
import type { FeedPost, UserProfile } from "@/lib/types";
import { apiRequest } from "@/lib/frontend-api";

export default function ExplorePage() {
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    
    Promise.all([
      apiRequest("/api/users/me").then(res => res.ok ? res.json() : { user: null }),
      apiRequest("/api/posts").then(res => res.ok ? res.json() : { results: [] })
    ]).then(([userData, postsData]) => {
      if (active) {
        setUser(userData.user);
        setPosts(postsData.results ?? []);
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
          <p className="text-sm uppercase tracking-[0.28em] text-amber-300">Explore</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Discover what's happening
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-400">
            See the latest posts from everyone across the SocialNest community.
          </p>
        </div>
        
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <p className="text-slate-400 animate-pulse text-lg">Loading posts...</p>
          </div>
        ) : (
          <div className="grid gap-8">
            {posts.map((post) => (
              <PostCard 
                key={post.id} 
                post={post} 
                currentUserId={user?.id} 
                onDelete={(id) => setPosts(posts.filter(p => p.id !== id))}
              />
            ))}
            {posts.length === 0 && (
              <div className="rounded-[2rem] border border-white/5 bg-white/5 px-10 py-20 text-center">
                <p className="text-lg text-slate-300">No posts found.</p>
              </div>
            )}
          </div>
        )}
      </main>
    </AuthGuard>
  );
}
