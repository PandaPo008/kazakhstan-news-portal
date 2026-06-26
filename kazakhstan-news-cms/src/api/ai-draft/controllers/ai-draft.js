'use strict';
const { factories } = require('@strapi/strapi');
const cheerio = require('cheerio');
const fs = require('fs/promises');
const path = require('path');
const os = require('os');
const EKNOT_KEYWORDS = [
    'жкх',
    'коммун',
    'коммунальные',
    'коммуналдық',
    'вода',
    'водоснабжение',
    'горячей воды',
    'холодной воды',
    'отключение воды',
    'канализация',
    'кәріз',
    'электричество',
    'электроснабжение',
    'свет',
    'жарық',
    'электр',
    'отопление',
    'тепло',
    'жылу',
    'дорога',
    'дороги',
    'жол',
    'жолдар',
    'улица',
    'улицы',
    'көше',
    'көшелер',
    'тротуар',
    'ремонт дорог',
    'ямочный ремонт',
    'благоустройство',
    'абаттандыру',
    'двор',
    'дворовые территории',
    'аула',
    'мусор',
    'вывоз мусора',
    'қоқыс',
    'санитар',
    'уборка',
    'тазалау',
    'снег',
    'қар',
    'авария',
    'аварийные работы',
    'акимат',
    'әкімдік',
    'уведомление',
    'хабарлама',
    'инфраструктура',
    'инженерные сети',
    'инженерлік желілер',
    'городские службы',
    'тұрғын',
    'тұрғындар',
    'тұрғын үй',
    'қалалық',
    'құрылыс',
    'ливневая',
    'нөсер',
    'iKOMEK',
    '109',
    'ikomek',
];
const BAD_TEXT_MARKERS = [
    'facebook',
    'instagram',
    'whatsapp',
    'youtube',
    'cookie',
    'javascript',
    'egov',
    'личный кабинет',
    'версия для слабовидящих',
    'skip to content',
    'поделиться',
    'share',
];
function cleanJsonText(text) {
    if (!text)
        return '';
    return text
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
function normalizeText(text) {
    return String(text || '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .replace(/\u00a0/g, ' ')
        .trim();
}
function normalizeUrgency(value) {
    const urgency = String(value || '').toLowerCase();
    if (['low', 'medium', 'high'].includes(urgency)) {
        return urgency;
    }
    return 'medium';
}
function getMediaId(media) {
    var _a, _b;
    if (!media)
        return null;
    if (Array.isArray(media))
        return ((_a = media[0]) === null || _a === void 0 ? void 0 : _a.id) || null;
    if (media === null || media === void 0 ? void 0 : media.id)
        return media.id;
    if ((_b = media === null || media === void 0 ? void 0 : media.data) === null || _b === void 0 ? void 0 : _b.id)
        return media.data.id;
    return null;
}
async function resolveCoverImageForArticle(strapi, draft, category) {
    // Priority for public news: real image from parsed source first, category image only as last fallback.
    // This prevents the frontend from showing empty/brand placeholders when RSS/Telegram provided a real image.
    const draftCoverId = getMediaId(draft.coverImage);
    if (draftCoverId) {
        return draftCoverId;
    }
    const originalImageUrl = Array.isArray(draft.originalImageUrls) && draft.originalImageUrls.length
        ? draft.originalImageUrls[0]
        : draft.originalImageUrl
            ? draft.originalImageUrl
            : '';
    if (originalImageUrl) {
        const uploadedImage = await uploadRemoteImageToStrapi(strapi, originalImageUrl, draft.generatedTitleRu || draft.originalTitle || 'article-cover');
        if (uploadedImage === null || uploadedImage === void 0 ? void 0 : uploadedImage.id) {
            return uploadedImage.id;
        }
    }
    const categoryCoverId = getMediaId(category === null || category === void 0 ? void 0 : category.defaultCoverImage);
    if (categoryCoverId) {
        return categoryCoverId;
    }
    if (category === null || category === void 0 ? void 0 : category.defaultImageUrl) {
        const uploadedImage = await uploadRemoteImageToStrapi(strapi, category.defaultImageUrl, category.nameRu || category.slug || 'category-cover');
        if (uploadedImage === null || uploadedImage === void 0 ? void 0 : uploadedImage.id) {
            return uploadedImage.id;
        }
    }
    return null;
}
function isRelevantByKeywords(text) {
    const normalized = String(text || '').toLowerCase();
    return EKNOT_KEYWORDS.some((keyword) => normalized.includes(keyword.toLowerCase()));
}
function normalizeHostname(value) {
    try {
        return new URL(value).hostname.replace(/^www\./, '').toLowerCase();
    }
    catch {
        return String(value || '').replace(/^www\./, '').toLowerCase();
    }
}
function isAllowedUrl(articleUrl, source) {
    const articleHost = normalizeHostname(articleUrl);
    const allowedDomain = source.allowedDomain || source.url || source.sourceUrl || '';
    const allowedHost = normalizeHostname(allowedDomain);
    if (!articleHost || !allowedHost)
        return false;
    return articleHost === allowedHost || articleHost.endsWith(`.${allowedHost}`);
}
function pushUnique(parts, value, minLength = 40) {
    const text = normalizeText(value);
    const lower = text.toLowerCase();
    if (text.length < minLength)
        return;
    if (text.length > 6000)
        return;
    if (BAD_TEXT_MARKERS.some((marker) => lower.includes(marker)))
        return;
    if (parts.some((item) => item === text || item.includes(text) || text.includes(item)))
        return;
    parts.push(text);
}
function collectStringsFromJson(value, parts, depth = 0) {
    if (depth > 8 || value === null || value === undefined)
        return;
    if (typeof value === 'string') {
        pushUnique(parts, value, 60);
        return;
    }
    if (Array.isArray(value)) {
        value.forEach((item) => collectStringsFromJson(item, parts, depth + 1));
        return;
    }
    if (typeof value === 'object') {
        const priorityKeys = [
            'articleBody',
            'body',
            'content',
            'description',
            'text',
            'title',
            'headline',
            'name',
            'shortDescription',
        ];
        priorityKeys.forEach((key) => {
            if (Object.prototype.hasOwnProperty.call(value, key)) {
                collectStringsFromJson(value[key], parts, depth + 1);
            }
        });
        Object.keys(value).forEach((key) => {
            if (!priorityKeys.includes(key)) {
                collectStringsFromJson(value[key], parts, depth + 1);
            }
        });
    }
}
function collectJsonFromScripts($, parts) {
    $('script').each((_, element) => {
        const raw = $(element).html() || '';
        const text = raw.trim();
        if (!text || text.length < 80)
            return;
        const type = String($(element).attr('type') || '').toLowerCase();
        if (type.includes('application/ld+json')) {
            try {
                collectStringsFromJson(JSON.parse(text), parts);
            }
            catch {
                // ignore broken JSON-LD
            }
        }
        if (text.includes('__NEXT_DATA__') ||
            text.includes('window.__NUXT__') ||
            text.includes('articleBody') ||
            text.includes('description') ||
            text.includes('content')) {
            const quotedStrings = text.match(/"([^"\\]*(?:\\.[^"\\]*)*)"/g) || [];
            quotedStrings.slice(0, 500).forEach((quoted) => {
                try {
                    const decoded = JSON.parse(quoted);
                    pushUnique(parts, decoded, 70);
                }
                catch {
                    // ignore
                }
            });
        }
    });
}
function extractCssUrl(value) {
    const match = String(value || '').match(/url\((['"]?)(.*?)\1\)/);
    return normalizeImageUrl((match === null || match === void 0 ? void 0 : match[2]) || '');
}
function normalizeImageUrl(url) {
    return String(url || '')
        .replace(/&amp;/g, '&')
        .replace(/^['"]|['"]$/g, '')
        .trim();
}
function isServiceTelegramImageUrl(url) {
    const value = String(url || '');
    return (!value ||
        value.includes('telegram.org/img/emoji') ||
        value.includes('vwsW_93sqEfqKCfNHJr2HsCWWh8DbbPZzgR0BZWxHD7jF11yRs5wViMuQXaeWFYb6NY2BCE2mcUNoBJY1EHDwIqqffXsIJqygO4pbAT0mUPwlsG3Mja068wQbXws-6IcM9ki_FgIHWd2ZoQaserT2WERQwUtSLMUI8oHZLWUQ1tCTbFUDAOMpVlAsJCWtJJgsauxrIQWeBbZ8mvKHQb1cV1CmWqu8eO1fAkVK0Rkp1QgMUiC9FdDODpz8m-Q4gmQUNAhnUumGC8mw5RxtYVjn_g0ViUni9oOiBrUKySIBPs_Tjxj9_OTZDv2u695E9AajblLcitLnDGZWgcNnBuuKw'));
}
function extractArticleTextFromHtml(html) {
    const $ = cheerio.load(html);
    const parts = [];
    collectJsonFromScripts($, parts);
    const metaTitle = $('meta[property="og:title"]').attr('content') ||
        $('meta[name="twitter:title"]').attr('content') ||
        '';
    const metaDescription = $('meta[name="description"]').attr('content') ||
        $('meta[property="og:description"]').attr('content') ||
        $('meta[name="twitter:description"]').attr('content') ||
        '';
    const imageUrl = normalizeImageUrl($('meta[property="og:image"]').attr('content') ||
        $('meta[name="twitter:image"]').attr('content') ||
        $('img').first().attr('src') ||
        '');
    pushUnique(parts, metaDescription, 40);
    $('script, style, noscript, svg, iframe, nav, footer, header, form, button').remove();
    const pageTitle = normalizeText($('h1').first().text()) ||
        normalizeText(metaTitle) ||
        normalizeText($('title').first().text()) ||
        'Материал из источника';
    const selectors = [
        'article',
        'main',
        '[role="main"]',
        '[class*="content"]',
        '[class*="Content"]',
        '[class*="news"]',
        '[class*="News"]',
        '[class*="article"]',
        '[class*="Article"]',
        '[class*="description"]',
        '[class*="Description"]',
        '[class*="body"]',
        '[class*="Body"]',
        '[class*="text"]',
        '[class*="Text"]',
        '[class*="detail"]',
        '[class*="Detail"]',
        '[class*="post"]',
        '[class*="Post"]',
        'section',
        'p',
        'li',
        'div',
        'span',
    ];
    selectors.forEach((selector) => {
        $(selector).each((_, element) => {
            const text = normalizeText($(element).text());
            pushUnique(parts, text, 60);
        });
    });
    let originalText = parts
        .sort((a, b) => b.length - a.length)
        .slice(0, 10)
        .join('\n\n');
    if (!originalText || originalText.length < 80) {
        const bodyText = normalizeText($('body').text());
        if (bodyText.length >= 120) {
            originalText = bodyText.slice(0, 6000);
        }
    }
    if ((!originalText || originalText.length < 80) && metaDescription) {
        originalText = `${pageTitle}\n\n${metaDescription}`;
    }
    return {
        pageTitle,
        originalText: originalText.slice(0, 9000),
        extractedLength: originalText.length,
        imageUrl,
    };
}
function extractTelegramImageUrls(message, $) {
    const urls = [];
    message.find('.tgme_widget_message_photo_wrap').each((_, element) => {
        const style = $(element).attr('style') || '';
        const imageUrl = extractCssUrl(style);
        if (imageUrl && !isServiceTelegramImageUrl(imageUrl) && !urls.includes(imageUrl)) {
            urls.push(imageUrl);
        }
        const dataSrc = normalizeImageUrl($(element).attr('data-src') || '');
        if (dataSrc && !isServiceTelegramImageUrl(dataSrc) && !urls.includes(dataSrc)) {
            urls.push(dataSrc);
        }
    });
    message.find('img').each((_, element) => {
        const image = $(element);
        if (image.closest('.tgme_widget_message_user_photo').length) {
            return;
        }
        const url = normalizeImageUrl($(element).attr('src') || '');
        // Telegram avatars are also img tags; use only actual Telegram CDN images as a fallback.
        if (url && url.includes('telesco.pe') && !isServiceTelegramImageUrl(url) && !urls.includes(url)) {
            urls.push(url);
        }
    });
    return urls;
}
function extractTelegramPostUrl(message, feedUrl) {
    const dataPost = String(message.attr('data-post') || '');
    if (dataPost.includes('/')) {
        return `https://t.me/${dataPost}`.replace('?single', '');
    }
    const dateHref = message.find('.tgme_widget_message_date a').attr('href') ||
        message.find('.tgme_widget_message_date').attr('href') ||
        '';
    if (dateHref) {
        return normalizeImageUrl(dateHref).replace('?single', '');
    }
    return feedUrl;
}
function extractTelegramPostsFromHtml(html, feedUrl) {
    const $ = cheerio.load(html);
    const posts = [];
    $('.tgme_widget_message').each((_, element) => {
        const message = $(element);
        const rawText = normalizeText(message
            .find('.tgme_widget_message_text')
            .text());
        const postUrl = extractTelegramPostUrl(message, feedUrl);
        const imageUrls = extractTelegramImageUrls(message, $);
        const imageUrl = imageUrls[0] || '';
        const postCode = String(message.attr('data-post') || '')
            .split('/')
            .pop() || '';
        const cleanText = rawText
            .replace(/#[\p{L}\p{N}_]+/gu, '')
            .replace(/\s+/g, ' ')
            .trim();
        const hasText = cleanText.length >= 40;
        const hasImage = imageUrls.length > 0;
        if (!hasText && !hasImage)
            return;
        // This is an internal fallback for the draft only. It must not become a public
        // “look at the image” placeholder in generated news.
        const fallbackText = hasImage
            ? 'Публикация iKOMEK109 содержит медиа-материалы без текстового описания. Требуется проверка администратором перед публикацией.'
            : '';
        const finalText = hasText ? cleanText : fallbackText;
        posts.push({
            title: hasText
                ? cleanText.slice(0, 100)
                : `Публикация iKOMEK109 ${postCode}`,
            text: finalText,
            url: postUrl,
            imageUrl,
            imageUrls,
            hasText,
            hasImage,
        });
    });
    return posts.filter((post, index, arr) => {
        return arr.findIndex((item) => item.url === post.url) === index;
    });
}
async function getAiSetting(strapi) {
    try {
        const settings = await strapi
            .documents('api::ai-setting.ai-setting')
            .findFirst({ status: 'published' });
        return settings || null;
    }
    catch (error) {
        strapi.log.warn('AI Setting не найден или не опубликован');
        return null;
    }
}
async function findExistingDraftByOriginalUrl(strapi, originalUrl) {
    if (!originalUrl)
        return null;
    try {
        const existing = await strapi.documents('api::ai-draft.ai-draft').findMany({
            filters: {
                originalUrl: {
                    $eq: originalUrl,
                },
            },
            status: 'published',
            limit: 1,
        });
        return (existing === null || existing === void 0 ? void 0 : existing[0]) || null;
    }
    catch (error) {
        strapi.log.warn('Не удалось проверить дубликаты AI Draft');
        return null;
    }
}
async function uploadRemoteImageToStrapi(strapi, imageUrl, title = 'ai-draft-image') {
    if (!imageUrl || imageUrl.startsWith('data:'))
        return null;
    try {
        const response = await fetch(imageUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
                Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
                'Accept-Language': 'ru-RU,ru;q=0.9,kk;q=0.8,en;q=0.5',
                Referer: imageUrl.includes('telesco.pe') ? 'https://t.me/' : 'https://www.gov.kz/',
                Origin: imageUrl.includes('telesco.pe') ? 'https://t.me' : 'https://www.gov.kz',
            },
        });
        if (!response.ok) {
            strapi.log.warn(`Не удалось скачать изображение: ${response.status}`);
            return null;
        }
        const contentType = response.headers.get('content-type') || 'image/jpeg';
        if (!contentType.startsWith('image/')) {
            strapi.log.warn(`URL не является изображением: ${contentType}`);
            return null;
        }
        const buffer = Buffer.from(await response.arrayBuffer());
        if (!buffer.length)
            return null;
        const ext = contentType.includes('png') ? '.png' :
            contentType.includes('webp') ? '.webp' :
                contentType.includes('gif') ? '.gif' :
                    contentType.includes('svg') ? '.svg' :
                        '.jpg';
        const safeName = String(title || 'ai-draft-image')
            .replace(/[^\wа-яА-ЯёЁ-]+/g, '-')
            .replace(/-+/g, '-')
            .slice(0, 60) || 'ai-draft-image';
        const fileName = `${safeName}-${Date.now()}${ext}`;
        const tmpPath = path.join(os.tmpdir(), fileName);
        await fs.writeFile(tmpPath, buffer);
        const uploadedFiles = await strapi.plugin('upload').service('upload').upload({
            data: {},
            files: {
                filepath: tmpPath,
                path: tmpPath,
                name: fileName,
                type: contentType,
                size: buffer.length,
            },
        });
        await fs.unlink(tmpPath).catch(() => null);
        return (uploadedFiles === null || uploadedFiles === void 0 ? void 0 : uploadedFiles[0]) || null;
    }
    catch (error) {
        strapi.log.warn('Ошибка загрузки изображения в Strapi');
        strapi.log.warn(error);
        return null;
    }
}
async function uploadRemoteImagesToStrapi(strapi, imageUrls, title = 'news-gallery-image') {
    const uniqueUrls = Array.from(new Set((imageUrls || []).filter(Boolean))).slice(0, 8);
    const uploadedIds = [];
    for (const imageUrl of uniqueUrls) {
        try {
            const uploaded = await uploadRemoteImageToStrapi(strapi, imageUrl, title);
            if ((uploaded === null || uploaded === void 0 ? void 0 : uploaded.id) && !uploadedIds.includes(uploaded.id)) {
                uploadedIds.push(uploaded.id);
            }
        }
        catch (error) {
            strapi.log.warn(`Не удалось загрузить изображение галереи: ${imageUrl}`);
            strapi.log.warn(error);
        }
    }
    return uploadedIds;
}
async function fetchRemoteImageForGemini(strapi, imageUrl) {
    if (!imageUrl || imageUrl.startsWith('data:'))
        return null;
    try {
        const response = await fetch(imageUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 JKH-News-Parser/1.0',
                Accept: 'image/avif,image/webp,image/apng,image/jpeg,image/png,image/*,*/*;q=0.8',
            },
        });
        if (!response.ok) {
            strapi.log.warn(`Не удалось скачать изображение для Gemini: ${response.status}`);
            return null;
        }
        const contentType = response.headers.get('content-type') || 'image/jpeg';
        if (!contentType.startsWith('image/')) {
            strapi.log.warn(`URL для Gemini не является изображением: ${contentType}`);
            return null;
        }
        const buffer = Buffer.from(await response.arrayBuffer());
        if (!buffer.length)
            return null;
        const maxBytes = 8 * 1024 * 1024;
        if (buffer.length > maxBytes) {
            strapi.log.warn(`Изображение слишком большое для Gemini: ${buffer.length} bytes`);
            return null;
        }
        return {
            mimeType: contentType.split(';')[0],
            data: buffer.toString('base64'),
        };
    }
    catch (error) {
        strapi.log.warn('Ошибка подготовки изображения для Gemini');
        strapi.log.warn(error);
        return null;
    }
}
async function generateWithGemini(strapi, payload) {
    var _a, _b, _c, _d;
    const { sourceName = '', sourceUrl = '', originalTitle = '', originalUrl = '', originalText = '', processingPrompt = '', imageUrl = '', imageUrls = [], } = payload;
    if (!process.env.GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY не найден в .env');
    }
    const existingDraft = await findExistingDraftByOriginalUrl(strapi, originalUrl);
    if (existingDraft) {
        return {
            rejected: true,
            duplicate: true,
            reason: 'Черновик для этого материала уже существует',
            draft: existingDraft,
        };
    }
    const aiSetting = await getAiSetting(strapi);
    const defaultStylePrompt = (aiSetting === null || aiSetting === void 0 ? void 0 : aiSetting.defaultStylePrompt) ||
        'Пиши новости официально, кратко и понятно для жителей города.';
    const factCheckRule = (aiSetting === null || aiSetting === void 0 ? void 0 : aiSetting.factCheckRule) ||
        'Используй только информацию из исходного материала. Не добавляй неподтвержденные факты.';
    const translationRule = (aiSetting === null || aiSetting === void 0 ? void 0 : aiSetting.translationRule) ||
        'Подготавливай русскую и казахскую версии с одинаковым смыслом.';
    const adminInstruction = processingPrompt ||
        'Сделай из исходного текста полноценный черновик новости для городского портала.';
    const finalPrompt = `
Ты AI-журналист городской новостной платформы ЖКХ News.

ЖКХ News пишет только о:
- ЖКХ;
- коммунальных службах;
- дорогах;
- водоснабжении;
- электроснабжении;
- отоплении;
- благоустройстве;
- городской инфраструктуре;
- аварийных ситуациях;
- государственных городских уведомлениях.

Если исходный материал НЕ относится к этим темам, верни:
{
  "isRelevant": false,
  "rejectionReason": "Материал не относится к тематике ЖКХ News"
}

Если материал подходит, подготовь черновик новости.

Ты НЕ публикуешь материал. Ты только создаёшь черновик, который администратор проверит и отредактирует.

РЕДАКЦИОННЫЙ СТИЛЬ ИЗ АДМИН-ПАНЕЛИ:
${defaultStylePrompt}

ПРАВИЛА ПРОВЕРКИ ФАКТОВ ИЗ АДМИН-ПАНЕЛИ:
${factCheckRule}

ПРАВИЛА ПЕРЕВОДА ИЗ АДМИН-ПАНЕЛИ:
${translationRule}

КОНКРЕТНАЯ ИНСТРУКЦИЯ АДМИНА:
${adminInstruction}

ИСТОЧНИК:
${sourceName || 'Не указан'}

ССЫЛКА НА ИСТОЧНИК:
${sourceUrl || originalUrl || 'Не указана'}

ЗАГОЛОВОК ИСХОДНИКА:
${originalTitle || 'Не указан'}

ИСХОДНЫЙ ТЕКСТ:
${originalText}

МЕДИА:
${imageUrl ? 'К материалу может быть прикреплено изображение. Используй изображение только как дополнительный источник проверки. Не используй заглушки, которые отправляют пользователя смотреть картинку вместо текста. Не выдумывай адреса, даты, организации и последствия, которых нет в исходнике.' : 'Изображение не прикреплено.'}

Не сокращай важные факты. Сохраняй даты, адреса, маршруты, ограничения, причины, рекомендации, номера служб и другие детали, которые важны для жителей. Картинка используется только как тематическая иллюстрация и не должна заменять текст новости.

Верни строго JSON без markdown, без пояснений и без текста вокруг.

Формат для подходящего материала:
{
  "isRelevant": true,
  "rejectionReason": "",
  "generatedTitleRu": "заголовок на русском",
  "generatedTitleKz": "заголовок на казахском",
  "generatedSummaryRu": "краткое описание на русском",
  "generatedSummaryKz": "краткое описание на казахском",
  "generatedContentRu": "полный текст новости на русском",
  "generatedContentKz": "полный текст новости на казахском",
  "suggestedCategoryName": "ЖКХ | Дороги | Водоснабжение | Электроснабжение | Госуведомления",
  "suggestedUrgency": "low | medium | high"
}
`;
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const imageForGemini = imageUrl
        ? await fetchRemoteImageForGemini(strapi, imageUrl)
        : null;
    const geminiParts = [
        {
            text: finalPrompt,
        },
    ];
    if (imageForGemini) {
        geminiParts.push({
            inlineData: {
                mimeType: imageForGemini.mimeType,
                data: imageForGemini.data,
            },
        });
    }
    const geminiRequestBody = {
        contents: [
            {
                parts: geminiParts,
            },
        ],
        generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
        },
    };
    let geminiResponse = null;
    let lastGeminiErrorText = '';
    const retryableStatuses = [429, 500, 502, 503, 504];
    for (let attempt = 1; attempt <= 3; attempt += 1) {
        geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(geminiRequestBody),
        });
        if (geminiResponse.ok) {
            break;
        }
        lastGeminiErrorText = await geminiResponse.text();
        strapi.log.warn(`Gemini attempt ${attempt} failed: ${lastGeminiErrorText}`);
        if (!retryableStatuses.includes(geminiResponse.status)) {
            break;
        }
        await sleep(attempt * 2500);
    }
    if (!(geminiResponse === null || geminiResponse === void 0 ? void 0 : geminiResponse.ok)) {
        strapi.log.error(lastGeminiErrorText);
        throw new Error('Gemini API временно недоступен или вернул ошибку');
    }
    const geminiData = (await geminiResponse.json());
    const rawText = ((_d = (_c = (_b = (_a = geminiData === null || geminiData === void 0 ? void 0 : geminiData.candidates) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.content) === null || _c === void 0 ? void 0 : _c.parts) === null || _d === void 0 ? void 0 : _d.map((part) => part.text).join('')) || '';
    let generated;
    try {
        generated = JSON.parse(cleanJsonText(rawText));
    }
    catch (error) {
        strapi.log.error('Gemini вернул невалидный JSON:');
        strapi.log.error(rawText);
        throw new Error('Gemini вернул невалидный JSON');
    }
    if (generated.isRelevant === false) {
        return {
            rejected: true,
            reason: generated.rejectionReason || 'Материал не относится к тематике ЖКХ News',
        };
    }
    const allImageUrls = Array.isArray(imageUrls) && imageUrls.length
        ? imageUrls.filter(Boolean)
        : imageUrl
            ? [imageUrl]
            : [];
    const uploadedImage = allImageUrls[0]
        ? await uploadRemoteImageToStrapi(strapi, allImageUrls[0], originalTitle)
        : null;
    const draft = await strapi.documents('api::ai-draft.ai-draft').create({
        data: {
            sourceName,
            sourceUrl: sourceUrl || originalUrl,
            originalTitle,
            originalUrl: originalUrl || sourceUrl,
            originalText,
            originalImageUrl: allImageUrls[0] || '',
            originalImageUrls: allImageUrls,
            coverImage: (uploadedImage === null || uploadedImage === void 0 ? void 0 : uploadedImage.id) || null,
            prompt: finalPrompt,
            processingPrompt,
            stylePrompt: defaultStylePrompt,
            generatedTitleRu: generated.generatedTitleRu || '',
            generatedTitleKz: generated.generatedTitleKz || '',
            generatedSummaryRu: generated.generatedSummaryRu || '',
            generatedSummaryKz: generated.generatedSummaryKz || '',
            generatedContentRu: generated.generatedContentRu || '',
            generatedContentKz: generated.generatedContentKz || '',
            suggestedCategoryName: generated.suggestedCategoryName || '',
            suggestedUrgency: normalizeUrgency(generated.suggestedUrgency),
            adminComment: '',
            draftStatus: 'new',
        },
        status: 'published',
    });
    return {
        rejected: false,
        draft,
    };
}
async function getSourceByRequest(strapi, sourceId = '', sourceDocumentId = '') {
    const sources = await strapi.documents('api::source.source').findMany({
        status: 'published',
        limit: 200,
    });
    return sources.find((item) => {
        return (String(item.id) === String(sourceId) ||
            String(item.documentId) === String(sourceDocumentId));
    });
}
async function processTelegramSource(strapi, source, limit = 5, processingPrompt = '') {
    if (source.parseMode !== 'telegram') {
        return {
            source: source.name,
            ok: false,
            message: 'parseMode источника должен быть telegram',
            parsedCount: 0,
            relevantCount: 0,
            createdCount: 0,
            duplicateCount: 0,
            rejectedCount: 0,
            data: [],
            rejected: [],
        };
    }
    const feedUrl = source.url || 'https://t.me/s/ikomek109';
    if (!isAllowedUrl(feedUrl, source)) {
        return {
            source: source.name,
            ok: false,
            message: 'URL ленты не относится к разрешённому домену источника',
            parsedCount: 0,
            relevantCount: 0,
            createdCount: 0,
            duplicateCount: 0,
            rejectedCount: 0,
            data: [],
            rejected: [],
        };
    }
    const response = await fetch(feedUrl, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; JKH-News-Parser/1.0; +https://eknot.local)',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'ru-RU,ru;q=0.9,kk;q=0.8,en;q=0.5',
        },
    });
    if (!response.ok) {
        return {
            source: source.name,
            ok: false,
            message: `Не удалось загрузить Telegram-ленту: ${response.status}`,
            parsedCount: 0,
            relevantCount: 0,
            createdCount: 0,
            duplicateCount: 0,
            rejectedCount: 0,
            data: [],
            rejected: [],
        };
    }
    const html = await response.text();
    const posts = extractTelegramPostsFromHtml(html, feedUrl);
    const relevantPosts = posts
        .filter((post) => isRelevantByKeywords(post.text) || Boolean(post.imageUrl))
        .slice(0, Number(limit) || 5);
    const createdDrafts = [];
    const rejectedItems = [];
    let duplicateCount = 0;
    for (const post of relevantPosts) {
        try {
            const result = await generateWithGemini(strapi, {
                sourceName: source.name,
                sourceUrl: source.url,
                originalTitle: post.title,
                originalUrl: post.url,
                originalText: post.text,
                imageUrl: post.imageUrl,
                imageUrls: post.imageUrls,
                processingPrompt: processingPrompt ||
                    'Не сокращай важные факты. Сохраняй даты, адреса, маршруты, ограничения, причины, рекомендации, номера служб и другие детали, которые важны для жителей. Картинка используется только как тематическая иллюстрация и не должна заменять текст новости. Не используй заглушки, которые отправляют пользователя смотреть картинку вместо текста.',
            });
            if (result.duplicate) {
                duplicateCount += 1;
                continue;
            }
            if (result.rejected) {
                rejectedItems.push({
                    title: post.title,
                    url: post.url,
                    reason: result.reason,
                });
            }
            else {
                const publishedArticle = await autoPublishDraftIfEnabled(strapi, result.draft);
                createdDrafts.push({
                    ...result.draft,
                    autoPublishedArticle: publishedArticle || null,
                });
            }
        }
        catch (error) {
            rejectedItems.push({
                title: post.title,
                url: post.url,
                reason: (error === null || error === void 0 ? void 0 : error.message) || 'Ошибка Gemini API',
            });
            strapi.log.warn(`Пост пропущен из-за ошибки Gemini: ${post.url}`);
            strapi.log.warn(error);
        }
    }
    return {
        source: source.name,
        ok: true,
        message: `Пакетный парсинг завершён. Создано черновиков: ${createdDrafts.length}`,
        parsedCount: posts.length,
        relevantCount: relevantPosts.length,
        createdCount: createdDrafts.length,
        duplicateCount,
        rejectedCount: rejectedItems.length,
        data: createdDrafts,
        rejected: rejectedItems,
    };
}
async function processRssSource(strapi, source, limit = 5, processingPrompt = '') {
    if (source.parseMode !== 'rss' && source.type !== 'rss') {
        return {
            source: source.name,
            ok: false,
            message: 'parseMode источника должен быть rss',
            parsedCount: 0,
            relevantCount: 0,
            createdCount: 0,
            duplicateCount: 0,
            rejectedCount: 0,
            data: [],
            rejected: [],
        };
    }
    const feedUrl = source.url;
    if (!feedUrl) {
        return {
            source: source.name,
            ok: false,
            message: 'URL RSS-ленты не указан',
            parsedCount: 0,
            relevantCount: 0,
            createdCount: 0,
            duplicateCount: 0,
            rejectedCount: 0,
            data: [],
            rejected: [],
        };
    }
    if (!isAllowedUrl(feedUrl, source)) {
        return {
            source: source.name,
            ok: false,
            message: 'URL RSS-ленты не относится к разрешённому домену источника',
            parsedCount: 0,
            relevantCount: 0,
            createdCount: 0,
            duplicateCount: 0,
            rejectedCount: 0,
            data: [],
            rejected: [],
        };
    }
    const response = await fetch(feedUrl, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; JKH-News-Parser/1.0; +https://eknot.local)',
            Accept: 'application/rss+xml, application/xml, text/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'ru-RU,ru;q=0.9,kk;q=0.8,en;q=0.5',
        },
    });
    if (!response.ok) {
        return {
            source: source.name,
            ok: false,
            message: `Не удалось загрузить RSS-ленту: ${response.status}`,
            parsedCount: 0,
            relevantCount: 0,
            createdCount: 0,
            duplicateCount: 0,
            rejectedCount: 0,
            data: [],
            rejected: [],
        };
    }
    const xml = await response.text();
    const $ = cheerio.load(xml, { xmlMode: true });
    const items = $('item')
        .toArray()
        .map((item) => {
        const el = $(item);
        const title = normalizeText(el.find('title').first().text());
        const link = normalizeText(el.find('link').first().text());
        const guid = normalizeText(el.find('guid').first().text());
        const pubDate = normalizeText(el.find('pubDate').first().text());
        const descriptionRaw = el.find('description').first().text() || '';
        const descriptionText = normalizeText(cheerio
            .load(descriptionRaw)
            .text());
        const enclosureUrl = normalizeImageUrl(el.find('enclosure').attr('url') || '');
        let imageUrl = '';
        if (enclosureUrl) {
            try {
                imageUrl = new URL(enclosureUrl, feedUrl).toString();
            }
            catch {
                imageUrl = enclosureUrl;
            }
        }
        const originalUrl = link || guid || feedUrl;
        const originalText = descriptionText || title;
        return {
            title: title || 'Новость Акимата города Астаны',
            text: originalText,
            url: originalUrl,
            imageUrl,
            imageUrls: imageUrl ? [imageUrl] : [],
            pubDate,
        };
    })
        .filter((item) => {
        return item.title && item.url && item.text && item.text.length >= 40;
    });
    const perSourceLimit = Number(source.limitPerRun || limit) || 5;
    const relevantItems = items
        .filter((item) => {
        const combined = `${item.title}\n${item.text}`;
        return isRelevantByKeywords(combined);
    })
        .slice(0, perSourceLimit);
    const createdDrafts = [];
    const rejectedItems = [];
    let duplicateCount = 0;
    for (const item of relevantItems) {
        try {
            const result = await generateWithGemini(strapi, {
                sourceName: source.name,
                sourceUrl: source.url,
                originalTitle: item.title,
                originalUrl: item.url,
                originalText: item.text,
                imageUrl: item.imageUrl,
                imageUrls: item.imageUrls,
                processingPrompt: processingPrompt ||
                    'Материал получен из официальной RSS-ленты Акимата города Астаны. Сделай городскую новость для ЖКХ News. Сохрани важные факты, даты, адреса, ограничения, рекомендации и официальные формулировки. Не выдумывай факты.',
            });
            if (result.duplicate) {
                duplicateCount += 1;
                continue;
            }
            if (result.rejected) {
                rejectedItems.push({
                    title: item.title,
                    url: item.url,
                    reason: result.reason,
                });
            }
            else {
                const publishedArticle = await autoPublishDraftIfEnabled(strapi, result.draft);
                createdDrafts.push({
                    ...result.draft,
                    autoPublishedArticle: publishedArticle || null,
                });
            }
        }
        catch (error) {
            rejectedItems.push({
                title: item.title,
                url: item.url,
                reason: (error === null || error === void 0 ? void 0 : error.message) || 'Ошибка Gemini API',
            });
            strapi.log.warn(`RSS-новость пропущена из-за ошибки Gemini: ${item.url}`);
            strapi.log.warn(error);
        }
    }
    return {
        source: source.name,
        ok: true,
        message: `RSS-парсинг завершён. Создано черновиков: ${createdDrafts.length}`,
        parsedCount: items.length,
        relevantCount: relevantItems.length,
        createdCount: createdDrafts.length,
        duplicateCount,
        rejectedCount: rejectedItems.length,
        data: createdDrafts,
        rejected: rejectedItems,
    };
}
function generateSlug(text) {
    const map = {
        а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e',
        ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
        н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u',
        ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch',
        ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
        ә: 'a', ғ: 'g', қ: 'q', ң: 'n', ө: 'o', ұ: 'u', ү: 'u', һ: 'h', і: 'i',
    };
    const base = String(text || 'news')
        .toLowerCase()
        .replace(/[а-яёәғқңөұүһі]/gi, (char) => map[char.toLowerCase()] || '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80);
    return `${base || 'news'}-${Date.now()}`;
}
function normalizeCategoryName(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/ё/g, 'е')
        .replace(/\s+/g, ' ')
        .trim();
}
function mapSuggestedCategoryToSlug(value) {
    const normalized = normalizeCategoryName(value);
    if (normalized.includes('вод'))
        return 'water';
    if (normalized.includes('дорог') || normalized.includes('жол'))
        return 'roads';
    if (normalized.includes('электр') || normalized.includes('свет') || normalized.includes('жарық'))
        return 'electricity';
    if (normalized.includes('гос') || normalized.includes('уведом') || normalized.includes('әкім') || normalized.includes('мем'))
        return 'government';
    if (normalized.includes('жкх') || normalized.includes('тұрғын') || normalized.includes('коммун'))
        return 'zkh';
    return normalized;
}
async function findCategoryForDraft(strapi, suggestedCategoryName) {
    const categories = await strapi.documents('api::category.category').findMany({
        status: 'published',
        populate: {
            defaultCoverImage: true,
        },
        limit: 100,
    });
    const normalized = normalizeCategoryName(suggestedCategoryName);
    const mappedSlug = mapSuggestedCategoryToSlug(suggestedCategoryName);
    return categories.find((category) => {
        return (normalizeCategoryName(category.nameRu) === normalized ||
            normalizeCategoryName(category.nameKz) === normalized ||
            normalizeCategoryName(category.slug) === normalized ||
            normalizeCategoryName(category.slug) === mappedSlug);
    }) || null;
}
async function publishDraftAsArticle(strapi, draft, options = {}) {
    if (!draft) {
        throw new Error('AI Draft не найден');
    }
    if (draft.draftStatus === 'approved') {
        return {
            alreadyPublished: true,
            article: null,
        };
    }
    if (!draft.generatedTitleRu || !draft.generatedContentRu) {
        throw new Error('AI Draft не готов к публикации: нет заголовка или текста');
    }
    const category = await findCategoryForDraft(strapi, draft.suggestedCategoryName || '');
    const coverImageId = await resolveCoverImageForArticle(strapi, draft, category);
    const originalImageUrls = Array.isArray(draft.originalImageUrls)
        ? draft.originalImageUrls.filter(Boolean)
        : draft.originalImageUrl
            ? [draft.originalImageUrl]
            : [];
    const galleryImageIds = await uploadRemoteImagesToStrapi(strapi, originalImageUrls, draft.generatedTitleRu || draft.originalTitle || 'news-gallery-image');
    const articleData = {
        titleRu: draft.generatedTitleRu,
        titleKz: draft.generatedTitleKz || draft.generatedTitleRu,
        summaryRu: draft.generatedSummaryRu || '',
        summaryKz: draft.generatedSummaryKz || draft.generatedSummaryRu || '',
        contentRu: draft.generatedContentRu,
        contentKz: draft.generatedContentKz || draft.generatedContentRu,
        slug: generateSlug(draft.generatedTitleRu),
        district: options.district || '',
        source: draft.sourceName || draft.originalUrl || draft.sourceUrl || '',
        sourceName: draft.sourceName || '',
        sourceUrl: draft.originalUrl || draft.sourceUrl || '',
        originalUrl: draft.originalUrl || '',
        originalImageUrl: draft.originalImageUrl || '',
        originalImageUrls: originalImageUrls,
        urgency: normalizeUrgency(draft.suggestedUrgency || 'medium'),
        isFeatured: Boolean(options.isFeatured),
        isImportant: Boolean(options.isImportant),
    };
    if (coverImageId) {
        articleData.coverImage = coverImageId;
    }
    else if (galleryImageIds[0]) {
        articleData.coverImage = galleryImageIds[0];
    }
    if (galleryImageIds.length) {
        articleData.galleryImages = galleryImageIds;
    }
    if (category === null || category === void 0 ? void 0 : category.id) {
        articleData.category = category.id;
    }
    const article = await strapi.documents('api::article.article').create({
        data: articleData,
        status: 'published',
    });
    await strapi.documents('api::ai-draft.ai-draft').update({
        documentId: draft.documentId,
        data: {
            draftStatus: 'approved',
            adminComment: `${draft.adminComment || ''}\nАвтоматически опубликовано как News: ${article.documentId || article.id}`.trim(),
        },
    });
    return {
        alreadyPublished: false,
        article,
    };
}
async function autoPublishDraftIfEnabled(strapi, draft) {
    const enabled = process.env.AUTO_PUBLISH_ENABLED !== 'false';
    if (!enabled || !draft) {
        return null;
    }
    try {
        const result = await publishDraftAsArticle(strapi, draft);
        if (result === null || result === void 0 ? void 0 : result.article) {
            strapi.log.info(`AI Draft автоматически опубликован: ${draft.originalTitle || draft.generatedTitleRu}`);
            return result.article;
        }
    }
    catch (error) {
        strapi.log.warn('Автопубликация AI Draft не выполнена');
        strapi.log.warn(error);
    }
    return null;
}
module.exports = factories.createCoreController('api::ai-draft.ai-draft', ({ strapi }) => ({
    async generateDraft(ctx) {
        try {
            const { sourceName = '', sourceUrl = '', originalTitle = '', originalUrl = '', originalText = '', processingPrompt = '', imageUrl = '', } = ctx.request.body || {};
            if (!originalText || !originalText.trim()) {
                return ctx.badRequest('Поле originalText обязательно');
            }
            if (!isRelevantByKeywords(originalText)) {
                return ctx.badRequest('Материал не относится к тематике ЖКХ News');
            }
            const result = await generateWithGemini(strapi, {
                sourceName,
                sourceUrl,
                originalTitle,
                originalUrl,
                originalText,
                processingPrompt,
                imageUrl,
            });
            if (result.duplicate) {
                ctx.body = {
                    ok: false,
                    duplicate: true,
                    message: result.reason,
                    data: result.draft,
                };
                return;
            }
            if (result.rejected) {
                ctx.body = {
                    ok: false,
                    rejected: true,
                    message: result.reason,
                };
                return;
            }
            ctx.body = {
                ok: true,
                message: 'AI Draft создан',
                data: result.draft,
            };
        }
        catch (error) {
            strapi.log.error(error);
            ctx.internalServerError(error.message || 'Ошибка генерации AI Draft');
        }
    },
    async parseSourceAndGenerateDraft(ctx) {
        try {
            const { sourceId = '', sourceDocumentId = '', articleUrl = '', processingPrompt = '', } = ctx.request.body || {};
            if (!articleUrl || !articleUrl.trim()) {
                return ctx.badRequest('Поле articleUrl обязательно');
            }
            const source = await getSourceByRequest(strapi, sourceId, sourceDocumentId);
            if (!source) {
                return ctx.badRequest('Источник не найден в Strapi');
            }
            if (source.isActive === false) {
                return ctx.badRequest('Источник выключен в Strapi');
            }
            if (!isAllowedUrl(articleUrl, source)) {
                return ctx.badRequest('Ссылка не относится к разрешённому домену источника');
            }
            if (source.parseMode && !['html', 'govkz'].includes(source.parseMode)) {
                return ctx.badRequest('Для этого источника parseMode должен быть html или govkz');
            }
            const response = await fetch(articleUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; JKH-News-Parser/1.0; +https://eknot.local)',
                    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'ru-RU,ru;q=0.9,kk;q=0.8,en;q=0.5',
                },
            });
            if (!response.ok) {
                return ctx.badRequest(`Не удалось загрузить страницу: ${response.status}`);
            }
            const html = await response.text();
            const { pageTitle, originalText, extractedLength, imageUrl } = extractArticleTextFromHtml(html);
            if (!originalText || originalText.length < 80) {
                return ctx.badRequest(`Не удалось извлечь достаточно текста со страницы. Извлечено символов: ${extractedLength || 0}`);
            }
            const combinedText = `${pageTitle}\n\n${originalText}`;
            if (!isRelevantByKeywords(combinedText)) {
                return ctx.badRequest('Материал не похож на новость по ЖКХ или городской инфраструктуре');
            }
            const result = await generateWithGemini(strapi, {
                sourceName: source.name,
                sourceUrl: source.url,
                originalTitle: pageTitle,
                originalUrl: articleUrl,
                originalText,
                imageUrl,
                processingPrompt: processingPrompt ||
                    `Материал получен из источника категории ${source.sourceCategory || 'government'}. Сделай городскую новость для ЖКХ News.`,
            });
            if (result.duplicate) {
                ctx.body = {
                    ok: false,
                    duplicate: true,
                    message: result.reason,
                    data: result.draft,
                };
                return;
            }
            if (result.rejected) {
                ctx.body = {
                    ok: false,
                    rejected: true,
                    message: result.reason,
                };
                return;
            }
            ctx.body = {
                ok: true,
                message: 'Страница распарсена, AI Draft создан',
                extractedLength,
                imageUrl,
                data: result.draft,
            };
        }
        catch (error) {
            strapi.log.error(error);
            ctx.internalServerError(error.message || 'Ошибка парсинга источника');
        }
    },
    async parseSourceFeedAndGenerateDrafts(ctx) {
        try {
            const { sourceId = '', sourceDocumentId = '', limit = 5, processingPrompt = '', } = ctx.request.body || {};
            const source = await getSourceByRequest(strapi, sourceId, sourceDocumentId);
            if (!source) {
                return ctx.badRequest('Источник не найден в Strapi');
            }
            if (source.isActive === false) {
                return ctx.badRequest('Источник выключен в Strapi');
            }
            let result;
            if (source.parseMode === 'telegram' || source.type === 'telegram') {
                result = await processTelegramSource(strapi, source, source.limitPerRun || limit, processingPrompt);
            }
            else if (source.parseMode === 'rss' || source.type === 'rss') {
                result = await processRssSource(strapi, source, source.limitPerRun || limit, processingPrompt);
            }
            else {
                return ctx.badRequest('Для этого источника parseMode должен быть telegram или rss');
            }
            if (!result.ok) {
                return ctx.badRequest(result.message);
            }
            ctx.body = {
                ok: true,
                ...result,
            };
        }
        catch (error) {
            strapi.log.error(error);
            ctx.internalServerError(error.message || 'Ошибка пакетного парсинга источника');
        }
    },
    async parseActiveSourcesAndGenerateDrafts(ctx) {
        try {
            const { limitPerSource = 5, processingPrompt = '', } = ctx.request.body || {};
            const sources = await strapi.documents('api::source.source').findMany({
                status: 'published',
                limit: 200,
            });
            const activeSources = sources.filter((source) => {
                return source.isActive !== false;
            });
            const parsableSources = activeSources.filter((source) => {
                return (source.parseMode === 'telegram' ||
                    source.parseMode === 'rss' ||
                    source.type === 'telegram' ||
                    source.type === 'rss');
            });
            const results = [];
            for (const source of parsableSources) {
                try {
                    let result;
                    if (source.parseMode === 'telegram' || source.type === 'telegram') {
                        result = await processTelegramSource(strapi, source, source.limitPerRun || limitPerSource, processingPrompt);
                    }
                    else if (source.parseMode === 'rss' || source.type === 'rss') {
                        result = await processRssSource(strapi, source, source.limitPerRun || limitPerSource, processingPrompt);
                    }
                    else {
                        result = {
                            source: source.name,
                            ok: false,
                            message: 'Неподдерживаемый parseMode источника',
                            parsedCount: 0,
                            relevantCount: 0,
                            createdCount: 0,
                            duplicateCount: 0,
                            rejectedCount: 1,
                            data: [],
                            rejected: [
                                {
                                    title: source.name,
                                    reason: 'Неподдерживаемый parseMode источника',
                                },
                            ],
                        };
                    }
                    results.push(result);
                }
                catch (error) {
                    strapi.log.warn(`Источник пропущен из-за ошибки: ${source.name}`);
                    strapi.log.warn(error);
                    results.push({
                        source: source.name,
                        ok: false,
                        message: (error === null || error === void 0 ? void 0 : error.message) || 'Ошибка обработки источника',
                        parsedCount: 0,
                        relevantCount: 0,
                        createdCount: 0,
                        duplicateCount: 0,
                        rejectedCount: 1,
                        data: [],
                        rejected: [
                            {
                                title: source.name,
                                reason: (error === null || error === void 0 ? void 0 : error.message) || 'Ошибка обработки источника',
                            },
                        ],
                    });
                }
            }
            ctx.body = {
                ok: true,
                message: 'Парсинг активных источников завершён',
                sourceCount: parsableSources.length,
                createdCount: results.reduce((sum, item) => sum + Number(item.createdCount || 0), 0),
                duplicateCount: results.reduce((sum, item) => sum + Number(item.duplicateCount || 0), 0),
                rejectedCount: results.reduce((sum, item) => sum + Number(item.rejectedCount || 0), 0),
                results,
            };
        }
        catch (error) {
            strapi.log.error(error);
            ctx.internalServerError(error.message || 'Ошибка парсинга активных источников');
        }
    },
    async publishAiDraft(ctx) {
        try {
            const { draftId = '', draftDocumentId = '', isFeatured = false, isImportant = false, district = '', } = ctx.request.body || {};
            if (!draftId && !draftDocumentId) {
                return ctx.badRequest('Нужно передать draftId или draftDocumentId');
            }
            let draft = null;
            if (draftDocumentId) {
                draft = await strapi.documents('api::ai-draft.ai-draft').findOne({
                    documentId: String(draftDocumentId),
                    populate: {
                        coverImage: true,
                    },
                });
            }
            if (!draft && draftId) {
                const drafts = await strapi.documents('api::ai-draft.ai-draft').findMany({
                    populate: {
                        coverImage: true,
                    },
                    limit: 500,
                });
                draft = drafts.find((item) => {
                    return String(item.id) === String(draftId);
                });
            }
            if (!draft) {
                return ctx.badRequest('AI Draft не найден');
            }
            if (draft.draftStatus === 'approved') {
                return ctx.badRequest('AI Draft уже был опубликован');
            }
            if (!draft.generatedTitleRu || !draft.generatedContentRu) {
                return ctx.badRequest('AI Draft не готов к публикации: нет заголовка или текста');
            }
            const publishResult = await publishDraftAsArticle(strapi, draft, {
                isFeatured,
                isImportant,
                district,
            });
            ctx.body = {
                ok: true,
                message: 'AI Draft опубликован как новость',
                data: publishResult.article,
            };
        }
        catch (error) {
            strapi.log.error(error);
            ctx.internalServerError(error.message || 'Ошибка публикации AI Draft');
        }
    },
}));
