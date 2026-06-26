"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Search, X } from "lucide-react"
import { useLocale } from "./locale-provider"
import { categoryLabels } from "@/lib/i18n"
import type { Article } from "@/lib/types"

export function SearchDialog() {
  const { t, tr, locale } = useLocale()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Article[]>([])
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      inputRef.current?.focus()
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
      setQuery("")
      setResults([])
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [open])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        })
        const data = await res.json()
        setResults(data.items ?? [])
      } catch {
        // aborted or failed
      } finally {
        setLoading(false)
      }
    }, 200)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  return (
    <>
      <button
        type="button"
        aria-label={t("action.search")}
        title={t("action.search")}
        onClick={() => setOpen(true)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Search className="h-[18px] w-[18px]" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-start justify-center bg-foreground/40 p-4 backdrop-blur-sm sm:pt-24"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t("action.search")}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("action.searchPlaceholder")}
                className="h-14 w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                aria-label={t("action.close")}
                onClick={() => setOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              {query.trim() === "" && (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  {t("search.prompt")}
                </p>
              )}
              {query.trim() !== "" && !loading && results.length === 0 && (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  {t("search.empty")}
                </p>
              )}
              <ul className="flex flex-col">
                {results.map((article) => (
                  <li key={article.id}>
                    <Link
                      href={`/news/${article.slug}`}
                      onClick={() => setOpen(false)}
                      className="flex gap-3 rounded-lg p-2 transition-colors hover:bg-muted"
                    >
                      <img
                        src={article.image || "/placeholder.svg"}
                        alt=""
                        className="h-14 w-20 shrink-0 rounded-md object-cover"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-medium text-primary">
                          {categoryLabels[article.category][locale]}
                        </span>
                        <p className="line-clamp-2 text-sm font-medium text-foreground">
                          {tr(article.title)}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
