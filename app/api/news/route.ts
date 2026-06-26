import { NextResponse } from "next/server"
import { getNews } from "@/lib/api"
import type { CategoryKey } from "@/lib/types"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page") ?? "1")
  const pageSize = Number(searchParams.get("pageSize") ?? "9")
  const category = searchParams.get("category") as CategoryKey | null

  const result = await getNews({
    page,
    pageSize,
    category: category ?? undefined,
  })
  return NextResponse.json(result)
}
