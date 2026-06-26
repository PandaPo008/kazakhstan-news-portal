"use client"

import Link from "next/link"
import { ArrowLeft, Calendar } from "lucide-react"
import { useLocale } from "./locale-provider"
import { CategoryBadge, CompactArticleItem } from "./article-card"
import { categoryLabels } from "@/lib/i18n"
import type { Article } from "@/lib/types"

export function ArticleView({
  article,
  related,
  latest,
}: {
  article: Article
  related: Article[]
  latest: Article[]
}) {
  const { tr, locale, formatDate, t } = useLocale()

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("nav.home")}
      </Link>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="min-w-0">
          <CategoryBadge article={article} />
          <h1 className="mt-4 text-balance text-3xl font-bold leading-tight text-foreground sm:text-4xl">
            {tr(article.title)}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              <time dateTime={article.date}>
                {t("meta.published")}: {formatDate(article.date)}
              </time>
            </span>
            <Link
              href={`/category/${article.category}`}
              className="font-medium text-primary hover:underline"
            >
              {categoryLabels[article.category][locale]}
            </Link>
          </div>

          <a
            href={article.image || "/placeholder.svg"}
            target="_blank"
            rel="noreferrer"
            className="group relative mt-6 block overflow-hidden rounded-xl border border-border bg-slate-100"
          >
            <img
              src={article.image || "/placeholder.svg"}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-xl transition-transform duration-300 group-hover:scale-[1.15]"
            />
            <img
              src={article.image || "/placeholder.svg"}
              alt={tr(article.title)}
              className="relative max-h-[720px] min-h-[260px] w-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.01]"
            />
          </a>

          <div className="mt-8 flex flex-col gap-5 text-pretty text-base leading-relaxed text-foreground/90">
            <p className="text-lg font-medium text-foreground">
              {tr(article.excerpt)}
            </p>
            {article.content.map((paragraph, i) => (
              <p key={i}>{tr(paragraph)}</p>
            ))}
          </div>
        </article>

        <aside className="flex flex-col gap-8">
          {related.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-4">
              <h2 className="mb-3 flex items-center gap-2 px-1 text-lg font-bold text-foreground">
                <span className="h-5 w-1.5 rounded-full bg-primary" />
                {t("section.related")}
              </h2>
              <div className="flex flex-col divide-y divide-border">
                {related.map((item) => (
                  <div key={item.id} className="py-1.5 first:pt-0">
                    <CompactArticleItem article={item} />
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-3 flex items-center gap-2 px-1 text-lg font-bold text-foreground">
              <span className="h-5 w-1.5 rounded-full bg-primary" />
              {t("section.latest")}
            </h2>
            <div className="flex flex-col divide-y divide-border">
              {latest.map((item) => (
                <div key={item.id} className="py-1.5 first:pt-0">
                  <CompactArticleItem article={item} />
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
