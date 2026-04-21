export type UserProfile = {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  bio: string;
  avatar_url: string;
  website: string;
  location: string;
  posts_count: number;
  followers_count: number;
  following_count: number;
  last_login: string | null;
};

export type Comment = {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
};

export type Post = {
  id: string;
  author_id: string;
  content: string;
  image_url: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
  like_count: number;
  comment_count: number;
};

export type FeedPost = Post & {
  author: Pick<UserProfile, "id" | "username" | "first_name" | "last_name" | "avatar_url" | "bio">;
  liked_by_me: boolean;
  comments: Comment[];
};
