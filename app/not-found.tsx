import Link from "next/link"

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <span className="text-6xl font-bold text-primary">404</span>
      <h1 className="mt-4 text-2xl font-bold text-foreground">
        Новость не найдена
      </h1>
      <p className="mt-2 text-muted-foreground">
        Запрашиваемая страница не существует или была перемещена.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-accent"
      >
        Вернуться на главную
      </Link>
    </div>
  )
}
