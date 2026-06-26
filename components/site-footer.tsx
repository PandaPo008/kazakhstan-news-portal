"use client"

import Link from "next/link"
import { Building2 } from "lucide-react"
import { useLocale } from "./locale-provider"
import { navItems } from "@/lib/nav"

export function SiteFooter() {
  const { t } = useLocale()
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight text-foreground">
              Qala<span className="text-primary">News</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {t("footer.about")}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {t("footer.sections")}
          </h3>
          <ul className="mt-4 grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  {t(item.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
          <span>
            &copy; {year} Qala News. {t("footer.rights")}
          </span>
        </div>
      </div>
    </footer>
  )
}
