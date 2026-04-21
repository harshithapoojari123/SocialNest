import type { Comment, FeedPost, UserProfile } from "./types";
import { db } from "./mock-db";
import { hasSupabaseConfig, getSupabaseAdminClient } from "./supabase-server";

type SupabaseProfileRow = {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  bio: string | null;
  avatar_url: string | null;
  website: string | null;
  location: string | null;
  posts_count: number | null;
  followers_count: number | null;
  following_count: number | null;
  last_login: string | null;
};

type SupabasePostRow = {
  id: string;
  author_id: string;
  content: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  is_active: boolean;
  like_count: number | null;
  comment_count: number | null;
};

type SupabaseCommentRow = {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
};

const now = () => new Date().toISOString();

function profileFromRow(row: SupabaseProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    first_name: row.first_name,
    last_name: row.last_name,
    bio: row.bio ?? "",
    avatar_url: row.avatar_url ?? "",
    website: row.website ?? "",
    location: row.location ?? "",
    posts_count: row.posts_count ?? 0,
    followers_count: row.followers_count ?? 0,
    following_count: row.following_count ?? 0,
    last_login: row.last_login
  };
}

async function getSupabaseUserProfileById(userId: string) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error || !data) return null;
  return profileFromRow(data as SupabaseProfileRow);
}

async function getSupabaseUserProfileByIdentity(identity: string) {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;
  const normalized = identity.trim().toLowerCase();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .or(`email.ilike.${normalized},username.ilike.${normalized}`)
    .maybeSingle();
  if (error || !data) return null;
  return profileFromRow(data as SupabaseProfileRow);
}

export async function getCurrentUserFromRequest(request: Request) {
  const header = request.headers.get("authorization") ?? request.headers.get("Authorization");
  const token = header?.replace(/^Bearer\s+/i, "");
  if (!token) return null;

  if (hasSupabaseConfig()) {
    const supabase = getSupabaseAdminClient();
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return null;
    return await getSupabaseUserProfileById(data.user.id);
  }

  return db.userFromToken(header);
}

export async function registerUser(input: {
  email: string;
  username: string;
  password: string;
  first_name: string;
  last_name: string;
}) {
  if (!hasSupabaseConfig()) {
    const user = db.makeUser(input.email, input.username, input.password, input.first_name, input.last_name);
    db.users.set(user.id, user);
    const token = db.tokenFor(user.id);
    return { access_token: token, user: db.publicUser(user) };
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) throw new Error("Supabase not configured");

  const { data: existing } = await supabase.from("profiles").select("id").or(`email.eq.${input.email},username.eq.${input.username}`).limit(1);
  if (existing && existing.length > 0) throw new Error("Email or username already exists");

  const { data: created, error } = await supabase.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      username: input.username,
      first_name: input.first_name,
      last_name: input.last_name
    }
  });
  if (error || !created.user) throw new Error(error?.message ?? "Failed to create user");

  const profileRow = {
    id: created.user.id,
    email: input.email,
    username: input.username,
    first_name: input.first_name,
    last_name: input.last_name,
    bio: "",
    avatar_url: "",
    website: "",
    location: "",
    posts_count: 0,
    followers_count: 0,
    following_count: 0,
    last_login: null
  };

  const { error: profileError } = await supabase.from("profiles").insert(profileRow);
  if (profileError) throw new Error(profileError.message);

  const { data: session, error: signInError } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password
  });
  if (signInError || !session.session) throw new Error(signInError?.message ?? "Failed to create session");

  return { access_token: session.session.access_token, user: profileFromRow(profileRow) };
}

export async function loginUser(input: { identity: string; password: string }) {
  if (!hasSupabaseConfig()) {
    const user = db.userByIdentity(input.identity);
    if (!user || !db.verifyPassword(input.password, user)) throw new Error("Invalid credentials");
    user.last_login = now();
    const token = db.tokenFor(user.id);
    return { access_token: token, user: db.publicUser(user) };
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) throw new Error("Supabase not configured");

  let email = input.identity;
  if (!input.identity.includes("@")) {
    const profile = await getSupabaseUserProfileByIdentity(input.identity);
    if (!profile) throw new Error("Invalid credentials");
    email = profile.email;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: input.password
  });
  if (error || !data.session || !data.user) throw new Error(error?.message ?? "Invalid credentials");

  const profile = await getSupabaseUserProfileById(data.user.id);
  if (!profile) throw new Error("Profile not found");

  await supabase.from("profiles").update({ last_login: now() }).eq("id", data.user.id);
  return { access_token: data.session.access_token, user: profile };
}

export async function logoutUser(request: Request) {
  if (!hasSupabaseConfig()) {
    const header = request.headers.get("authorization") ?? "";
    const token = header.replace(/^Bearer\s+/i, "");
    db.sessionTokens.delete(token);
  }
  return { success: true };
}

export async function listUsers(): Promise<UserProfile[]> {
  if (!hasSupabaseConfig()) return [...db.users.values()].map((user) => db.publicUser(user));
  const supabase = getSupabaseAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
  if (error || !data) return [];
  return data.map((row) => profileFromRow(row as SupabaseProfileRow));
}

export async function getUserById(userId: string): Promise<UserProfile | null> {
  if (!hasSupabaseConfig()) {
    const user = db.users.get(userId);
    return user ? db.publicUser(user) : null;
  }
  return await getSupabaseUserProfileById(userId);
}

export async function updateOwnProfile(userId: string, patch: Partial<Pick<UserProfile, "bio" | "avatar_url" | "website" | "location">>) {
  if (!hasSupabaseConfig()) {
    const user = db.users.get(userId);
    if (!user) return null;
    if (typeof patch.bio === "string") user.bio = patch.bio.slice(0, 160);
    if (typeof patch.avatar_url === "string") user.avatar_url = patch.avatar_url;
    if (typeof patch.website === "string") user.website = patch.website;
    if (typeof patch.location === "string") user.location = patch.location;
    return db.publicUser(user);
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("profiles")
    .update({
      bio: typeof patch.bio === "string" ? patch.bio.slice(0, 160) : undefined,
      avatar_url: typeof patch.avatar_url === "string" ? patch.avatar_url : undefined,
      website: typeof patch.website === "string" ? patch.website : undefined,
      location: typeof patch.location === "string" ? patch.location : undefined
    })
    .eq("id", userId)
    .select("*")
    .maybeSingle();
  if (error || !data) return null;
  return profileFromRow(data as SupabaseProfileRow);
}

export async function listPosts(viewerId?: string, limit = 20, offset = 0): Promise<FeedPost[]> {
  if (!hasSupabaseConfig()) {
    return [...db.posts.values()]
      .filter((post) => post.is_active)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(offset, offset + limit)
      .map((post) => {
        const author = db.users.get(post.author_id);
        if (!author) throw new Error("Author not found");
        return {
          ...post,
          author: {
            id: author.id,
            username: author.username,
            first_name: author.first_name,
            last_name: author.last_name,
            avatar_url: author.avatar_url,
            bio: author.bio
          },
          liked_by_me: viewerId ? db.likedBy(post.id, viewerId) : false,
          comments: db.commentsFor(post.id)
        };
      });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);
  if (error || !data) return [];
  const posts = data as SupabasePostRow[];
  const results: FeedPost[] = [];
  for (const post of posts) {
    const author = await getUserById(post.author_id);
    if (!author) continue;
    const comments = await listComments(post.id);
    const likedByMe = viewerId ? await isLikedBy(post.id, viewerId) : false;
    results.push({
      id: post.id,
      author_id: post.author_id,
      content: post.content,
      image_url: post.image_url ?? "",
      created_at: post.created_at,
      updated_at: post.updated_at,
      is_active: post.is_active,
      like_count: post.like_count ?? 0,
      comment_count: post.comment_count ?? 0,
      author: {
        id: author.id,
        username: author.username,
        first_name: author.first_name,
        last_name: author.last_name,
        avatar_url: author.avatar_url,
        bio: author.bio
      },
      liked_by_me: likedByMe,
      comments
    });
  }
  return results;
}

export async function getPost(postId: string, viewerId?: string) {
  if (!hasSupabaseConfig()) {
    const post = db.posts.get(postId);
    if (!post || !post.is_active) return null;
    const author = db.users.get(post.author_id);
    if (!author) return null;
    return {
      ...post,
      author: {
        id: author.id,
        username: author.username,
        first_name: author.first_name,
        last_name: author.last_name,
        avatar_url: author.avatar_url,
        bio: author.bio
      },
      liked_by_me: viewerId ? db.likedBy(post.id, viewerId) : false,
      comments: db.commentsFor(post.id)
    } satisfies FeedPost;
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("posts").select("*").eq("id", postId).maybeSingle();
  if (error || !data) return null;
  const author = await getUserById((data as SupabasePostRow).author_id);
  if (!author) return null;
  return {
    id: (data as SupabasePostRow).id,
    author_id: (data as SupabasePostRow).author_id,
    content: (data as SupabasePostRow).content,
    image_url: (data as SupabasePostRow).image_url ?? "",
    created_at: (data as SupabasePostRow).created_at,
    updated_at: (data as SupabasePostRow).updated_at,
    is_active: (data as SupabasePostRow).is_active,
    like_count: (data as SupabasePostRow).like_count ?? 0,
    comment_count: (data as SupabasePostRow).comment_count ?? 0,
    author: {
      id: author.id,
      username: author.username,
      first_name: author.first_name,
      last_name: author.last_name,
      avatar_url: author.avatar_url,
      bio: author.bio
    },
    liked_by_me: viewerId ? await isLikedBy(postId, viewerId) : false,
    comments: await listComments(postId)
  } satisfies FeedPost;
}

export async function createPost(authorId: string, content: string, image_url: string) {
  if (!hasSupabaseConfig()) {
    const id = db.uid();
    const created_at = db.now();
    db.posts.set(id, {
      id,
      author_id: authorId,
      content,
      image_url,
      created_at,
      updated_at: created_at,
      is_active: true,
      like_count: 0,
      comment_count: 0
    });
    const author = db.users.get(authorId);
    if (author) author.posts_count += 1;
    return await getPost(id, authorId);
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("posts")
    .insert({ author_id: authorId, content, image_url, is_active: true, like_count: 0, comment_count: 0 })
    .select("*")
    .maybeSingle();
  if (error || !data) return null;
  return await getPost((data as SupabasePostRow).id, authorId);
}

export async function updatePost(postId: string, authorId: string, patch: { content?: string; image_url?: string }) {
  if (!hasSupabaseConfig()) {
    const post = db.posts.get(postId);
    if (!post || post.author_id !== authorId) return null;
    if (typeof patch.content === "string") post.content = patch.content.slice(0, 280);
    if (typeof patch.image_url === "string") post.image_url = patch.image_url;
    post.updated_at = db.now();
    return await getPost(postId, authorId);
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("posts")
    .update({
      content: typeof patch.content === "string" ? patch.content.slice(0, 280) : undefined,
      image_url: typeof patch.image_url === "string" ? patch.image_url : undefined,
      updated_at: now()
    })
    .eq("id", postId)
    .eq("author_id", authorId)
    .select("*")
    .maybeSingle();
  if (error || !data) return null;
  return await getPost(postId, authorId);
}

export async function deletePost(postId: string, authorId: string) {
  if (!hasSupabaseConfig()) {
    const post = db.posts.get(postId);
    if (!post || post.author_id !== authorId) return false;
    db.posts.delete(postId);
    return true;
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;
  const { error } = await supabase.from("posts").delete().eq("id", postId).eq("author_id", authorId);
  return !error;
}

export async function likePost(postId: string, userId: string) {
  if (!hasSupabaseConfig()) {
    db.addLike(postId, userId);
    return true;
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;
  const { error } = await supabase.from("likes").upsert({ post_id: postId, user_id: userId });
  if (error) return false;
  try {
    await supabase.rpc("increment_post_like_count", { post_id: postId });
  } catch {}
  return true;
}

export async function unlikePost(postId: string, userId: string) {
  if (!hasSupabaseConfig()) {
    db.removeLike(postId, userId);
    return true;
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;
  const { error } = await supabase.from("likes").delete().eq("post_id", postId).eq("user_id", userId);
  if (error) return false;
  try {
    await supabase.rpc("decrement_post_like_count", { post_id: postId });
  } catch {}
  return true;
}

export async function isLikedBy(postId: string, userId: string) {
  if (!hasSupabaseConfig()) return db.likedBy(postId, userId);
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;
  const { data } = await supabase.from("likes").select("id").eq("post_id", postId).eq("user_id", userId).maybeSingle();
  return Boolean(data);
}

export async function listComments(postId: string) {
  if (!hasSupabaseConfig()) return db.commentsFor(postId);
  const supabase = getSupabaseAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("comments").select("*").eq("post_id", postId).order("created_at", { ascending: true });
  if (error || !data) return [];
  return (data as SupabaseCommentRow[]).map((row) => ({
    id: row.id,
    post_id: row.post_id,
    author_id: row.author_id,
    content: row.content,
    created_at: row.created_at
  }));
}

export async function addComment(postId: string, authorId: string, content: string) {
  if (!hasSupabaseConfig()) {
    const comment = { id: db.uid(), post_id: postId, author_id: authorId, content, created_at: db.now() };
    db.comments.set(comment.id, comment);
    const post = db.posts.get(postId);
    if (post) post.comment_count += 1;
    return comment;
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("comments").insert({ post_id: postId, author_id: authorId, content }).select("*").maybeSingle();
  if (error || !data) return null;
  try {
    await supabase.rpc("increment_post_comment_count", { post_id: postId });
  } catch {}
  return {
    id: (data as SupabaseCommentRow).id,
    post_id: (data as SupabaseCommentRow).post_id,
    author_id: (data as SupabaseCommentRow).author_id,
    content: (data as SupabaseCommentRow).content,
    created_at: (data as SupabaseCommentRow).created_at
  };
}

export async function deleteComment(postId: string, commentId: string, authorId: string) {
  if (!hasSupabaseConfig()) {
    const comment = db.comments.get(commentId);
    if (!comment || comment.post_id !== postId || comment.author_id !== authorId) return false;
    db.comments.delete(commentId);
    const post = db.posts.get(postId);
    if (post) post.comment_count = Math.max(0, post.comment_count - 1);
    return true;
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;
  const { error } = await supabase.from("comments").delete().eq("id", commentId).eq("post_id", postId).eq("author_id", authorId);
  if (error) return false;
  try {
    await supabase.rpc("decrement_post_comment_count", { post_id: postId });
  } catch {}
  return true;
}

export async function followUser(followerId: string, followingId: string) {
  if (!hasSupabaseConfig()) {
    db.addFollow(followerId, followingId);
    return true;
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;
  const { error } = await supabase.from("follows").upsert({ follower: followerId, following: followingId });
  return !error;
}

export async function unfollowUser(followerId: string, followingId: string) {
  if (!hasSupabaseConfig()) {
    db.removeFollow(followerId, followingId);
    return true;
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;
  const { error } = await supabase.from("follows").delete().eq("follower", followerId).eq("following", followingId);
  return !error;
}

export async function listFollowers(userId: string) {
  if (!hasSupabaseConfig()) return db.getFollowers(userId).map((user) => db.publicUser(user));
  const supabase = getSupabaseAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("follows").select("follower").eq("following", userId);
  if (error || !data) return [];
  const profiles: UserProfile[] = [];
  for (const row of data as Array<{ follower: string }>) {
    const profile = await getUserById(row.follower);
    if (profile) profiles.push(profile);
  }
  return profiles;
}

export async function listFollowing(userId: string) {
  if (!hasSupabaseConfig()) return db.getFollowing(userId).map((user) => db.publicUser(user));
  const supabase = getSupabaseAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("follows").select("following").eq("follower", userId);
  if (error || !data) return [];
  const profiles: UserProfile[] = [];
  for (const row of data as Array<{ following: string }>) {
    const profile = await getUserById(row.following);
    if (profile) profiles.push(profile);
  }
  return profiles;
}

export async function feedForUser(viewerId?: string) {
  if (!hasSupabaseConfig()) {
    const feed = await listPosts(viewerId);
    return viewerId ? feed.filter((post) => post.author_id === viewerId || db.isFollowing(viewerId, post.author_id)) : feed;
  }
  const supabase = getSupabaseAdminClient();
  if (!supabase) return [];
  if (!viewerId) return await listPosts(viewerId);
  const { data } = await supabase.from("follows").select("following").eq("follower", viewerId);
  const followingIds = new Set((data ?? []).map((row) => (row as { following: string }).following));
  const posts = await listPosts(viewerId);
  return posts.filter((post) => post.author_id === viewerId || followingIds.has(post.author_id));
}
