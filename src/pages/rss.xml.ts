import type { APIRoute } from "astro";
import { getEmDashCollection } from "emdash";
import {
	absoluteUrl,
	excerptFor,
	postPath,
	SITE_NAME,
	SITE_ORIGIN,
	type NewsEntry,
} from "../lib/news";

export const prerender = false;

function escapeXml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&apos;");
}

export const GET: APIRoute = async () => {
	const { entries } = await getEmDashCollection("posts", {
		status: "published",
		orderBy: { published_at: "desc" },
		limit: 50,
	});

	const posts = entries as unknown as NewsEntry[];
	const items = posts
		.map((post) => {
			const url = absoluteUrl(postPath(post.id));
			const description = excerptFor(post);
			const published = post.data.publishedAt
				? new Date(post.data.publishedAt).toUTCString()
				: "";
			return [
				"<item>",
				`<title>${escapeXml(post.data.title)}</title>`,
				`<link>${escapeXml(url)}</link>`,
				`<guid isPermaLink="true">${escapeXml(url)}</guid>`,
				published ? `<pubDate>${published}</pubDate>` : "",
				description
					? `<description>${escapeXml(description)}</description>`
					: "",
				"</item>",
			]
				.filter(Boolean)
				.join("");
		})
		.join("");

	const latestDate = posts[0]?.data.publishedAt
		? new Date(posts[0].data.publishedAt).toUTCString()
		: new Date().toUTCString();

	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
	<channel>
		<title>${escapeXml(SITE_NAME)} — Berita</title>
		<link>${escapeXml(`${SITE_ORIGIN}/berita`)}</link>
		<description>Berita, analisis, edukasi, dan regulasi keuangan dari ${escapeXml(SITE_NAME)}.</description>
		<language>id-ID</language>
		<lastBuildDate>${latestDate}</lastBuildDate>
		<atom:link href="${escapeXml(absoluteUrl("/rss.xml"))}" rel="self" type="application/rss+xml" />
		${items}
	</channel>
</rss>`;

	return new Response(xml, {
		headers: {
			"content-type": "application/rss+xml; charset=utf-8",
			"cache-control": "public, max-age=600",
		},
	});
};
