"use client"

import Link from "next/link"
import { Calendar } from "lucide-react"
import { useLocale } from "./locale-provider"
import { categoryLabels } from "@/lib/i18n"
import type { Article } from "@/lib/types"

export function CategoryBadge({
  article,
  className = "",
  asLink = true,
}: {
  article: Article
  className?: string
  asLink?: boolean
}) {
  const { locale } = useLocale()
  const classes = `inline-flex w-fit items-center rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground transition-colors hover:bg-accent ${className}`
  if (!asLink) {
    return <span className={classes}>{categoryLabels[article.category][locale]}</span>
  }

  return (
    <Link
      href={`/category/${article.category}`}
      className={classes}
    >
      {categoryLabels[article.category][locale]}
    </Link>
  )
}

export function ArticleCard({ article }: { article: Article }) {
  const { tr, formatDate } = useLocale()

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-lg">
      <Link
        href={`/news/${article.slug}`}
        className="relative block aspect-[16/10] overflow-hidden bg-slate-100"
      >
        <img
          src={article.image || "/placeholder.svg"}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-lg transition-transform duration-300 group-hover:scale-[1.15]"
        />
        <img
          src={article.image || "/placeholder.svg"}
          alt={tr(article.title)}
          className="relative h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <CategoryBadge article={article} className="absolute left-3 top-3" asLink={false} />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-pretty text-base font-bold leading-snug text-foreground">
          <Link
            href={`/news/${article.slug}`}
            className="transition-colors hover:text-primary"
          >
            {tr(article.title)}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
          {tr(article.excerpt)}
        </p>
        <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          <time dateTime={article.date}>{formatDate(article.date)}</time>
        </div>
      </div>
    </article>
  )
}

export function CompactArticleItem({
  article,
  index,
}: {
  article: Article
  index?: number
}) {
  const { tr, formatDate } = useLocale()

  return (
    <Link
      href={`/news/${article.slug}`}
      className="group flex gap-3 rounded-lg p-2 transition-colors hover:bg-muted"
    >
      {typeof index === "number" ? (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-sm font-bold text-primary">
          {index + 1}
        </span>
      ) : (
        <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-md bg-slate-100">
          <img
            src={article.image || "/placeholder.svg"}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-md"
          />
          <img
            src={article.image || "/placeholder.svg"}
            alt=""
            className="relative h-full w-full object-contain p-1"
          />
        </span>
      )}
      <div className="min-w-0">
        <h4 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
          {tr(article.title)}
        </h4>
        <time
          dateTime={article.date}
          className="mt-1 block text-xs text-muted-foreground"
        >
          {formatDate(article.date)}
        </time>
      </div>
    </Link>
  )
}
