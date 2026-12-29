import {
  BasicRateLimiter,
  ContentRating,
  CookieStorageInterceptor,
  DiscoverSectionType,
  type Chapter,
  type ChapterDetails,
  type Cookie,
  type DiscoverSection,
  type DiscoverSectionItem,
  type ExtensionImpl,
  type PagedResults,
  type Request,
  type SearchQuery,
  type SearchResultItem,
  type SortingOption,
  type SourceManga,
} from "@paperback/types";
import * as cheerio from "cheerio";

import { FilterForm, type Filters } from "./forms";
import { MadaraDexInterceptor } from "./network";
import {
  DOMAIN,
  hasNextChapterPage,
  hasNextPage,
  parseCards,
  parseChapters,
  parseGenres,
  parseSeries,
  type Card,
  type ChapterRow,
} from "./parsers";
import type MadaraDexConfig from "./pbconfig";

type PageCursor = { page: number } | undefined;

const SORTS: SortingOption[] = [
  { id: "latest", label: "Latest update" },
  { id: "popular", label: "Popular" },
  { id: "new", label: "New series" },
];

function indexUrl(
  page: number,
  options: { title?: string; order?: string; filters?: Filters } = {},
): string {
  const { title, order, filters } = options;
  const params: [string, string][] = [["mdxr_index", "1"]];
  if (title?.trim()) params.push(["q", title.trim().slice(0, 160)]);
  if (order) params.push(["order", order]);
  if (filters?.type) params.push(["type", filters.type]);
  if (filters?.status) params.push(["status", filters.status]);
  for (const [id, state] of Object.entries(filters?.genres ?? {})) {
    params.push([`genre_state[${id}]`, state === "included" ? "include" : "exclude"]);
  }
  if (page > 1) params.push(["mdxr_page", String(page)]);
  const query = params.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  return `${DOMAIN}/all/?${query.join("&")}`;
}

const escapeXml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export class MadaraDexExtension implements ExtensionImpl<typeof MadaraDexConfig> {
  rateLimiter = new BasicRateLimiter("madaradex-limit", {
    numberOfRequests: 4,
    bufferInterval: 1,
    ignoreImages: true,
  });
  cookies = new CookieStorageInterceptor({ storage: "stateManager" });
  interceptor = new MadaraDexInterceptor("madaradex");

  async initialise(): Promise<void> {
    this.rateLimiter.registerInterceptor();
    this.cookies.registerInterceptor();
    this.interceptor.registerInterceptor();
  }

  async cloudflareBypassCompleted(_request: Request, cookies: Cookie[]): Promise<void> {
    for (const cookie of cookies) {
      if (/^_{0,2}cf/.test(cookie.name)) this.cookies.setCookie(cookie);
    }
  }

  private async load(url: string): Promise<cheerio.CheerioAPI> {
    const [response, buffer] = await Application.scheduleRequest({ url, method: "GET" });
    if (response.status !== 200) {
      throw new Error(`MadaraDex answered with status ${response.status}: ${url}`);
    }
    return cheerio.load(Application.arrayBufferToUTF8String(buffer));
  }

  private async list(
    page: number,
    options: Parameters<typeof indexUrl>[1],
  ): Promise<{ cards: Card[]; next: PageCursor }> {
    const $ = await this.load(indexUrl(page, options));
    return { cards: parseCards($), next: hasNextPage($) ? { page: page + 1 } : undefined };
  }

  async getDiscoverSections(): Promise<DiscoverSection[]> {
    return [
      { id: "popular", title: "Popular", type: DiscoverSectionType.featured },
      { id: "latest", title: "Latest Updates", type: DiscoverSectionType.simpleCarousel },
      { id: "new", title: "New Series", type: DiscoverSectionType.simpleCarousel },
      { id: "genres", title: "Genres", type: DiscoverSectionType.genres },
    ];
  }

  async getDiscoverSectionItems(
    section: DiscoverSection,
    metadata: PageCursor,
  ): Promise<PagedResults<DiscoverSectionItem>> {
    if (section.id === "genres") {
      const genres = parseGenres(await this.load(indexUrl(1)));
      return {
        items: genres.map((genre) => ({
          type: "genresCarouselItem",
          name: genre.title,
          searchQuery: { title: "", metadata: { genres: { [genre.id]: "included" } } },
          metadata: undefined,
        })),
        metadata: undefined,
      };
    }

    const { cards, next } = await this.list(metadata?.page ?? 1, { order: section.id });
    const items = cards.map((card): DiscoverSectionItem => {
      const base = { mangaId: card.slug, title: card.title, imageUrl: card.imageUrl };
      return section.type === DiscoverSectionType.featured
        ? { ...base, type: "featuredCarouselItem", supertitle: card.latestChapter }
        : { ...base, type: "simpleCarouselItem", subtitle: card.latestChapter };
    });
    return { items, metadata: next };
  }

  async getSortingOptions(): Promise<SortingOption[]> {
    return SORTS;
  }

  async getAdvancedSearchForm(query: SearchQuery<Filters>): Promise<FilterForm> {
    return new FilterForm(query.metadata, this.load(indexUrl(1)).then(parseGenres));
  }

  async getSearchResults(
    query: SearchQuery<Filters>,
    metadata: PageCursor,
    sorting?: SortingOption,
  ): Promise<PagedResults<SearchResultItem>> {
    const { cards, next } = await this.list(metadata?.page ?? 1, {
      title: query.title,
      order: sorting?.id,
      filters: query.metadata,
    });
    return {
      items: cards.map((card) => ({
        mangaId: card.slug,
        title: card.title,
        imageUrl: card.imageUrl,
        subtitle: [card.latestChapter, card.rating && `⭐${card.rating}`].filter(Boolean).join(" | "),
        contentRating: ContentRating.ADULT,
      })),
      metadata: next,
    };
  }

  getMangaShareUrl(mangaId: string): string {
    return `${DOMAIN}/title/${mangaId}/`;
  }

  async getMangaDetails(mangaId: string): Promise<SourceManga> {
    const series = parseSeries(await this.load(this.getMangaShareUrl(mangaId)));
    return {
      mangaId,
      mangaInfo: {
        primaryTitle: series.title,
        secondaryTitles: series.altTitles,
        // Chapters are a small text page linking to the site, so they need the text reader.
        contentType: "novel",
        thumbnailUrl: series.imageUrl,
        synopsis: series.synopsis,
        author: series.author,
        artist: series.artist,
        status: series.status,
        rating: series.rating,
        contentRating: ContentRating.ADULT,
        additionalInfo: series.type ? { Type: series.type } : undefined,
        tagGroups: [
          { id: "genres", title: "Genres", tags: series.genres },
          { id: "tags", title: "Tags", tags: series.tags },
        ].filter((group) => group.tags.length > 0),
        shareUrl: this.getMangaShareUrl(mangaId),
      },
    };
  }

  async getChapters(sourceManga: SourceManga): Promise<Chapter[]> {
    const base = this.getMangaShareUrl(sourceManga.mangaId);
    const bySlug = new Map<string, ChapterRow>();
    for (let page = 1; page <= 100; page++) {
      const $ = await this.load(
        page === 1 ? base : `${base}?mdxr_chapter_page=${page}&mdxr_chapter_order=number-desc`,
      );
      const before = bySlug.size;
      for (const row of parseChapters($)) if (!bySlug.has(row.slug)) bySlug.set(row.slug, row);
      // Stop at the last page, or if a page repeats what we already have.
      if (!hasNextChapterPage($) || bySlug.size === before) break;
    }
    const rows = [...bySlug.values()];
    return rows.map((row, index) => ({
      chapterId: row.slug,
      sourceManga,
      langCode: "en",
      chapNum: row.number,
      volume: 0,
      title: row.name,
      publishDate: row.date,
      sortingIndex: rows.length - index,
    }));
  }

  // MadaraDex only releases page images to its own verified reader, so this links there instead.
  async getChapterDetails(chapter: Chapter): Promise<ChapterDetails> {
    const { mangaId, mangaInfo } = chapter.sourceManga;
    const url = escapeXml(`${this.getMangaShareUrl(mangaId)}${chapter.chapterId}/`);
    const title = escapeXml(mangaInfo.primaryTitle);
    const name = escapeXml(chapter.title || `Chapter ${chapter.chapNum}`);
    return {
      id: chapter.chapterId,
      mangaId,
      type: "html",
      html:
        `<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${name}</title></head><body>` +
        `<h2>${title}</h2><h3>${name}</h3>` +
        `<p>MadaraDex only shows chapter pages in its own reader.</p>` +
        `<p><a href="${url}">Open ${name} on MadaraDex</a></p>` +
        `<p>If the link does not open, copy this address into Safari:</p><p>${url}</p>` +
        `</body></html>`,
    };
  }
}

export const MadaraDexBrowse = new MadaraDexExtension();
