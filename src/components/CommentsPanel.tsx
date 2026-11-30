import React, { useMemo, useState } from 'react';
import { Check, Heart, Send, X } from 'lucide-react';
import { CommentItem, Creator, UserProfile, VideoClip } from '../types/video';
import { formatCompactNumber } from '../utils/format';

interface CommentsPanelProps {
  clip: VideoClip;
  creator: Creator;
  comments: CommentItem[];
  currentUser: UserProfile;
  isFollowing: boolean;
  onToggleFollow: () => void;
  onAddComment: (text: string, replyToCommentId?: string) => void;
  onToggleCommentLike: (commentId: string, replyId?: string) => void;
  onCloseMobile?: () => void;
  isMobileSheet?: boolean;
}

export const CommentsPanel: React.FC<CommentsPanelProps> = ({
  clip,
  creator,
  comments,
  currentUser,
  isFollowing,
  onToggleFollow,
  onAddComment,
  onToggleCommentLike,
  onCloseMobile,
  isMobileSheet = false,
}) => {
  const [draft, setDraft] = useState('');
  const [sortBy, setSortBy] = useState<'top' | 'newest'>('top');
  const [replyingTo, setReplyingTo] = useState<{
    id: string;
    handle: string;
  } | null>(null);

  const sortedComments = useMemo(() => {
    const copy = [...comments];
    if (sortBy === 'top') {
      copy.sort((a, b) => b.likes - a.likes);
    }
    return copy;
  }, [comments, sortBy]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAddComment(trimmed, replyingTo?.id);
    setDraft('');
    setReplyingTo(null);
  };

  return (
    <div className="flex h-full flex-col bg-[#121216] text-zinc-100">
      {/* Mobile Bottom Sheet Grab Handle */}
      {isMobileSheet && (
        <div className="flex flex-col items-center pt-2.5 pb-1">
          <div className="h-1.5 w-10 rounded-full bg-zinc-700" />
        </div>
      )}

      {/* Creator Mini-Header */}
      <div className="border-b border-white/8 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              style={{ backgroundColor: creator.avatarColor }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold text-white"
            >
              {creator.avatarInitials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-display text-sm font-bold text-white">
                  {creator.displayName}
                </span>
                {creator.verified && (
                  <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#FF2D55] text-white">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-zinc-400">
                @{creator.handle} · {formatCompactNumber(creator.followersCount)} followers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {creator.id !== 'c-you' && (
              <button
                type="button"
                onClick={onToggleFollow}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isFollowing
                    ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                    : 'bg-[#FF2D55] text-white hover:bg-[#E11D48]'
                }`}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            )}
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close comments"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">{creator.bio}</p>
      </div>

      {/* Comments Header & Sort Control */}
      <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-sm font-semibold text-white">Comments</h2>
          <span className="text-xs font-medium tabular-nums text-zinc-400">
            {comments.length}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-zinc-900 p-0.5">
          <button
            type="button"
            onClick={() => setSortBy('top')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              sortBy === 'top'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Top
          </button>
          <button
            type="button"
            onClick={() => setSortBy('newest')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              sortBy === 'newest'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Newest
          </button>
        </div>
      </div>

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {sortedComments.length === 0 ? (
          <div className="flex h-44 flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-zinc-300">No comments yet</p>
            <p className="mt-1 text-xs text-zinc-500">
              Start the conversation on @{creator.handle}&apos;s reel.
            </p>
          </div>
        ) : (
          sortedComments.map((comment) => (
            <div key={comment.id} className="space-y-3">
              <div className="flex items-start gap-3">
                <div
                  style={{ backgroundColor: comment.avatarColor }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                >
                  {comment.avatarInitials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="font-semibold text-zinc-200 truncate">
                      {comment.authorName}
                    </span>
                    <span aria-hidden="true" className="text-zinc-600">
                      ·
                    </span>
                    <span className="text-zinc-500 whitespace-nowrap">
                      {comment.createdAt}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-200">
                    {comment.text}
                  </p>
                  <div className="mt-1.5 flex items-center gap-4 text-xs text-zinc-500">
                    <button
                      type="button"
                      onClick={() =>
                        setReplyingTo({
                          id: comment.id,
                          handle: comment.authorHandle,
                        })
                      }
                      className="font-medium hover:text-zinc-200 transition-colors"
                    >
                      Reply
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleCommentLike(comment.id)}
                  aria-label="Like comment"
                  className="flex min-w-[32px] flex-col items-center gap-0.5 pt-1 text-zinc-400 hover:text-white"
                >
                  <Heart
                    className={`h-4 w-4 transition-colors ${
                      comment.liked ? 'fill-[#FF2D55] text-[#FF2D55]' : ''
                    }`}
                  />
                  <span className="text-[11px] tabular-nums">
                    {formatCompactNumber(comment.likes)}
                  </span>
                </button>
              </div>

              {/* Nested Replies */}
              {comment.replies && comment.replies.length > 0 && (
                <div className="ml-11 space-y-3 border-l border-white/10 pl-3.5">
                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="flex items-start gap-2.5">
                      <div
                        style={{ backgroundColor: reply.avatarColor }}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      >
                        {reply.avatarInitials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="font-semibold text-zinc-200 truncate">
                            {reply.authorName}
                          </span>
                          <span aria-hidden="true" className="text-zinc-600">
                            ·
                          </span>
                          <span className="text-zinc-500 whitespace-nowrap">
                            {reply.createdAt}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-zinc-300">
                          {reply.text}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleCommentLike(comment.id, reply.id)}
                        aria-label="Like reply"
                        className="flex min-w-[28px] flex-col items-center gap-0.5 text-zinc-400 hover:text-white"
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            reply.liked ? 'fill-[#FF2D55] text-[#FF2D55]' : ''
                          }`}
                        />
                        <span className="text-[10px] tabular-nums">{reply.likes}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pinned Comment Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-white/8 bg-[#121216] px-4 py-3"
      >
        {replyingTo && (
          <div className="mb-2 flex items-center justify-between rounded-lg bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300">
            <span>
              Replying to <span className="font-semibold">@{replyingTo.handle}</span>
            </span>
            <button
              type="button"
              onClick={() => setReplyingTo(null)}
              className="text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
        )}
        <div className="flex items-center gap-2.5">
          <div
            style={{ backgroundColor: currentUser.avatarColor }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
          >
            {currentUser.avatarInitials}
          </div>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              replyingTo ? `Reply to @${replyingTo.handle}...` : 'Add a comment...'
            }
            aria-label="Add a comment"
            className="h-10 flex-1 rounded-xl border border-white/10 bg-zinc-900 px-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#FF2D55] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Post comment"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF2D55] text-white transition-colors hover:bg-[#E11D48] disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
