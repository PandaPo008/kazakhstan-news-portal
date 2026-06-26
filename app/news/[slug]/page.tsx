import type { Metadata } from "next"
import { notFound } from "next/navigation"
import {
  getArticleBySlug,
  getRelatedArticles,
  getAllArticles,
  getLatestArticles,
} from "@/lib/api"
import { categoryLabels } from "@/lib/i18n"
import { ArticleView } from "@/components/article-view"

export const dynamicParams = true

export async function generateStaticParams() {
  const articles = await getAllArticles()
  return articles.map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const article = await getArticleBySlug(slug)
  if (!article) return { title: "Новость не найдена" }

  const title = article.title.ru
  const description = article.excerpt.ru
  return {
    title,
    description,
    keywords: [
      "ЖК",
      "новости",
      "ЖКХ",
      "благоустройство",
      "инфраструктура",
      "Казахстан",
      categoryLabels[article.category].ru,
    ],
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: article.date,
      images: [{ url: article.image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [article.image],
    },
    alternates: { canonical: `/news/${article.slug}` },
  }
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const article = await getArticleBySlug(slug)
  if (!article) notFound()

  const [related, latest] = await Promise.all([
    getRelatedArticles(article),
    getLatestArticles(5),
  ])

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title.ru,
    description: article.excerpt.ru,
    image: [article.image],
    datePublished: article.date,
    dateModified: article.date,
    articleSection: categoryLabels[article.category].ru,
    publisher: {
      "@type": "Organization",
      name: "Qala News",
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ArticleView article={article} related={related} latest={latest} />
    </>
  )
}
