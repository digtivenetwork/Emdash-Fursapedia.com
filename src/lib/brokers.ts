import { getEmDashCollection, getEmDashEntry } from "emdash";

import { formatDate } from "./news";

export interface BrokerTerm {
	slug: string;
	label: string;
}

export interface BrokerData {
	name: string;
	tagline?: string;
	license_number?: string;
	license_status?: string;
	commission?: string;
	has_spa?: string;
	has_warning?: string;
	platforms?: string[];
	spa_number?: string;
	spab_number?: string;
	verified?: string;
	verified_at?: string;
	logo?: {
		id?: string;
		src?: string;
		alt?: string;
		[key: string]: unknown;
	} | null;
	domain?: string;
	regulator?: string;
	terms?: Record<string, BrokerTerm[]>;
	[key: string]: unknown;
}

export interface BrokerEntry {
	id: string;
	data: BrokerData;
	edit?: Record<string, unknown>;
}

export interface TopBrokerData {
	brokers: BrokerEntry[];
	total: number;
	updatedLabel: string;
	cacheHint?: unknown;
}

const STATUS_LABELS: Record<string, string> = {
	licensed: "Berizin",
	warning: "Peringatan",
	revoked: "Dicabut",
};

export function brokerStatusLabel(status?: string): string {
	return status ? (STATUS_LABELS[status] ?? status) : "Belum diverifikasi";
}

/** Make a clean public broker URL from the entry id (`broker-xtb...`). */
export function brokerPath(id: string): string {
	return `/broker/${id.replace(/^broker-/, "")}`;
}

function timeValue(value?: string): number {
	if (!value) return 0;
	const time = Date.parse(value);
	return Number.isNaN(time) ? 0 : time;
}

/**
 * Brokers for the article sidebar. Ranking is intentionally simple and
 * explainable: no warning, licensed, verified, then the most recently
 * verified profile.
 */
export async function getTopBrokers(limit = 5): Promise<TopBrokerData> {
	const { entries, cacheHint, error } = await getEmDashCollection("brokers", {
		status: "published",
		orderBy: { name: "asc" },
		limit: 100,
	});
	if (error) throw error;

	const brokers = entries as unknown as BrokerEntry[];
	const eligible = brokers.filter(
		(broker) => broker.data.has_warning !== "yes",
	);

	const ranked = [...eligible].sort((a, b) => {
		const licensed =
			Number(b.data.license_status === "licensed") -
			Number(a.data.license_status === "licensed");
		if (licensed !== 0) return licensed;

		const verified =
			Number(b.data.verified === "yes") - Number(a.data.verified === "yes");
		if (verified !== 0) return verified;

		const byDate = timeValue(b.data.verified_at) - timeValue(a.data.verified_at);
		if (byDate !== 0) return byDate;

		return a.data.name.localeCompare(b.data.name, "id");
	});

	const latestVerified = brokers.reduce((latest, broker) => {
		return Math.max(latest, timeValue(broker.data.verified_at));
	}, 0);

	return {
		brokers: ranked.slice(0, limit),
		total: brokers.length,
		updatedLabel: latestVerified
			? formatDate(new Date(latestVerified), "short")
			: "—",
		cacheHint,
	};
}

export async function getBrokerBySlug(
	slug: string,
): Promise<BrokerEntry | null> {
	const id = slug.startsWith("broker-") ? slug : `broker-${slug}`;
	const { entry } = await getEmDashEntry("brokers", id);
	if (entry) return entry as unknown as BrokerEntry;

	const { entries, error } = await getEmDashCollection("brokers", {
		status: "published",
		limit: 100,
	});
	if (error) throw error;

	const brokers = entries as unknown as BrokerEntry[];
	return brokers.find((broker) => broker.id === id || broker.id === slug) ?? null;
}
