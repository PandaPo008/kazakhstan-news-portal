import type { Article, CategoryKey, PaginatedArticles } from "./types"

/**
 * Strapi-ready data layer.
 *
 * If `NEXT_PUBLIC_STRAPI_URL` is set, requests hit the Strapi REST API:
 *   GET /api/articles?pagination[page]=1&pagination[pageSize]=10&sort=publishedAt:desc
 * The site reads news from Strapi only. If Strapi is not configured or has no
 * matching records, callers receive an empty result.
 */

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL
const STRAPI_INTERNAL_URL = process.env.STRAPI_INTERNAL_URL
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN

const DEFAULT_PAGE_SIZE = 9

type StrapiEntry = {
  id: number
  attributes?: Record<string, unknown>
} & Record<string, unknown>

function strapiHeaders(): HeadersInit {
  const headers: HeadersInit = { "Content-Type": "application/json" }
  if (STRAPI_TOKEN) headers["Authorization"] = `Bearer ${STRAPI_TOKEN}`
  return headers
}

function strapiBaseUrl(): string {
  return STRAPI_INTERNAL_URL || STRAPI_URL || ""
}

function localized(ru?: unknown, kz?: unknown): { ru: string; kz: string } {
  const ruText = repairText(String(ru ?? ""))
  const kzText = repairText(String(kz ?? ruText))
  return { ru: ruText, kz: kzText }
}

function repairText(value: string): string {
  if (!/[ÐÑÒÓ]/.test(value)) return value

  try {
    const repaired = Buffer.from(value, "latin1").toString("utf8")
    return repaired.includes("�") ? value : repaired
  } catch {
    return value
  }
}

function mediaUrl(value: any): string {
  const raw =
    value?.data?.attributes?.url ??
    value?.data?.url ??
    value?.attributes?.url ??
    value?.url ??
    value

  if (typeof raw !== "string" || !raw) return "/placeholder.svg"
  if (raw.startsWith("http")) return raw
  return `${STRAPI_URL ?? STRAPI_INTERNAL_URL ?? ""}${raw}`
}

function categoryKey(value: any): CategoryKey {
  const raw =
    value?.data?.attributes?.slug ??
    value?.data?.slug ??
    value?.attributes?.slug ??
    value?.slug ??
    value
  const slug = String(raw ?? "").toLowerCase()
  if (slug.includes("water")) return "utilities"
  if (slug.includes("road") || slug.includes("infrastructure")) {
    return "infrastructure"
  }
  if (slug.includes("land") || slug.includes("park")) return "landscaping"
  if (slug.includes("housing") || slug.includes("home")) return "housing"
  return "zhkh"
}

function splitContent(ru?: unknown, kz?: unknown) {
  const ruParts = String(ru ?? "")
    .split(/\n{2,}/)
    .map((item) => repairText(item.trim()))
    .filter(Boolean)
  const kzParts = String(kz ?? ru ?? "")
    .split(/\n{2,}/)
    .map((item) => repairText(item.trim()))
    .filter(Boolean)
  const max = Math.max(ruParts.length, kzParts.length, 1)

  return Array.from({ length: max }, (_, index) => ({
    ru: ruParts[index] ?? ruParts[0] ?? "",
    kz: kzParts[index] ?? kzParts[0] ?? ruParts[index] ?? "",
  }))
}

// Normalize a Strapi entry (v4/v5) into our Article shape. Adjust field
// names here if your content-type differs.
function normalize(entry: StrapiEntry): Article {
  const a = (entry.attributes ?? entry) as Record<string, any>
  const title = localized(a.titleRu ?? a.title?.ru ?? a.title, a.titleKz ?? a.title?.kz)
  const excerpt = localized(
    a.summaryRu ?? a.excerpt?.ru ?? a.excerpt,
    a.summaryKz ?? a.excerpt?.kz,
  )

  return {
    id: entry.id,
    slug: a.slug,
    category: categoryKey(a.category),
    image: mediaUrl(a.coverImage ?? a.image ?? a.originalImageUrl),
    date: a.date ?? a.publishedAt ?? a.createdAt,
    popular: Boolean(a.popular ?? a.isImportant),
    featured: Boolean(a.featured ?? a.isFeatured),
    title,
    excerpt,
    content: Array.isArray(a.content)
      ? a.content
      : splitContent(a.contentRu ?? a.content?.ru ?? a.content, a.contentKz ?? a.content?.kz),
  }
}

type GetNewsOptions = {
  page?: number
  pageSize?: number
  category?: CategoryKey
}

export async function getNews(
  options: GetNewsOptions = {},
): Promise<PaginatedArticles> {
  const page = Math.max(1, options.page ?? 1)
  const pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE
  const empty = { items: [], page, pageSize, total: 0, totalPages: 0 }

  const baseUrl = strapiBaseUrl()
  if (!baseUrl) return empty

  try {
    const params = new URLSearchParams()
    const shouldFilterCategory = Boolean(options.category && options.category !== "zhkh")
    params.set("pagination[page]", shouldFilterCategory ? "1" : String(page))
    params.set("pagination[pageSize]", shouldFilterCategory ? "200" : String(pageSize))
    params.set("sort", "publishedAt:desc")
    params.set("populate", "*")

    const res = await fetch(`${baseUrl}/api/articles?${params.toString()}`, {
      headers: strapiHeaders(),
      cache: "no-store",
    })
    if (!res.ok) return empty
    const json = await res.json()
    const allItems = (json.data as StrapiEntry[]).map(normalize)
    if (shouldFilterCategory) {
      const filtered = allItems.filter((item) => item.category === options.category)
      const total = filtered.length
      const start = (page - 1) * pageSize
      return {
        items: filtered.slice(start, start + pageSize),
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      }
    }

    const items = allItems
    const total = json.meta?.pagination?.total ?? items.length
    const totalPages =
      json.meta?.pagination?.pageCount ?? Math.ceil(total / pageSize)
    return { items, page, pageSize, total, totalPages }
  } catch {
    return empty
  }
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  const baseUrl = strapiBaseUrl()
  if (!baseUrl) return null

  try {
    const params = new URLSearchParams()
    params.set("filters[slug][$eq]", slug)
    params.set("populate", "*")
    const res = await fetch(`${baseUrl}/api/articles?${params.toString()}`, {
      headers: strapiHeaders(),
      cache: "no-store",
    })
    if (!res.ok) return null
    const json = await res.json()
    const entry = (json.data as StrapiEntry[])[0]
    return entry ? normalize(entry) : null
  } catch {
    return null
  }
}

export async function getFeaturedArticle(): Promise<Article | null> {
  const { items } = await getNews({ pageSize: 50 })
  return items.find((a) => a.featured) ?? items[0] ?? null
}

export async function getPopularArticles(limit = 4): Promise<Article[]> {
  const { items } = await getNews({ pageSize: 50 })
  const popular = items.filter((a) => a.popular)
  const pool = popular.length >= limit ? popular : items
  return pool.slice(0, limit)
}

export async function getRelatedArticles(
  article: Article,
  limit = 4,
): Promise<Article[]> {
  const { items } = await getNews({ pageSize: 50 })
  return items
    .filter((a) => a.id !== article.id && a.category === article.category)
    .slice(0, limit)
}

export async function getLatestArticles(limit = 5): Promise<Article[]> {
  const { items } = await getNews({ pageSize: limit })
  return items
}

export async function getAllArticles(): Promise<Article[]> {
  const { items } = await getNews({ pageSize: 200 })
  return items
}

export async function searchArticles(query: string): Promise<Article[]> {
  const all = await getAllArticles()
  const q = query.trim().toLowerCase()
  if (!q) return []
  return all.filter((a) => {
    const haystack = [
      a.title.ru,
      a.title.kz,
      a.excerpt.ru,
      a.excerpt.kz,
      a.category,
    ]
      .join(" ")
      .toLowerCase()
    return haystack.includes(q)
  })
}
