import crypto from "crypto";
import type { Comment, Post, UserProfile } from "./types";

type UserRecord = UserProfile & {
  password_hash: string;
  password_salt: string;
};

type FollowRecord = {
  follower: string;
  following: string;
  created_at: string;
};

const now = () => new Date().toISOString();
const uid = () => crypto.randomBytes(8).toString("hex");

const hashPassword = (password: string, salt: string) =>
  crypto.pbkdf2Sync(password, salt, 120_000, 64, "sha512").toString("hex");

const makeUser = (
  email: string,
  username: string,
  password: string,
  first_name: string,
  last_name: string,
  bio = "",
  avatar_url = ""
): UserRecord => {
  const salt = crypto.randomBytes(16).toString("hex");
  const password_hash = hashPassword(password, salt);
  return {
    id: uid(),
    email,
    username,
    first_name,
    last_name,
    bio,
    avatar_url,
    website: "",
    location: "",
    posts_count: 0,
    followers_count: 0,
    following_count: 0,
    last_login: null,
    password_hash,
    password_salt: salt
  };
};

const users = new Map<string, UserRecord>();
const posts = new Map<string, Post>();
const comments = new Map<string, Comment>();
const likes = new Set<string>();
const follows: FollowRecord[] = [];
const followKey = (follower: string, following: string) => `${follower}:${following}`;
const likeKey = (postId: string, userId: string) => `${postId}:${userId}`;

const seedUsers = [
  makeUser("ava@socialnest.app", "ava_park", "password123", "Ava", "Park", "Designing better feeds."),
  makeUser("noah@socialnest.app", "noah_code", "password123", "Noah", "Kim", "Building in public."),
  makeUser("mila@socialnest.app", "mila_writes", "password123", "Mila", "Shah", "Product storytelling and community.")
];

for (const user of seedUsers) {
  users.set(user.id, user);
}

const seedPosts = [
  {
    author_id: seedUsers[0].id,
    content: "Shipping SocialNest with a crisp feed, simple profiles, and enough social tools to feel real.",
    image_url: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80"
  },
  {
    author_id: seedUsers[1].id,
    content: "Working on auth, profiles, and a clean content flow today. Keeping the core interaction fast and readable.",
    image_url: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80"
  },
  {
    author_id: seedUsers[2].id,
    content: "A good social app should feel calm, not noisy. SocialNest aims for that balance.",
    image_url: ""
  }
];

for (const seed of seedPosts) {
  const id = uid();
  const created_at = now();
  const post: Post = {
    id,
    author_id: seed.author_id,
    content: seed.content,
    image_url: seed.image_url,
    created_at,
    updated_at: created_at,
    is_active: true,
    like_count: 0,
    comment_count: 0
  };
  posts.set(id, post);
  const author = users.get(seed.author_id);
  if (author) {
    author.posts_count += 1;
  }
}

const sessionTokens = new Map<string, string>();

export const db = {
  users,
  posts,
  comments,
  likes,
  follows,
  sessionTokens,
  uid,
  now,
  makeUser,
  hashPassword,
  verifyPassword(password: string, user: UserRecord) {
    return hashPassword(password, user.password_salt) === user.password_hash;
  },
  publicUser(user: UserRecord): UserProfile {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      first_name: user.first_name,
      last_name: user.last_name,
      bio: user.bio,
      avatar_url: user.avatar_url,
      website: user.website,
      location: user.location,
      posts_count: user.posts_count,
      followers_count: user.followers_count,
      following_count: user.following_count,
      last_login: user.last_login
    };
  },
  tokenFor(userId: string) {
    const token = crypto.createHash("sha256").update(`${userId}:${uid()}:${now()}`).digest("hex");
    sessionTokens.set(token, userId);
    return token;
  },
  userFromToken(token: string | null | undefined) {
    if (!token) return null;
    const raw = token.replace(/^Bearer\s+/i, "");
    const userId = sessionTokens.get(raw);
    return userId ? users.get(userId) ?? null : null;
  },
  userByIdentity(identity: string) {
    const normalized = identity.trim().toLowerCase();
    for (const user of users.values()) {
      if (user.email.toLowerCase() === normalized || user.username.toLowerCase() === normalized) {
        return user;
      }
    }
    return null;
  },
  getFollowers(userId: string) {
    return follows.filter((follow) => follow.following === userId).map((follow) => users.get(follow.follower)).filter(Boolean) as UserRecord[];
  },
  getFollowing(userId: string) {
    return follows.filter((follow) => follow.follower === userId).map((follow) => users.get(follow.following)).filter(Boolean) as UserRecord[];
  },
  isFollowing(follower: string, following: string) {
    return follows.some((follow) => follow.follower === follower && follow.following === following);
  },
  addFollow(follower: string, following: string) {
    if (!follows.some((follow) => follow.follower === follower && follow.following === following)) {
      follows.push({ follower, following, created_at: now() });
      const source = users.get(follower);
      const target = users.get(following);
      if (source) source.following_count += 1;
      if (target) target.followers_count += 1;
    }
  },
  removeFollow(follower: string, following: string) {
    const index = follows.findIndex((follow) => followKey(follow.follower, follow.following) === followKey(follower, following));
    if (index >= 0) {
      follows.splice(index, 1);
      const source = users.get(follower);
      const target = users.get(following);
      if (source) source.following_count = Math.max(0, source.following_count - 1);
      if (target) target.followers_count = Math.max(0, target.followers_count - 1);
    }
  },
  addLike(postId: string, userId: string) {
    const key = likeKey(postId, userId);
    if (!likes.has(key)) {
      likes.add(key);
      const post = posts.get(postId);
      if (post) post.like_count += 1;
    }
  },
  removeLike(postId: string, userId: string) {
    const key = likeKey(postId, userId);
    if (likes.delete(key)) {
      const post = posts.get(postId);
      if (post) post.like_count = Math.max(0, post.like_count - 1);
    }
  },
  likedBy(postId: string, userId: string) {
    return likes.has(likeKey(postId, userId));
  },
  commentsFor(postId: string) {
    return [...comments.values()].filter((comment) => comment.post_id === postId).sort((a, b) => a.created_at.localeCompare(b.created_at));
  }
};
