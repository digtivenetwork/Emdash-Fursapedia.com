import type { TaxonomyTerm } from "emdash";
import { getTaxonomyTermsWithCacheHint } from "emdash";

import {
	POSTS_PER_PAGE,
	queryPosts,
	SITE_ORIGIN,
	type NewsEntry,
} from "./news";

export interface CategoryPageData {
	category: TaxonomyTerm;
	posts: NewsEntry[];
	cursor?: string;
	nextCursor?: string;
	canonical: string;
	breadcrumbs: { name: string; url: string }[];
	cacheHints: unknown[];
}

export async function loadCategoryPage(
	slug: string,
	cursor?: string,
): Promise<CategoryPageData | null> {
	const categoriesResult = await getTaxonomyTermsWithCacheHint("category", {
		includeCounts: true,
	});
	const category = categoriesResult.data.find((term) => term.slug === slug);
	if (!category) return null;

	const postsResult = await queryPosts({
		where: { category: category.slug },
		limit: POSTS_PER_PAGE,
		cursor,
	});

	return {
		category,
		posts: postsResult.posts,
		cursor: postsResult.usedCursor,
		nextCursor: postsResult.nextCursor,
		canonical: new URL(`/${category.slug}`, `${SITE_ORIGIN}/`).href,
		breadcrumbs: [
			{ name: "Beranda", url: "/" },
			{ name: "Edukasi", url: "/edukasi" },
			{ name: category.label, url: `/${category.slug}` },
		],
		cacheHints: [categoriesResult.cacheHint, postsResult.cacheHint].filter(
			Boolean,
		),
	};
}
