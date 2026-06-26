"use client"

import { useLocale } from "./locale-provider"
import { categoryLabels, categoryDescriptions } from "@/lib/i18n"
import type { CategoryKey } from "@/lib/types"

export function CategoryHeader({ category }: { category: CategoryKey }) {
  const { locale } = useLocale()
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <span className="inline-flex h-6 items-center rounded-full bg-primary/10 px-3 text-xs font-semibold uppercase tracking-wide text-primary">
          {categoryLabels[category][locale]}
        </span>
        <h1 className="mt-3 text-balance text-3xl font-bold text-foreground sm:text-4xl">
          {categoryLabels[category][locale]}
        </h1>
        <p className="mt-2 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          {categoryDescriptions[category][locale]}
        </p>
      </div>
    </header>
  )
}
