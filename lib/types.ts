export type Locale = "ru" | "kz"

export type LocalizedString = {
  ru: string
  kz: string
}

export type CategoryKey =
  | "zhkh"
  | "utilities"
  | "landscaping"
  | "housing"
  | "infrastructure"

export type Article = {
  id: number
  slug: string
  category: CategoryKey
  image: string
  date: string
  popular?: boolean
  featured?: boolean
  title: LocalizedString
  excerpt: LocalizedString
  content: LocalizedString[]
}

export type PaginatedArticles = {
  items: Article[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}
