import type { APIRoute } from "astro";

export const prerender = false;

const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, number[]>();

function json(payload: Record<string, unknown>, status = 200): Response {
	return new Response(JSON.stringify(payload), {
		status,
		headers: { "content-type": "application/json; charset=utf-8" },
	});
}

function isEmail(value: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function rateLimited(key: string): boolean {
	const now = Date.now();
	const recent = (attempts.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
	recent.push(now);
	attempts.set(key, recent);
	if (attempts.size > 5_000) {
		for (const [entryKey, times] of attempts) {
			if (times.every((time) => now - time >= WINDOW_MS)) attempts.delete(entryKey);
		}
	}
	return recent.length > MAX_ATTEMPTS;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
	const ip =
		request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
		request.headers.get("x-real-ip") ||
		clientAddress ||
		"unknown";

	if (rateLimited(ip)) {
		return json({ ok: false, error: "rate_limited" }, 429);
	}

	let payload: { email?: unknown; company?: unknown } = {};
	try {
		payload = await request.json();
	} catch {
		return json({ ok: false, error: "invalid_body" }, 400);
	}

	// Honeypot: real readers never fill this field.
	if (typeof payload.company === "string" && payload.company.trim() !== "") {
		return json({ ok: true });
	}

	const email = typeof payload.email === "string" ? payload.email.trim() : "";
	if (!email || email.length > 254 || !isEmail(email)) {
		return json({ ok: false, error: "invalid_email" }, 400);
	}

	const apiKey = (
		(import.meta.env as Record<string, string | undefined>).BREVO_API_KEY ||
		process.env.BREVO_API_KEY ||
		""
	).trim();
	const listIdRaw =
		(import.meta.env as Record<string, string | undefined>).BREVO_LIST_ID ||
		process.env.BREVO_LIST_ID ||
		"";
	const listId = Number.parseInt(listIdRaw, 10);

	if (!apiKey || !Number.isFinite(listId) || listId <= 0) {
		return json({ ok: false, error: "newsletter_not_configured" }, 503);
	}

	try {
		const response = await fetch("https://api.brevo.com/v3/contacts", {
			method: "POST",
			headers: {
				accept: "application/json",
				"content-type": "application/json",
				"api-key": apiKey,
			},
			body: JSON.stringify({
				email,
				listIds: [listId],
				updateEnabled: true,
			}),
		});

		if (response.ok) {
			return json({ ok: true });
		}

		const detail = await response.text().catch(() => "");
		console.error("[newsletter] Brevo error", response.status, detail.slice(0, 500));

		if (response.status === 400 && detail.toLowerCase().includes("duplicate")) {
			return json({ ok: true });
		}

		return json({ ok: false, error: "provider_error" }, 502);
	} catch (error) {
		console.error("[newsletter] request failed", error);
		return json({ ok: false, error: "provider_unreachable" }, 502);
	}
};

export const ALL: APIRoute = () =>
	json({ ok: false, error: "method_not_allowed" }, 405);
