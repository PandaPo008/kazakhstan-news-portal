import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getNews } from "@/lib/api"
import { categoryLabels, categoryDescriptions } from "@/lib/i18n"
import type { CategoryKey } from "@/lib/types"
import { CategoryHeader } from "@/components/category-header"
import { NewsGrid } from "@/components/news-grid"

const CATEGORIES: CategoryKey[] = [
  "zhkh",
  "utilities",
  "landscaping",
  "housing",
  "infrastructure",
]

const PAGE_SIZE = 9

function isCategory(value: string): value is CategoryKey {
  return (CATEGORIES as string[]).includes(value)
}

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ category }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>
}): Promise<Metadata> {
  const { category } = await params
  if (!isCategory(category)) return { title: "Рубрика не найдена" }
  const title = categoryLabels[category].ru
  const description = categoryDescriptions[category].ru
  return {
    title,
    description,
    alternates: { canonical: `/category/${category}` },
    openGraph: { title, description, type: "website" },
  }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>
}) {
  const { category } = await params
  if (!isCategory(category)) notFound()

  const { items, page, totalPages } = await getNews({
    category,
    page: 1,
    pageSize: PAGE_SIZE,
  })

  return (
    <div>
      <CategoryHeader category={category} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <NewsGrid
          initialItems={items}
          initialPage={page}
          totalPages={totalPages}
          pageSize={PAGE_SIZE}
          category={category}
        />
      </div>
    </div>
  )
}
