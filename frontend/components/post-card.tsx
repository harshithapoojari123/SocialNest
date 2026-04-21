"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Trash2, Edit3, X, Check } from "lucide-react";
import type { FeedPost, Comment } from "@/lib/types";
import { likePost, unlikePost, addComment, deleteComment, deletePost, updatePost } from "@/lib/frontend-api";
import { clsx } from "clsx";
import { ConfirmationModal } from "./confirmation-modal";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(1, Math.floor(diff / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function PostCard({ post, currentUserId, onDelete }: { post: FeedPost; currentUserId?: string; onDelete?: (id: string) => void }) {
  const [liked, setLiked] = useState(post.liked_by_me);
  const [likesCount, setLikesCount] = useState(post.like_count);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>(post.comments || []);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [isUpdating, setIsUpdating] = useState(false);
  const [postContent, setPostContent] = useState(post.content);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const isAuthor = currentUserId === post.author_id;

  const handleLike = async () => {
    const originalLiked = liked;
    const originalCount = likesCount;
    setLiked(!originalLiked);
    setLikesCount(originalLiked ? originalCount - 1 : originalCount + 1);
    try {
      const res = originalLiked ? await unlikePost(post.id) : await likePost(post.id);
      if (!res.ok) throw new Error("Failed to update like");
    } catch (err) {
      setLiked(originalLiked);
      setLikesCount(originalCount);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await addComment(post.id, newComment);
      if (res.ok) {
        const { comment } = await res.json();
        setComments([...comments, comment]);
        setNewComment("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      const res = await deleteComment(post.id, commentId);
      if (res.ok) {
        setComments(comments.filter((c) => c.id !== commentId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePost = async () => {
    try {
      const res = await deletePost(post.id);
      if (res.ok && onDelete) {
        onDelete(post.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdatePost = async () => {
    if (!editContent.trim() || isUpdating) return;
    setIsUpdating(true);
    try {
      const res = await updatePost(post.id, editContent);
      if (res.ok) {
        setPostContent(editContent);
        setIsEditing(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-soft transition hover:bg-white/[0.07]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link href={`/profile/${post.author_id}`} className="flex items-center gap-3 group">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-800 text-sm font-semibold text-amber-200 shadow-inner transition-colors group-hover:bg-slate-700">
            {post.author.first_name[0]}
            {post.author.last_name[0]}
          </div>
          <div>
            <p className="font-medium text-white group-hover:text-amber-200 transition-colors">
              {post.author.first_name} {post.author.last_name}
            </p>
            <p className="text-sm text-slate-400">@{post.author.username}</p>
          </div>
        </Link>
        <div className="flex items-center gap-4">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500">{timeAgo(post.created_at)}</p>
          {isAuthor && !isEditing && (
            <div className="flex items-center gap-2">
              <button onClick={() => setIsEditing(true)} className="text-slate-500 hover:text-amber-300 transition-colors">
                <Edit3 className="h-4 w-4" />
              </button>
              <button onClick={() => setShowDeleteModal(true)} className="text-slate-500 hover:text-rose-400 transition-colors">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="space-y-4 px-5 py-5">
        {isEditing ? (
          <div className="space-y-3">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full rounded-2xl border border-amber-400/30 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none"
              rows={3}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsEditing(false)} className="rounded-full p-2 text-slate-400 hover:bg-white/5">
                <X className="h-5 w-5" />
              </button>
              <button onClick={handleUpdatePost} disabled={isUpdating} className="rounded-full bg-amber-400 p-2 text-slate-950 hover:bg-amber-300 disabled:opacity-50">
                <Check className="h-5 w-5" />
              </button>
            </div>
          </div>
        ) : (
          <p className="max-w-2xl text-sm leading-7 text-slate-200 sm:text-base">{postContent}</p>
        )}
        
        {post.image_url ? (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
            <img src={post.image_url} alt="Post media" className="max-h-96 w-full object-cover" />
          </div>
        ) : null}

        <div className="flex items-center gap-6 pt-2">
          <button
            onClick={handleLike}
            className={clsx(
              "flex items-center gap-2 text-sm font-medium transition-colors",
              liked ? "text-rose-400" : "text-slate-400 hover:text-rose-400"
            )}
          >
            <Heart className={clsx("h-5 w-5", liked && "fill-current")} />
            {likesCount}
          </button>
          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-2 text-sm font-medium text-slate-400 transition-colors hover:text-amber-300"
          >
            <MessageCircle className="h-5 w-5" />
            {comments.length}
          </button>
        </div>
      </div>

      {showComments && (
        <div className="border-t border-white/10 bg-black/20 px-5 py-5 space-y-4">
          <div className="space-y-3">
            {comments.map((comment) => (
              <div key={comment.id} className="flex gap-3 group">
                <div className="flex-1 rounded-2xl bg-white/5 px-4 py-2 text-sm text-slate-200">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-amber-200">User</span>
                    {(currentUserId === comment.author_id || isAuthor) && (
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition-opacity"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {comment.content}
                </div>
              </div>
            ))}
            {comments.length === 0 && <p className="text-center text-xs text-slate-500">No comments yet. Be the first!</p>}
          </div>

          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSubmitting || !newComment.trim()}
              className="rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
            >
              Post
            </button>
          </form>
        </div>
      )}
      <ConfirmationModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeletePost}
        title="Delete Post?"
        message="This will permanently remove this post from SocialNest. This action cannot be undone."
        confirmText="Delete"
        isDangerous={true}
      />
    </article>
  );
}
