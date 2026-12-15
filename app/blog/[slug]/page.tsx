import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { BlogFrame } from "@/components/blog/blog-frame"
import { Markdown } from "@/lib/blog-markdown"
import { getAllPosts, getPost } from "@/lib/blog"
import { CALENDLY_URL, PRIMARY_CTA_LABEL, SITE_URL } from "@/lib/contact"

type Params = { slug: string }

export const dynamicParams = false

export function generateStaticParams(): Params[] {
  return getAllPosts().map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) return {}
  const url = `/blog/${post.slug}`
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: url },
    // Drafts stay out of search results until the draft flag is removed.
    robots: post.draft ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.description,
      ...(post.date ? { publishedTime: post.date } : {}),
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  }
}

export default async function BlogPostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    url: `${SITE_URL}/blog/${post.slug}`,
    author: { "@type": "Organization", name: "ReDevOps", url: SITE_URL },
    publisher: { "@type": "Organization", name: "ReDevOps", url: SITE_URL },
    ...(post.date ? { datePublished: post.date } : {}),
  }

  return (
    <BlogFrame>
      <article className="shell py-14 md:py-20">
        <div className="mx-auto max-w-3xl">
          <a href="/blog" className="font-mono text-xs uppercase tracking-[0.14em] text-signal hover:text-signal-hot">
            Blog
          </a>
          {post.draft && (
            <p className="mt-6 rounded-md border border-tungsten/40 bg-tungsten/10 px-4 py-3 text-sm text-tungsten">
              Draft for review. Highlighted notes mark details that still need confirming before publication.
            </p>
          )}
          <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.02em] text-paper md:text-[2.5rem]">
            {post.title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-paper-dim">{post.description}</p>
          {post.date && (
            <time dateTime={post.date} className="mt-4 block font-mono text-xs text-paper-mute">
              {post.date}
            </time>
          )}
          <div className="mt-8 border-t border-line pt-4">
            <Markdown source={post.body} />
          </div>
          <div className="mt-14 rounded-lg border border-line bg-ink-900 p-6 text-center md:p-8">
            <p className="text-lg text-paper">Running model providers in production and want a second look at the setup?</p>
            <a
              href={CALENDLY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-block rounded-md bg-signal px-5 py-3 font-semibold text-ink-950 hover:bg-signal-hot"
            >
              {PRIMARY_CTA_LABEL}
            </a>
          </div>
        </div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </BlogFrame>
  )
}
