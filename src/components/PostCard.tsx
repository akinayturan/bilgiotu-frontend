import type { PostDto } from '../lib/types';
import { featuredImageUrl, formatDate, plainText } from '../lib/seo';

interface Props {
  post: PostDto;
}

/**
 * Blog list entry markup from MinimalistBlogger's content.php:
 * article.posts-entry.fbox.blogposts-list with featured thumbnail, centered
 * title, the divider-line meta row and the black "Read more" button.
 */
export default function PostCard({ post }: Props) {
  const url = `/${post.slug}/`;
  const title = post.titleTr ?? post.slug;
  const image = featuredImageUrl(post);
  const summary = post.subtitleTr ?? plainText(post.contentTr, 180);

  const classes = [
    'posts-entry',
    'fbox',
    'blogposts-list',
    `post-${post.id}`,
    'post',
    'type-post',
    'status-publish',
    'format-standard',
    image ? 'has-post-thumbnail' : null,
    'hentry',
    ...post.categories.map((category) => `category-${category.slug}`),
    ...post.tags.map((tag) => `tag-${tag.slug}`),
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article id={`post-${post.id}`} className={classes}>
      {image && (
        <div className="featured-thumbnail">
          <a href={url}>
            <img src={image} alt={title} loading="lazy" decoding="async" />
          </a>
        </div>
      )}
      <header className="entry-header">
        <h2 className="entry-title">
          <a href={url}>{title}</a>
        </h2>
        {post.publishedAt && (
          <div className="entry-meta">
            <div className="blog-data-wrapper">
              <div className="post-data-divider"></div>
              <div className="post-data-positioning">
                <div className="post-data-text">
                  <span className="posted-on">
                    <a href={url} rel="bookmark">
                      <time className="entry-date published" dateTime={post.publishedAt}>
                        {formatDate(post.publishedAt)}
                      </time>
                    </a>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>
      <div className="entry-content">
        {summary && <p>{summary}</p>}
        <div className="text-center">
          <a className="blogpost-button" href={url}>
            Devamını oku
          </a>
        </div>
      </div>
    </article>
  );
}
