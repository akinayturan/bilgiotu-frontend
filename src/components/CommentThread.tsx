import type { CommentNode } from '../lib/comments';
import { commentBodyHtml, flattenSubtree, MAX_COMMENT_DEPTH } from '../lib/comments';
import { formatDate } from '../lib/seo';

interface Props {
  nodes: CommentNode[];
  depth?: number;
}

export default function CommentThread({ nodes, depth = 0 }: Props) {
  const flat = depth >= MAX_COMMENT_DEPTH ? flattenSubtree(nodes) : nodes;

  return (
    <>
      {flat.map(({ comment, replies }) => (
        <article key={comment.id} className="comment" id={`yorum-${comment.id}`}>
          <header className="comment-head">
            <span className="comment-author">{comment.authorName}</span>
            <time dateTime={comment.publishedAt}>{formatDate(comment.publishedAt)}</time>
          </header>
          <div className="comment-body" dangerouslySetInnerHTML={{ __html: commentBodyHtml(comment.content) }} />
          {replies.length > 0 && (
            <div className="comment-replies">
              <CommentThread nodes={replies} depth={depth + 1} />
            </div>
          )}
        </article>
      ))}
    </>
  );
}
