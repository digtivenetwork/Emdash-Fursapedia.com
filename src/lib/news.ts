import type {
	BylineSummary,
	ContentBylineCredit,
	PortableTextBlock,
	TaxonomyTerm,
} from "emdash";
import { getEmDashCollection, getTermsForEntries } from "emdash";

/** Public origin. Behind Hostinger's proxy `Astro.url.origin` is the internal
 * localhost URL, so canonical URLs and feeds must use the configured site. */
export const SITE_ORIGIN = (
	process.env.EMDASH_SITE_URL ?? "https://fursapedia.com"
).replace(/\/+$/, "");

export const SITE_NAME = "Fursapedia";
export const POSTS_PER_PAGE = 12;

export interface NewsFaqItem {
	question: string;
	answer: string;
}

export interface NewsSource {
	label: string;
	url?: string;
}

export interface NewsPostData {
	id: string;
	title: string;
	deck?: string;
	excerpt?: string;
	content?: PortableTextBlock[];
	featured_image?: {
		id: string;
		src?: string;
		alt?: string;
		width?: number;
		height?: number;
		meta?: Record<string, unknown>;
		[key: string]: unknown;
	};
	image_credit?: string;
	news_type?: string;
	is_featured?: boolean;
	faq?: NewsFaqItem[];
	sources?: NewsSource[];
	publishedAt?: Date | null;
	updatedAt?: Date | null;
	byline?: BylineSummary | null;
	bylines?: ContentBylineCredit[];
	terms?: Record<string, TaxonomyTerm[]>;
	[key: string]: unknown;
}

export interface NewsEntry {
	/** Slug used in public URLs. */
	id: string;
	data: NewsPostData;
	edit?: Record<string, unknown>;
}

export const NEWS_TYPE_LABELS: Record<string, string> = {
	berita: "Berita",
	analisis: "Analisis",
	edukasi: "Edukasi",
	regulasi: "Regulasi",
	opini: "Opini",
	panduan: "Panduan",
};

export const CATEGORY_ORDER = ["forex", "saham", "crypto", "komoditas"];

/** When an article has several categories, show the most specific one first. */
const PRIMARY_CATEGORY_PRIORITY = ["forex", "saham", "crypto", "komoditas"];

export function absoluteUrl(path: string): string {
	return new URL(path.startsWith("/") ? path : `/${path}`, `${SITE_ORIGIN}/`)
		.href;
}

export function postPath(slug: string): string {
	return `/edukasi/${slug}`;
}

export function categoryPath(slug: string): string {
	// The main section is /edukasi; every other category lives at the root.
	return slug === "edukasi" ? "/edukasi" : `/${slug}`;
}

export function tagPath(slug: string): string {
	return `/tag/${slug}`;
}

export function authorPath(slug: string): string {
	return `/penulis/${slug}`;
}

export function newsTypeLabel(value?: string | null): string {
	if (!value) return "Edukasi";
	return NEWS_TYPE_LABELS[value] ?? value.charAt(0).toUpperCase() + value.slice(1);
}

export function primaryCategory(post: NewsEntry): TaxonomyTerm | null {
	// Hide legacy categories (General, Updates, Kripto, Saham) from the new
	// editorial taxonomy until the production content is migrated.
	const categories = post.data.terms?.category?.filter((term) =>
		CATEGORY_ORDER.includes(term.slug),
	);
	if (!categories?.length) return null;
	return [...categories].sort((a, b) => {
		const aIndex = PRIMARY_CATEGORY_PRIORITY.indexOf(a.slug);
		const bIndex = PRIMARY_CATEGORY_PRIORITY.indexOf(b.slug);
		return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
	})[0];
}

export function postBylines(post: NewsEntry): ContentBylineCredit[] {
	if (post.data.bylines?.length) return post.data.bylines;
	if (post.data.byline) {
		return [
			{
				byline: post.data.byline,
				sortOrder: 0,
				roleLabel: null,
				source: "inferred",
			},
		];
	}
	return [];
}

export function primaryByline(post: NewsEntry): BylineSummary | null {
	return postBylines(post)[0]?.byline ?? null;
}

export function authorLabel(post: NewsEntry): string {
	return primaryByline(post)?.displayName ?? "Redaksi Fursapedia";
}

export function formatDate(
	value: Date | string | null | undefined,
	style: "long" | "short" | "numeric" = "long",
): string {
	if (!value) return "";
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return "";
	const options: Intl.DateTimeFormatOptions =
		style === "short"
			? { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }
			: style === "numeric"
				? { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Jakarta" }
				: { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" };
	return new Intl.DateTimeFormat("id-ID", options).format(date);
}

export function formatDateTime(value: Date | string | null | undefined): string {
	if (!value) return "";
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return "";
	return new Intl.DateTimeFormat("id-ID", {
		day: "numeric",
		month: "long",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		timeZone: "Asia/Jakarta",
	}).format(date);
}

function nodeText(node: unknown): string {
	if (typeof node === "string") return node;
	if (!node || typeof node !== "object") return "";
	const { text, children } = node as { text?: unknown; children?: unknown };
	if (typeof text === "string") return text;
	if (Array.isArray(children)) return children.map(nodeText).join("");
	return "";
}

export function blockText(block: unknown): string {
	if (typeof block === "string") return block;
	if (!block || typeof block !== "object") return "";
	const children = (block as { children?: unknown }).children;
	if (!Array.isArray(children)) return "";
	return children.map(nodeText).join("");
}

export function readingTime(blocks: PortableTextBlock[] | null | undefined): number {
	const words = (blocks ?? [])
		.map((block) => blockText(block))
		.join(" ")
		.trim()
		.split(/\s+/)
		.filter(Boolean).length;
	return Math.max(1, Math.ceil(words / 200));
}

export interface TocHeading {
	id: string;
	text: string;
	level: 2 | 3;
}

export function slugifyHeading(text: string): string {
	return text
		.toLocaleLowerCase("id-ID")
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 90);
}

export function extractHeadings(
	blocks: PortableTextBlock[] | null | undefined,
): TocHeading[] {
	const used = new Map<string, number>();
	const headings: TocHeading[] = [];
	for (const block of blocks ?? []) {
		const style = (block as { style?: string }).style;
		if (style !== "h2" && style !== "h3") continue;
		const text = blockText(block).trim();
		if (!text) continue;
		const base = slugifyHeading(text) || "bagian";
		const seen = used.get(base) ?? 0;
		used.set(base, seen + 1);
		headings.push({
			id: seen === 0 ? base : `${base}-${seen + 1}`,
			text,
			level: style === "h2" ? 2 : 3,
		});
	}
	return headings;
}

export function excerptFor(post: NewsEntry): string {
	return post.data.deck?.trim() || post.data.excerpt?.trim() || "";
}

/** Absolute URL for a post's featured image, for OG/Twitter cards and JSON-LD. */
export function featuredImageUrl(
	post: NewsEntry,
	origin: string = SITE_ORIGIN,
): string | null {
	const image = post.data.featured_image;
	if (!image) return null;
	if (image.src) {
		return new URL(image.src, `${origin.replace(/\/+$/, "")}/`).href;
	}
	const storageKey =
		typeof image.meta?.storageKey === "string" ? image.meta.storageKey : image.id;
	if (!storageKey) return null;
	return `${origin.replace(/\/+$/, "")}/_emdash/api/media/file/${encodeURIComponent(storageKey)}`;
}

export interface PostQueryOptions {
	where?: Record<string, string | string[]>;
	limit?: number;
	cursor?: string;
	orderBy?: Record<string, "asc" | "desc">;
}

export interface PostQueryResult {
	posts: NewsEntry[];
	nextCursor?: string;
	cacheHint?: unknown;
	/** The cursor actually used, or undefined when an invalid cursor fell back to page one. */
	usedCursor?: string;
}

/** Query published posts and hydrate their category terms for cards. */
async function fetchPostPage(
	options: PostQueryOptions,
	cursor: string | undefined,
) {
	return getEmDashCollection("posts", {
		status: "published",
		orderBy: options.orderBy ?? { published_at: "desc" },
		limit: options.limit ?? POSTS_PER_PAGE,
		cursor,
		where: options.where,
	});
}

export async function queryPosts(
	options: PostQueryOptions = {},
): Promise<PostQueryResult> {
	let result: Awaited<ReturnType<typeof fetchPostPage>>;
	let usedCursor = options.cursor;
	try {
		result = await fetchPostPage(options, options.cursor);
	} catch (error) {
		// A stale or malformed pagination cursor should show the first page,
		// not take the whole archive down with a 500.
		if (!options.cursor) throw error;
		console.warn("[news] invalid pagination cursor, falling back to page one", error);
		result = await fetchPostPage(options, undefined);
		usedCursor = undefined;
	}

	if (result.error && options.cursor) {
		console.warn(
			"[news] pagination cursor query failed, falling back to page one",
			result.error,
		);
		result = await fetchPostPage(options, undefined);
		usedCursor = undefined;
	}

	const { entries, nextCursor, cacheHint, error } = result;
	if (error) throw error;

	const posts = entries as unknown as NewsEntry[];
	await hydrateTerms(posts);
	return { posts, nextCursor, cacheHint, usedCursor };
}

/** Attach category terms to entries fetched through getEmDashCollection. */
export async function hydrateTerms(
	posts: NewsEntry[],
	taxonomies: string[] = ["category"],
): Promise<void> {
	if (posts.length === 0) return;
	const ids = posts.map((post) => post.data.id);
	for (const taxonomy of taxonomies) {
		const map = await getTermsForEntries("posts", ids, taxonomy);
		for (const post of posts) {
			post.data.terms = post.data.terms ?? {};
			post.data.terms[taxonomy] = map.get(post.data.id) ?? [];
		}
	}
}

export async function getLatestPosts(
	limit = 3,
	category?: string,
): Promise<NewsEntry[]> {
	const { posts } = await queryPosts({
		limit,
		where: category ? { category } : undefined,
	});
	return posts;
}

/** Related posts: same primary category first, then latest to fill the gap. */
export async function getRelatedPosts(
	post: NewsEntry,
	limit = 3,
): Promise<NewsEntry[]> {
	const category = primaryCategory(post);
	const related: NewsEntry[] = [];
	const seen = new Set<string>([post.id]);

	if (category) {
		const { posts } = await queryPosts({
			where: { category: category.slug },
			limit: limit + 2,
		});
		for (const candidate of posts) {
			if (seen.has(candidate.id)) continue;
			seen.add(candidate.id);
			related.push(candidate);
			if (related.length >= limit) break;
		}
	}

	if (related.length < limit) {
		const { posts } = await queryPosts({ limit: limit + 4 });
		for (const candidate of posts) {
			if (seen.has(candidate.id)) continue;
			seen.add(candidate.id);
			related.push(candidate);
			if (related.length >= limit) break;
		}
	}

	return related;
}

export function shareLinks(url: string, title: string) {
	const encodedUrl = encodeURIComponent(url);
	const encodedTitle = encodeURIComponent(title);
	return {
		whatsapp: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
		x: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
		facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
		telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
		linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
	};
}

export function initials(name: string): string {
	return name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part.charAt(0).toUpperCase())
		.join("");
}
