"use client"

import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { useLocale } from "./locale-provider"
import type { TranslationKey } from "@/lib/i18n"

export function SectionHeading({
  titleKey,
  href,
}: {
  titleKey: TranslationKey
  href?: string
}) {
  const { t } = useLocale()
  return (
    <div className="mb-5 flex items-center justify-between gap-4">
      <h2 className="flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
        <span className="h-6 w-1.5 rounded-full bg-primary" />
        {t(titleKey)}
      </h2>
      {href && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-accent"
        >
          {t("action.allNews")}
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  )
}
