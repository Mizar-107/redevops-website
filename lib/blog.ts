import fs from "node:fs"
import path from "node:path"

/**
 * Minimal blog: one Markdown file per post in content/blog, with front matter
 * (title, description, and an optional date). No Markdown dependency: lib/blog-markdown.tsx
 * renders the small subset the posts use.
 */
export type PostMeta = {
  slug: string
  title: string
  description: string
  /** ISO date (YYYY-MM-DD). Left unset while a post is a draft. */
  date?: string
  draft: boolean
}

export type Post = PostMeta & { body: string }

const DIR = path.join(process.cwd(), "content", "blog")

function parse(slug: string, raw: string): Post {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  const meta: Record<string, string> = {}
  let body = raw
  if (m) {
    for (const line of m[1].split("\n")) {
      const i = line.indexOf(":")
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, "")
    }
    body = m[2]
  }
  return {
    slug,
    title: meta.title ?? slug,
    description: meta.description ?? "",
    date: meta.date || undefined,
    draft: meta.draft === "true",
    body: body.trim(),
  }
}

export function getAllPosts(): Post[] {
  if (!fs.existsSync(DIR)) return []
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => parse(f.replace(/\.md$/, ""), fs.readFileSync(path.join(DIR, f), "utf8")))
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
}

export function getPost(slug: string): Post | undefined {
  return getAllPosts().find((p) => p.slug === slug)
}
