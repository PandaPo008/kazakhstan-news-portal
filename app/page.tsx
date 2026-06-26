import { FeaturedHero } from "@/components/featured-hero"
import { NewsGrid } from "@/components/news-grid"
import { SectionHeading } from "@/components/section-heading"
import { getFeaturedArticle, getNews, getPopularArticles } from "@/lib/api"

export default async function HomePage() {
  const [featured, popular, { items, page, totalPages, pageSize }] =
    await Promise.all([
      getFeaturedArticle(),
      getPopularArticles(4),
      getNews({ page: 1, pageSize: 9 }),
    ])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {featured && <FeaturedHero featured={featured} popular={popular} />}

      <div className={featured ? "mt-14" : ""}>
        <SectionHeading titleKey="section.latest" />
        <NewsGrid
          initialItems={items}
          initialPage={page}
          totalPages={totalPages}
          pageSize={pageSize}
        />
      </div>
    </div>
  )
}
