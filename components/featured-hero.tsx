"use client"

import Link from "next/link"
import { Calendar } from "lucide-react"
import { useLocale } from "./locale-provider"
import { CompactArticleItem } from "./article-card"
import { categoryLabels } from "@/lib/i18n"
import type { Article } from "@/lib/types"

export function FeaturedHero({
  featured,
  popular,
}: {
  featured: Article
  popular: Article[]
}) {
  const { tr, locale, formatDate, t } = useLocale()

  return (
    <section className="grid gap-6 lg:grid-cols-3">
      <Link
        href={`/news/${featured.slug}`}
        className="group relative col-span-2 flex min-h-[320px] items-end overflow-hidden rounded-xl border border-border bg-slate-950 sm:min-h-[420px]"
      >
        <img
          src={featured.image || "/placeholder.svg"}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-xl transition-transform duration-500 group-hover:scale-[1.15]"
        />
        <img
          src={featured.image || "/placeholder.svg"}
          alt={tr(featured.title)}
          className="absolute inset-0 h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-slate-950/10" />
        <div className="relative z-10 p-6 sm:p-8">
          <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            {categoryLabels[featured.category][locale]}
          </span>
          <h1 className="mt-3 text-balance text-2xl font-bold leading-tight text-white sm:text-4xl">
            {tr(featured.title)}
          </h1>
          <p className="mt-3 hidden max-w-2xl text-pretty text-sm leading-relaxed text-slate-200 sm:block">
            {tr(featured.excerpt)}
          </p>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-300">
            <Calendar className="h-3.5 w-3.5" />
            <time dateTime={featured.date}>{formatDate(featured.date)}</time>
          </div>
        </div>
      </Link>

      <aside className="flex flex-col rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 flex items-center gap-2 px-1 text-lg font-bold text-foreground">
          <span className="h-5 w-1.5 rounded-full bg-primary" />
          {t("section.popular")}
        </h2>
        <div className="flex flex-col divide-y divide-border">
          {popular.map((article, i) => (
            <div key={article.id} className="py-1.5 first:pt-0">
              <CompactArticleItem article={article} index={i} />
            </div>
          ))}
        </div>
      </aside>
    </section>
  )
}
