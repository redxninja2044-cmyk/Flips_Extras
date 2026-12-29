// Parsers for MadaraDex's own "madaradex-reader" theme (mdxr-* classes).
import type { CheerioAPI } from "cheerio";

export const DOMAIN = "https://madaradex.org";

export type Card = {
  slug: string;
  title: string;
  imageUrl: string;
  latestChapter: string;
  rating: string;
};

export type Series = {
  title: string;
  altTitles: string[];
  imageUrl: string;
  synopsis: string;
  author: string;
  artist: string;
  status: string;
  type: string;
  rating: number;
  genres: Term[];
  tags: Term[];
};

export type Term = { id: string; title: string };

export type ChapterRow = { slug: string; name: string; number: number; date: Date | undefined };

/** Last path segment of a URL, ignoring query and hash. */
export function lastSegment(href: string | undefined): string {
  return (href ?? "").split(/[?#]/)[0]!.replace(/\/+$/, "").split("/").pop() ?? "";
}

function absolute(url: string | undefined): string {
  if (!url) return "";
  if (url.startsWith("//")) return `https:${url}`;
  return url.startsWith("/") ? DOMAIN + url : url;
}

const clean = (s: string): string => s.replace(/\s+/g, " ").trim();

export function parseCards($: CheerioAPI): Card[] {
  const cards: Card[] = [];
  const seen = new Set<string>();
  for (const el of $(".mdxr-index-grid article.mdxr-card").toArray()) {
    const link = $("h3 a", el).first();
    const slug = lastSegment(link.attr("href"));
    const title = clean(link.text());
    if (!slug || !title || seen.has(slug)) continue;
    seen.add(slug);
    cards.push({
      slug,
      title,
      imageUrl: absolute($("img.mdxr-cover", el).first().attr("src")),
      latestChapter: clean($(".mdxr-chapter-shortcut-name", el).first().text()),
      rating: clean($(".mdxr-card-rating", el).first().text()),
    });
  }
  return cards;
}

export function hasNextPage($: CheerioAPI): boolean {
  return $('.mdxr-index-pagination a[rel="next"]').length > 0;
}

export function parseGenres($: CheerioAPI): Term[] {
  return $("#mdxr-filters button.mdxr-genre-button")
    .toArray()
    .map((el) => ({
      id: $(el).attr("data-genre") ?? "",
      title: clean($("span:not(.mdxr-genre-symbol)", el).first().text()),
    }))
    .filter((g) => /^\d+$/.test(g.id) && g.title);
}

export function parseSeries($: CheerioAPI): Series {
  const title = clean($("#mdxr-series-title").first().text());
  if (!title) throw new Error("MadaraDex changed its series page, so details could not be read.");

  const field = (name: string): string =>
    $(`[data-detail-field="${name}"] a`)
      .toArray()
      .map((el) => clean($(el).text()))
      .filter(Boolean)
      .join(", ");
  const terms = (group: string): Term[] =>
    $(`[data-term-group="${group}"] a.mdxr-detail-term`)
      .toArray()
      .map((el) => ({ id: lastSegment($(el).attr("href")), title: clean($(el).text()) }))
      .filter((t) => t.id && t.title);

  const summary = $("#mdxr-summary-text").first();
  const paragraphs = $("p", summary)
    .toArray()
    .map((el) => clean($(el).text()))
    .filter(Boolean);
  const rating = Number($("[data-rating-average]").first().text().trim());

  return {
    title,
    altTitles: $(".mdxr-alternative-titles bdi")
      .toArray()
      .map((el) => clean($(el).text()))
      .filter(Boolean),
    imageUrl: absolute($(".mdxr-series-cover img").first().attr("src")),
    synopsis: paragraphs.length ? paragraphs.join("\n\n") : clean(summary.text()),
    author: field("author"),
    artist: field("artist"),
    status: field("status") || "Unknown",
    type: clean($(".mdxr-series-cover .mdxr-type-badge").first().text()),
    rating: Number.isFinite(rating) ? Math.min(Math.max(rating / 5, 0), 1) : 0,
    genres: terms("genres"),
    tags: terms("tags"),
  };
}

export function parseChapters($: CheerioAPI): ChapterRow[] {
  const rows: ChapterRow[] = [];
  for (const el of $("#mdxr-chapters li.wp-manga-chapter").toArray()) {
    const slug = lastSegment($("a[data-local-chapter]", el).first().attr("href"));
    if (!slug) continue;
    const label = $(".mdxr-chapter-name", el).first();
    const name = clean(label.text());
    const raw = label.attr("data-chapter-number") || name.match(/\d+(?:\.\d+)?/)?.[0] || "0";
    const number = Number.parseFloat(raw);
    const released = Number(label.attr("data-chapter-release"));
    rows.push({
      slug,
      name,
      number: Number.isFinite(number) ? number : 0,
      date: released > 0 ? new Date(released * 1000) : undefined,
    });
  }
  return rows;
}

/** Long series are split into pages of 80 chapters. */
export function hasNextChapterPage($: CheerioAPI): boolean {
  return $('#mdxr-chapters nav.mdxr-chapter-toolbar a[rel="next"]').length > 0;
}
