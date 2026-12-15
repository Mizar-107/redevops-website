import type { ReactNode } from "react"
import { LogoMark } from "@/components/header/logo-mark"
import { CALENDLY_URL, CONTACT_EMAIL, CONTACT_MAILTO, PRIMARY_CTA_LABEL } from "@/lib/contact"

/**
 * Plain header and footer for blog pages. The landing page header and footer link to
 * in-page anchors (#services, #home), which do not exist on /blog, so the blog uses
 * its own static frame with links back to the landing sections.
 */
export function BlogFrame({ children }: { children: ReactNode }) {
  const year = new Date().getFullYear()
  return (
    <>
      <header className="border-b border-line bg-ink-950">
        <div className="shell flex h-16 items-center justify-between gap-4">
          <a href="/" className="lm-host flex h-11 items-center gap-2.5 font-semibold tracking-[-0.02em] text-paper">
            <LogoMark />
            <span>
              Re<span className="text-signal">Dev</span>Ops
            </span>
          </a>
          <nav aria-label="Blog" className="flex items-center gap-5 text-sm">
            <a href="/blog" className="text-paper-dim hover:text-paper">
              Blog
            </a>
            <a href="/#services" className="hidden text-paper-dim hover:text-paper sm:inline">
              Services
            </a>
            <a
              href={CALENDLY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-signal px-3 py-2 font-semibold text-ink-950 hover:bg-signal-hot"
            >
              {PRIMARY_CTA_LABEL}
            </a>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="relative outline-none">
        {children}
      </main>
      <footer className="border-t border-line">
        <div className="shell flex flex-col gap-3 py-10 text-sm text-paper-dim sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {year} ReDevOps. All rights reserved.</p>
          <div className="flex flex-wrap gap-5">
            <a href="/" className="hover:text-paper">
              Home
            </a>
            <a href="/#faq" className="hover:text-paper">
              FAQ
            </a>
            <a href={CONTACT_MAILTO} className="hover:text-paper">
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
      </footer>
    </>
  )
}
