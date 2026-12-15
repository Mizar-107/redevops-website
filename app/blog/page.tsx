import type { Metadata } from "next"
import { BlogFrame } from "@/components/blog/blog-frame"
import { getAllPosts } from "@/lib/blog"

export const metadata: Metadata = {
  title: "Blog",
  description: "Engineering notes from ReDevOps on running infrastructure, platforms and AI gateways in production.",
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    url: "/blog",
    title: "Blog | ReDevOps",
    description: "Engineering notes from ReDevOps on running infrastructure, platforms and AI gateways in production.",
  },
}

export default function BlogIndexPage() {
  const posts = getAllPosts()
  return (
    <BlogFrame>
      <div className="shell py-16 md:py-24">
        <div className="mx-auto max-w-3xl">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-signal">Blog</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-paper md:text-4xl">Engineering notes</h1>
          <p className="mt-4 text-lg leading-relaxed text-paper-dim">
            Write-ups from production work on infrastructure, platforms and AI gateways.
          </p>
          <ul className="mt-12 space-y-6">
            {posts.map((p) => (
              <li key={p.slug} className="rounded-lg border border-line bg-ink-900 p-6 transition-colors hover:border-line-strong">
                <a href={`/blog/${p.slug}`} className="group block">
                  {p.draft && (
                    <span className="mb-3 inline-block rounded-sm border border-tungsten/40 bg-tungsten/10 px-2 py-0.5 font-mono text-xs uppercase text-tungsten">
                      Draft
                    </span>
                  )}
                  <h2 className="text-xl font-semibold text-paper group-hover:text-signal-hot md:text-2xl">{p.title}</h2>
                  <p className="mt-3 leading-relaxed text-paper-dim">{p.description}</p>
                  {p.date && (
                    <time dateTime={p.date} className="mt-3 block font-mono text-xs text-paper-mute">
                      {p.date}
                    </time>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </BlogFrame>
  )
}
