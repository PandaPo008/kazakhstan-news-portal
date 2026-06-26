"use client"

import { useState } from "react"
import { ArticleCard } from "./article-card"
import { useLocale } from "./locale-provider"
import type { Article, CategoryKey } from "@/lib/types"

export function NewsGrid({
  initialItems,
  initialPage,
  totalPages,
  pageSize,
  category,
}: {
  initialItems: Article[]
  initialPage: number
  totalPages: number
  pageSize: number
  category?: CategoryKey
}) {
  const { t } = useLocale()
  const [items, setItems] = useState<Article[]>(initialItems)
  const [page, setPage] = useState(initialPage)
  const [loading, setLoading] = useState(false)

  const hasMore = page < totalPages

  async function loadMore() {
    setLoading(true)
    try {
      const next = page + 1
      const params = new URLSearchParams({
        page: String(next),
        pageSize: String(pageSize),
      })
      if (category) params.set("category", category)
      const res = await fetch(`/api/news?${params.toString()}`)
      const data = await res.json()
      setItems((prev) => [...prev, ...(data.items ?? [])])
      setPage(next)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {!items.length && (
        <div className="rounded-lg border border-dashed border-border bg-card px-6 py-12 text-center text-sm text-muted-foreground">
          Новости пока не опубликованы в Strapi.
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>

      {hasMore && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="inline-flex items-center rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-accent disabled:opacity-60"
          >
            {loading ? "..." : t("action.loadMore")}
          </button>
        </div>
      )}
    </div>
  )
}
