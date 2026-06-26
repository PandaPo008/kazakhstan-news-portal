import type { MetadataRoute } from "next"
import { getAllArticles } from "@/lib/api"

const siteUrl = "https://qala-news.vercel.app"

const categories = [
  "zhkh",
  "utilities",
  "landscaping",
  "housing",
  "infrastructure",
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await getAllArticles()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: new Date(), changeFrequency: "hourly", priority: 1 },
  ]

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${siteUrl}/category/${c}`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: 0.7,
  }))

  const articleRoutes: MetadataRoute.Sitemap = articles.map((a) => ({
    url: `${siteUrl}/news/${a.slug}`,
    lastModified: new Date(a.date),
    changeFrequency: "weekly",
    priority: 0.8,
  }))

  return [...staticRoutes, ...categoryRoutes, ...articleRoutes]
}
