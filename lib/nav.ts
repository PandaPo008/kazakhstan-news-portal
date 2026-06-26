import type { CategoryKey } from "./types"
import type { TranslationKey } from "./i18n"

export type NavItem = {
  href: string
  labelKey: TranslationKey
  category?: CategoryKey
}

export const navItems: NavItem[] = [
  { href: "/", labelKey: "nav.home" },
  { href: "/category/zhkh", labelKey: "nav.zhkh", category: "zhkh" },
  {
    href: "/category/utilities",
    labelKey: "nav.utilities",
    category: "utilities",
  },
  {
    href: "/category/landscaping",
    labelKey: "nav.landscaping",
    category: "landscaping",
  },
  { href: "/category/housing", labelKey: "nav.housing", category: "housing" },
  {
    href: "/category/infrastructure",
    labelKey: "nav.infrastructure",
    category: "infrastructure",
  },
]
