import { defineMiddleware } from "astro:middleware";

/**
 * EmDash validates passkey origins against `siteUrl` plus
 * `EMDASH_ALLOWED_ORIGINS`. The config's `allowedOrigins` is not serialized
 * into the runtime config in EmDash 1.7.0, so the www host needs to be added
 * through the environment variable. Keep this as a runtime fallback so passkey
 * sign-in works whether the site is opened on the apex or the www host.
 */
function ensureWwwAllowedOrigin(): void {
	const configured = process.env.EMDASH_SITE_URL ?? "https://fursapedia.com";

	try {
		const url = new URL(configured);
		const isIpv4 = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname);
		if (
			url.hostname.startsWith("www.") ||
			!url.hostname.includes(".") ||
			isIpv4
		) {
			return;
		}

		const port = url.port ? `:${url.port}` : "";
		const wwwOrigin = `${url.protocol}//www.${url.hostname}${port}`;
		const existing = (process.env.EMDASH_ALLOWED_ORIGINS ?? "")
			.split(",")
			.map((origin) => origin.trim())
			.filter(Boolean);

		if (!existing.includes(wwwOrigin)) {
			process.env.EMDASH_ALLOWED_ORIGINS = [
				...new Set([...existing, url.origin, wwwOrigin]),
			].join(",");
		}
	} catch {
		// Invalid EMDASH_SITE_URL is reported by EmDash itself.
	}
}

ensureWwwAllowedOrigin();

export const onRequest = defineMiddleware((_context, next) => next());
