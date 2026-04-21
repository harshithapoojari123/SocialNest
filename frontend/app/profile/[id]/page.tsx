"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AuthGuard } from "@/components/auth-guard";
import type { UserProfile, FeedPost } from "@/lib/types";
import { apiRequest, followUser, unfollowUser } from "@/lib/frontend-api";
import { PostCard } from "@/components/post-card";
import { clsx } from "clsx";

export default function UserProfilePage() {
  const params = useParams();
  const userId = params.id as string;
  
  const [user, setUser] = useState<UserProfile | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    
    let active = true;
    
    Promise.all([
      apiRequest(`/api/users/${userId}`).then(res => res.json()),
      apiRequest(`/api/users/me`).then(res => res.ok ? res.json() : { user: null }),
      apiRequest(`/api/posts`).then(res => res.json()) // Ideally filtered by user, but let's see
    ]).then(([userData, meData, postsData]) => {
      if (active) {
        setUser(userData.user);
        setCurrentUser(meData.user);
        // Filter posts by user id
        setPosts((postsData.results ?? []).filter((p: FeedPost) => p.author_id === userId));
        
        // Check if current user follows this user
        // We might need a separate endpoint for this or check followers list
        // For now, let's assume we can check followers
        apiRequest(`/api/users/${userId}/followers`).then(res => res.json()).then(data => {
            if (active && meData.user) {
                const isFollowed = (data.results ?? []).some((f: UserProfile) => f.id === meData.user.id);
                setIsFollowing(isFollowed);
            }
        });
      }
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [userId]);

  const handleFollowToggle = async () => {
    if (!user || !currentUser) return;
    
    const originalFollowing = isFollowing;
    setIsFollowing(!originalFollowing);
    
    try {
      const res = originalFollowing ? await unfollowUser(userId) : await followUser(userId);
      if (!res.ok) throw new Error("Action failed");
    } catch (err) {
      setIsFollowing(originalFollowing);
    }
  };

  if (loading) {
    return (
      <AuthGuard>
        <div className="flex items-center justify-center py-20">
          <p className="text-slate-400 animate-pulse">Loading profile...</p>
        </div>
      </AuthGuard>
    );
  }

  if (!user) {
    return (
      <AuthGuard>
        <div className="mx-auto max-w-3xl py-20 text-center text-white">
          <h1 className="text-2xl font-bold">User not found</h1>
        </div>
      </AuthGuard>
    );
  }

  const isMe = currentUser?.id === userId;

  return (
    <AuthGuard>
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="glass overflow-hidden rounded-[2.5rem]">
          <div className="h-48 bg-gradient-to-r from-amber-400/20 to-slate-800" />
          <div className="px-8 pb-8">
            <div className="-mt-16 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
              <div className="flex items-end gap-6">
                <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-[2.5rem] border-8 border-slate-950 bg-amber-400 text-4xl font-bold text-slate-950 shadow-soft">
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt="Avatar" className="h-full w-full object-cover" />
                  ) : (
                    <>
                      {user.first_name[0]}
                      {user.last_name[0]}
                    </>
                  )}
                </div>
                <div className="pb-2">
                  <h1 className="text-3xl font-bold text-white">
                    {user.first_name} {user.last_name}
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <p className="text-lg text-slate-400">@{user.username}</p>
                    {user.location && (
                      <span className="text-sm text-slate-500">📍 {user.location}</span>
                    )}
                    {user.website && (
                      <a
                        href={user.website.startsWith("http") ? user.website : `https://${user.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium text-amber-300 hover:underline"
                      >
                        🔗 {user.website.replace(/^https?:\/\//, "")}
                      </a>
                    )}
                  </div>
                </div>
              </div>
              
              {!isMe && (
                <button
                  onClick={handleFollowToggle}
                  className={clsx(
                    "rounded-full px-8 py-3 text-sm font-semibold transition",
                    isFollowing 
                      ? "border border-white/20 bg-white/5 text-white hover:bg-white/10" 
                      : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                  )}
                >
                  {isFollowing ? "Unfollow" : "Follow"}
                </button>
              )}

              {isMe && (
                <Link
                  href="/profile/edit"
                  className="rounded-full border border-white/20 bg-white/5 px-8 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Edit Profile
                </Link>
              )}
            </div>
            
            <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
              <div className="space-y-8">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-widest text-amber-300/60">Bio</h3>
                  <p className="mt-2 text-lg leading-relaxed text-slate-200">
                    {user.bio || "This user hasn't shared a bio yet."}
                  </p>
                </div>
                
                <div className="space-y-6">
                  <h3 className="text-sm font-semibold uppercase tracking-widest text-amber-300/60">Posts</h3>
                  {posts.map(post => (
                    <PostCard 
                      key={post.id} 
                      post={post} 
                      currentUserId={currentUser?.id} 
                      onDelete={(id) => setPosts(posts.filter(p => p.id !== id))}
                    />
                  ))}
                  {posts.length === 0 && (
                    <p className="text-slate-500 italic">No posts yet.</p>
                  )}
                </div>
              </div>
              
              <div className="space-y-6">
                <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-widest text-amber-300/60 text-center">Stats</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-white">{user.posts_count}</p>
                      <p className="text-xs text-slate-400 uppercase tracking-tighter">Posts</p>
                    </div>
                    <div className="h-px bg-white/10" />
                    <div className="text-center">
                      <p className="text-2xl font-bold text-white">{user.followers_count}</p>
                      <p className="text-xs text-slate-400 uppercase tracking-tighter">Followers</p>
                    </div>
                    <div className="h-px bg-white/10" />
                    <div className="text-center">
                      <p className="text-2xl font-bold text-white">{user.following_count}</p>
                      <p className="text-xs text-slate-400 uppercase tracking-tighter">Following</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </AuthGuard>
  );
}

