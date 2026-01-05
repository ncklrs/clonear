'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { formatDistanceToNow } from 'date-fns';
import { MessageSquare, Send, Loader2, Reply, ChevronDown, ChevronRight } from 'lucide-react';

interface Comment {
  id: string;
  issue_id: string;
  user_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  updated_at: string;
  user_name: string;
  user_avatar: string | null;
  reply_count: number;
  replies?: Comment[];
}

interface CommentsSectionProps {
  issueId: string;
}

export function CommentsSection({ issueId }: CommentsSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set());

  const fetchComments = useCallback(async () => {
    try {
      const response = await fetch(`/api/comments/${issueId}`);
      if (response.ok) {
        const data = await response.json();
        setComments(data);
      }
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    } finally {
      setIsLoading(false);
    }
  }, [issueId]);

  useEffect(() => {
    setIsLoading(true);
    fetchComments();
  }, [fetchComments]);

  // Organize comments into a tree structure (top-level and replies)
  const { topLevelComments, repliesByParentId } = useMemo(() => {
    const topLevel: Comment[] = [];
    const replies: Record<string, Comment[]> = {};

    comments.forEach((comment) => {
      if (comment.parent_id === null) {
        topLevel.push(comment);
      } else {
        if (!replies[comment.parent_id]) {
          replies[comment.parent_id] = [];
        }
        replies[comment.parent_id].push(comment);
      }
    });

    return { topLevelComments: topLevel, repliesByParentId: replies };
  }, [comments]);

  const toggleReplies = (commentId: string) => {
    setExpandedReplies((prev) => {
      const next = new Set(prev);
      if (next.has(commentId)) {
        next.delete(commentId);
      } else {
        next.add(commentId);
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent, parentId: string | null = null) => {
    e.preventDefault();
    const text = parentId ? replyText : newComment;
    if (!text.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/comments/${issueId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: text.trim(), parentId }),
      });

      if (response.ok) {
        const comment = await response.json();
        setComments((prev) => [...prev, comment]);
        if (parentId) {
          setReplyText('');
          setReplyingTo(null);
          // Auto-expand replies when adding a new one
          setExpandedReplies((prev) => new Set(prev).add(parentId));
        } else {
          setNewComment('');
        }
      }
    } catch (error) {
      console.error('Failed to post comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReplyClick = (commentId: string) => {
    if (replyingTo === commentId) {
      setReplyingTo(null);
      setReplyText('');
    } else {
      setReplyingTo(commentId);
      setReplyText('');
    }
  };

  return (
    <div className="border-t border-[var(--border)] pt-4">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="w-4 h-4 text-[var(--muted)]" />
        <span className="text-sm font-medium">Comments</span>
        <span className="text-xs text-[var(--muted)] bg-[var(--background)] px-1.5 py-0.5 rounded">
          {comments.length}
        </span>
      </div>

      {/* Comments List */}
      <div className="space-y-4 mb-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-[var(--muted)]" />
          </div>
        ) : topLevelComments.length === 0 ? (
          <p className="text-sm text-[var(--muted)] text-center py-4">
            No comments yet. Be the first to comment!
          </p>
        ) : (
          topLevelComments.map((comment) => {
            const replies = repliesByParentId[comment.id] || [];
            const hasReplies = replies.length > 0;
            const isExpanded = expandedReplies.has(comment.id);

            return (
              <div key={comment.id} className="space-y-2">
                <CommentItem
                  comment={comment}
                  onReplyClick={() => handleReplyClick(comment.id)}
                />

                {/* Replies toggle button */}
                {hasReplies && (
                  <button
                    onClick={() => toggleReplies(comment.id)}
                    className="flex items-center gap-1 ml-10 text-xs text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRight className="w-3 h-3" />
                    )}
                    {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                  </button>
                )}

                {/* Replies list */}
                {hasReplies && isExpanded && (
                  <div className="ml-10 pl-4 border-l-2 border-[var(--border)] space-y-3">
                    {replies.map((reply) => (
                      <CommentItem key={reply.id} comment={reply} isReply />
                    ))}
                  </div>
                )}

                {/* Reply input */}
                {replyingTo === comment.id && (
                  <form
                    onSubmit={(e) => handleSubmit(e, comment.id)}
                    className="ml-10 flex gap-2"
                  >
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply to ${comment.user_name}...`}
                      rows={2}
                      autoFocus
                      className="flex-1 text-sm bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 focus:outline-none focus:border-[var(--accent)] resize-none"
                    />
                    <div className="flex flex-col gap-1">
                      <button
                        type="submit"
                        disabled={!replyText.trim() || isSubmitting}
                        className="px-3 py-2 bg-[var(--accent)] text-white rounded-lg hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {isSubmitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingTo(null);
                          setReplyText('');
                        }}
                        className="px-3 py-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* New Comment Form */}
      <form onSubmit={(e) => handleSubmit(e, null)} className="flex gap-2">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          rows={2}
          className="flex-1 text-sm bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 focus:outline-none focus:border-[var(--accent)] resize-none"
        />
        <button
          type="submit"
          disabled={!newComment.trim() || isSubmitting}
          className="self-end px-3 py-2 bg-[var(--accent)] text-white rounded-lg hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </form>
    </div>
  );
}

interface CommentItemProps {
  comment: Comment;
  onReplyClick?: () => void;
  isReply?: boolean;
}

function CommentItem({ comment, onReplyClick, isReply = false }: CommentItemProps) {
  return (
    <div className="flex gap-3">
      <Avatar name={comment.user_name} size="sm" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium">{comment.user_name}</span>
          <span className="text-xs text-[var(--muted)]">
            {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
          </span>
        </div>
        <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap break-words">
          {comment.body}
        </p>
        {/* Reply button - only show for top-level comments */}
        {!isReply && onReplyClick && (
          <button
            onClick={onReplyClick}
            className="flex items-center gap-1 mt-2 text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
          >
            <Reply className="w-3 h-3" />
            Reply
          </button>
        )}
      </div>
    </div>
  );
}
