import type { CategoryKey, Locale } from "./types"

export const locales: Locale[] = ["ru", "kz"]
export const defaultLocale: Locale = "ru"

export const categoryLabels: Record<CategoryKey, Record<Locale, string>> = {
  zhkh: { ru: "ЖКХ", kz: "ТКШ" },
  utilities: { ru: "Коммунальные услуги", kz: "Коммуналдық қызметтер" },
  landscaping: { ru: "Благоустройство", kz: "Көркейту" },
  housing: { ru: "Дома и ЖК", kz: "Үйлер мен ТК" },
  infrastructure: { ru: "Инфраструктура", kz: "Инфрақұрылым" },
}

export const categoryDescriptions: Record<CategoryKey, Record<Locale, string>> = {
  zhkh: {
    ru: "Новости и реформы жилищно-коммунального хозяйства, тарифы, управление домами.",
    kz: "Тұрғын үй-коммуналдық шаруашылық жаңалықтары мен реформалары, тарифтер, үйлерді басқару.",
  },
  utilities: {
    ru: "Тепло, вода, электричество и газ: ремонты, отключения и модернизация сетей.",
    kz: "Жылу, су, электр және газ: жөндеулер, ажыратулар және желілерді жаңарту.",
  },
  landscaping: {
    ru: "Благоустройство дворов, парков и общественных пространств в городах Казахстана.",
    kz: "Қазақстан қалаларындағы аулаларды, саябақтарды және қоғамдық кеңістіктерді көркейту.",
  },
  housing: {
    ru: "Новые жилые комплексы, сдача домов, ипотека и рынок жилья.",
    kz: "Жаңа тұрғын кешендер, үйлерді пайдалануға беру, ипотека және тұрғын үй нарығы.",
  },
  infrastructure: {
    ru: "Дороги, мосты, транспорт и инженерные сети развивающихся городов.",
    kz: "Дамушы қалалардың жолдары, көпірлері, көлігі және инженерлік желілері.",
  },
}

export const dictionary = {
  ru: {
    "site.name": "Qala News",
    "site.tagline": "Новости ЖКХ и городской среды Казахстана",
    "nav.home": "Главная",
    "nav.zhkh": "ЖКХ",
    "nav.utilities": "Коммунальные услуги",
    "nav.landscaping": "Благоустройство",
    "nav.housing": "Дома и ЖК",
    "nav.infrastructure": "Инфраструктура",
    "action.search": "Поиск",
    "action.searchPlaceholder": "Поиск новостей...",
    "action.menu": "Меню",
    "action.close": "Закрыть",
    "action.theme": "Сменить тему",
    "action.readMore": "Читать далее",
    "action.loadMore": "Показать ещё",
    "action.allNews": "Все новости",
    "section.popular": "Популярное",
    "section.latest": "Последние новости",
    "section.related": "Похожие новости",
    "section.categories": "Рубрики",
    "search.results": "Результаты поиска",
    "search.empty": "Ничего не найдено. Попробуйте другой запрос.",
    "search.prompt": "Введите запрос, чтобы найти новости.",
    "page.notFound": "Новость не найдена",
    "page.backHome": "Вернуться на главную",
    "footer.about": "Современный новостной портал о жилищно-коммунальном хозяйстве, жилых комплексах, благоустройстве и городской инфраструктуре Казахстана.",
    "footer.sections": "Разделы",
    "footer.rights": "Все права защищены.",
    "meta.published": "Опубликовано",
    "category.newsCount": "материалов",
  },
  kz: {
    "site.name": "Qala News",
    "site.tagline": "Қазақстанның ТКШ және қалалық орта жаңалықтары",
    "nav.home": "Басты бет",
    "nav.zhkh": "ТКШ",
    "nav.utilities": "Коммуналдық қызметтер",
    "nav.landscaping": "Көркейту",
    "nav.housing": "Үйлер мен ТК",
    "nav.infrastructure": "Инфрақұрылым",
    "action.search": "Іздеу",
    "action.searchPlaceholder": "Жаңалықтарды іздеу...",
    "action.menu": "Мәзір",
    "action.close": "Жабу",
    "action.theme": "Тақырыпты ауыстыру",
    "action.readMore": "Толығырақ",
    "action.loadMore": "Тағы көрсету",
    "action.allNews": "Барлық жаңалықтар",
    "section.popular": "Танымал",
    "section.latest": "Соңғы жаңалықтар",
    "section.related": "Ұқсас жаңалықтар",
    "section.categories": "Айдарлар",
    "search.results": "Іздеу нәтижелері",
    "search.empty": "Ештеңе табылмады. Басқа сұраныс жасап көріңіз.",
    "search.prompt": "Жаңалықтарды табу үшін сұраныс енгізіңіз.",
    "page.notFound": "Жаңалық табылмады",
    "page.backHome": "Басты бетке оралу",
    "footer.about": "Қазақстанның тұрғын үй-коммуналдық шаруашылығы, тұрғын кешендері, көркейту және қалалық инфрақұрылымы туралы заманауи жаңалық порталы.",
    "footer.sections": "Бөлімдер",
    "footer.rights": "Барлық құқықтар қорғалған.",
    "meta.published": "Жарияланды",
    "category.newsCount": "материал",
  },
} as const

export type TranslationKey = keyof (typeof dictionary)["ru"]

export function t(locale: Locale, key: TranslationKey): string {
  return dictionary[locale][key] ?? dictionary.ru[key] ?? key
}

export function formatDate(dateISO: string, locale: Locale): string {
  const date = new Date(dateISO)
  return new Intl.DateTimeFormat(locale === "kz" ? "kk-KZ" : "ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date)
}
