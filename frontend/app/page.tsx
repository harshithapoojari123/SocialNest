import Link from "next/link";
import { PostCard } from "@/components/post-card";
import { backendUrl } from "@/lib/frontend-api";
import type { FeedPost } from "@/lib/types";

const featureBlocks = [
  { title: "JWT auth surface", text: "Register, login, logout, and token-based session handling." },
  { title: "Profiles", text: "Bio, avatar URL, website, location, and follower stats." },
  { title: "Posts", text: "Text content, single image support, likes, comments, and delete/edit flows." },
  { title: "Feed", text: "Chronological feed that can later be filtered to followed accounts." }
];

export default async function HomePage() {
  const feed = await loadFeed();

  return (
    <main className="relative">
      <div className="absolute inset-0 -z-10 grid-mesh opacity-30" />
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-20">
        <div className="space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/10 px-4 py-2 text-sm text-amber-100">
            SocialConnect
            <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
            Next.js social app starter
          </div>
          <div className="space-y-5">
            <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-white sm:text-6xl">
              Build a calmer, cleaner social experience with SocialConnect.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-slate-300">
              A polished scaffold for profiles, posts, likes, comments, follows, and a personalized feed. The
              interface is ready for Supabase and JWT-backed production wiring.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/feed"
              className="rounded-full bg-amber-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              Open feed
            </Link>
            <Link
              href="/posts/new"
              className="rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Create a post
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {featureBlocks.map((feature) => (
              <div key={feature.title} className="glass rounded-3xl p-5">
                <h2 className="text-base font-semibold text-white">{feature.title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-300">{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="glass rounded-[2rem] p-5 shadow-soft">
          <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/60 p-4">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.22em] text-amber-300">Live preview</p>
                <p className="text-sm text-slate-400">Feed and social interactions</p>
              </div>
              <div className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-300">
                Chronological
              </div>
            </div>
            <div className="space-y-4">
              <HomeFeed feed={feed} />
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["Users", "Registration, login, profile edits, and user listings."],
            ["Content", "Posts, single-image upload support, likes, and comments."],
            ["Connections", "Optional follow/unfollow and follower-based feed logic."]
          ].map(([title, text]) => (
            <div key={title} className="glass rounded-3xl p-6">
              <p className="text-sm uppercase tracking-[0.2em] text-amber-300">{title}</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

async function loadFeed(): Promise<FeedPost[]> {
  try {
    const response = await fetch(backendUrl("/api/feed"), { cache: "no-store" });
    if (!response.ok) return [];
    const data = (await response.json()) as { results?: FeedPost[] };
    return data.results ?? [];
  } catch {
    return [];
  }
}

function HomeFeed({ feed }: { feed: FeedPost[] }) {
  return (
    <>
      {feed.slice(0, 2).map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </>
  );
}
