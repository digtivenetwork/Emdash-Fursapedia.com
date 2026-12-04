import { fileURLToPath } from "node:url";

import node from "@astrojs/node";
import react from "@astrojs/react";
import seo from "@moorage/plugin-seo";
import { defineConfig } from "astro/config";
import emdash, { local } from "emdash/astro";
import { sqlite } from "emdash/db";

import { assetsPlugin } from "./src/plugins/assets/index.ts";

const SITE_ORIGIN = process.env.EMDASH_SITE_URL ?? "https://fursapedia.com";
const SITE_HOSTNAME = new URL(SITE_ORIGIN).hostname;
const ALLOWED_ORIGINS = ["https://www.fursapedia.com"].filter((origin) => {
	const hostname = new URL(origin).hostname;
	return hostname === SITE_HOSTNAME || hostname.endsWith(`.${SITE_HOSTNAME}`);
});
const DATA_DIR = "/home/u624248332/domains/fursapedia.com";
/** EmDash injects the plugin entrypoint into a virtual module, so it must use
 * forward slashes: a Windows path would otherwise lose its separators. */
const toModulePath = (url) => fileURLToPath(url).replaceAll("\\", "/");
const ASSETS_PLUGIN_ENTRY = toModulePath(
	new URL("./src/plugins/assets/index.ts", import.meta.url),
);
const ASSETS_ADMIN_ENTRY = toModulePath(
	new URL("./src/plugins/assets/admin.tsx", import.meta.url),
);

export default defineConfig({
	output: "server",
	adapter: node({
		mode: "standalone",
	}),
	image: {
		layout: "constrained",
		responsiveStyles: true,
	},
	integrations: [
		react(),
		emdash({
			siteUrl: SITE_ORIGIN,
			allowedOrigins: ALLOWED_ORIGINS,
			database: sqlite({
				url: `file:${process.env.DATABASE_PATH ?? `${DATA_DIR}/emdash.db`}`,
			}),
			storage: local({
				directory: process.env.UPLOADS_PATH ?? `${DATA_DIR}/uploads`,
				baseUrl: "/_emdash/api/media/file",
			}),
			// Enables the admin's Registry catalog: sandboxed plugins run in a
			// separate workerd child process (installed with workerd).
			sandboxRunner: "@emdash-cms/sandbox-workerd/sandbox",
			plugins: [
				assetsPlugin({
					entrypoint: ASSETS_PLUGIN_ENTRY,
					adminEntry: ASSETS_ADMIN_ENTRY,
				}),
				seo,
			],
		}),
	],
	devToolbar: { enabled: false },
});
