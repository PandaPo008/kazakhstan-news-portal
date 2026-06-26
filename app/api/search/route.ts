import { NextResponse } from "next/server"
import { searchArticles } from "@/lib/api"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get("q") ?? ""
  if (!query.trim()) return NextResponse.json({ items: [] })
  const items = await searchArticles(query)
  return NextResponse.json({ items })
}
