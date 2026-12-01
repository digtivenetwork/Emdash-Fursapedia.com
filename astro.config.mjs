import node from "@astrojs/node";
import react from "@astrojs/react";
import { defineConfig } from "astro/config";
import emdash, { local } from "emdash/astro";
import { sqlite } from "emdash/db";

const SITE_ORIGIN = process.env.EMDASH_SITE_URL ?? "https://fursapedia.com";
const DATA_DIR = "/home/u624248332/domains/fursapedia.com";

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
			allowedOrigins: ["https://www.fursapedia.com"],
			database: sqlite({
				url: `file:${process.env.DATABASE_PATH ?? `${DATA_DIR}/emdash.db`}`,
			}),
			storage: local({
				directory: process.env.UPLOADS_PATH ?? `${DATA_DIR}/uploads`,
				baseUrl: "/_emdash/api/media/file",
			}),
		}),
	],
	devToolbar: { enabled: false },
});
