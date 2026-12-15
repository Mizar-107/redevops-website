import type { ReactNode } from "react"

/**
 * Renders the Markdown subset used by blog posts: ## and ### headings, paragraphs,
 * "- " bullet lists, fenced code blocks, and inline `code`, **bold** and [links](href).
 * Placeholder notes of the form [Ertu to confirm: ...] are shown as marked draft notes.
 */

const PLACEHOLDER = /\[Ertu to confirm:[^\]]*\]/g

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = new RegExp(`(\`[^\`]+\`)|(\\*\\*[^*]+\\*\\*)|(\\[[^\\]]+\\]\\([^)]+\\))|(${PLACEHOLDER.source})`, "g")
  let last = 0
  let k = 0
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0
    if (i > last) out.push(text.slice(last, i))
    const tok = m[0]
    const key = `${keyBase}-${k++}`
    if (tok.startsWith("[Ertu to confirm")) {
      out.push(
        <mark key={key} className="rounded-sm border border-tungsten/40 bg-tungsten/10 px-1.5 py-0.5 font-mono text-[0.85em] text-tungsten">
          {tok}
        </mark>,
      )
    } else if (tok.startsWith("`")) {
      out.push(
        <code key={key} className="rounded bg-ink-850 px-1.5 py-0.5 font-mono text-[0.9em] text-signal-hot">
          {tok.slice(1, -1)}
        </code>,
      )
    } else if (tok.startsWith("**")) {
      out.push(<strong key={key}>{tok.slice(2, -2)}</strong>)
    } else {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/)!
      const external = /^https?:/.test(lm[2])
      out.push(
        <a
          key={key}
          href={lm[2]}
          className="text-signal underline decoration-signal/40 underline-offset-4 hover:decoration-signal"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {lm[1]}
        </a>,
      )
    }
    last = i + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

export function Markdown({ source }: { source: string }) {
  const lines = source.split("\n")
  const blocks: ReactNode[] = []
  let i = 0
  let b = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
      continue
    }
    if (line.startsWith("```")) {
      const buf: string[] = []
      i++
      while (i < lines.length && !lines[i].startsWith("```")) buf.push(lines[i++])
      i++
      blocks.push(
        <pre key={b} className="my-6 overflow-x-auto rounded-md border border-line bg-ink-900 p-4 font-mono text-sm leading-relaxed text-paper">
          <code>{buf.join("\n")}</code>
        </pre>,
      )
      b++
      continue
    }
    const h = line.match(/^(##|###)\s+(.*)$/)
    if (h) {
      const id = slugify(h[2])
      blocks.push(
        h[1] === "##" ? (
          <h2 key={b} id={id} className="mb-4 mt-12 scroll-mt-24 text-2xl font-semibold tracking-[-0.02em] text-paper md:text-[1.75rem]">
            {inline(h[2], `h${b}`)}
          </h2>
        ) : (
          <h3 key={b} id={id} className="mb-3 mt-8 scroll-mt-24 text-xl font-semibold text-paper">
            {inline(h[2], `h${b}`)}
          </h3>
        ),
      )
      i++
      b++
      continue
    }
    if (/^\s*-\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*-\s+/, ""))
      blocks.push(
        <ul key={b} className="my-5 list-disc space-y-2 pl-6 text-paper-dim marker:text-signal">
          {items.map((it, j) => (
            <li key={j} className="leading-relaxed">
              {inline(it, `l${b}-${j}`)}
            </li>
          ))}
        </ul>,
      )
      b++
      continue
    }
    // paragraph: gather until a blank line or a block start; each source line is its own paragraph
    // when the line is only a placeholder note, so notes read as separate draft markers
    const buf: string[] = [line]
    i++
    while (i < lines.length && lines[i].trim() && !/^(##|###|\s*-\s|```)/.test(lines[i]) && !/^\[Ertu to confirm/.test(lines[i]) && !/^\[Ertu to confirm/.test(buf[0])) {
      buf.push(lines[i++])
    }
    const text = buf.join(" ")
    const noteOnly = /^\[Ertu to confirm:[^\]]*\]$/.test(text.trim())
    blocks.push(
      noteOnly ? (
        <p key={b} className="my-3 leading-relaxed">
          {inline(text, `p${b}`)}
        </p>
      ) : (
        <p key={b} className="my-5 text-[1.0625rem] leading-[1.75] text-paper-dim">
          {inline(text, `p${b}`)}
        </p>
      ),
    )
    b++
  }
  return <>{blocks}</>
}
