import { existsSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { extname, join, posix, relative, sep } from "node:path";

import { definePlugin, type PluginDescriptor } from "emdash";

const PLUGIN_ID = "assets";
const PLUGIN_VERSION = "0.1.0";

const IMAGE_EXTENSIONS = new Set([
	".avif",
	".gif",
	".jpeg",
	".jpg",
	".png",
	".svg",
	".webp",
]);

export interface AssetsPluginOptions {
	/** Absolute path to the native runtime entrypoint. */
	entrypoint: string;
	/** Absolute path to the trusted React admin entrypoint. */
	adminEntry: string;
}

interface AssetFile {
	name: string;
	path: string;
	folder: string;
	url: string;
	size: number;
	kind: "image" | "file";
}

interface AssetsResponse {
	assets: AssetFile[];
}

/**
 * Return the first directory that exists. In development the source folder is
 * authoritative; a production deployment that ships only `dist` still works.
 */
function resolveAssetsRoot(): string {
	const candidates = [
		join(process.cwd(), "public", "assets"),
		join(process.cwd(), "dist", "client", "assets"),
	];
	return candidates.find((candidate) => existsSync(candidate)) ?? candidates[0]!;
}

function toUrlPath(path: string): string {
	return path
		.split("/")
		.map((segment) => encodeURIComponent(segment))
		.join("/");
}

async function listAssets(): Promise<AssetsResponse> {
	const root = resolveAssetsRoot();
	const assets: AssetFile[] = [];

	async function walk(directory: string): Promise<void> {
		let entries;
		try {
			entries = await readdir(directory, { withFileTypes: true });
		} catch {
			return;
		}

		for (const entry of entries) {
			// Public assets are expected to be plain files, not links that could
			// point outside the assets directory.
			if (entry.isSymbolicLink()) continue;

			const absolutePath = join(directory, entry.name);
			if (entry.isDirectory()) {
				await walk(absolutePath);
				continue;
			}
			if (!entry.isFile()) continue;

			const info = await stat(absolutePath);
			const path = relative(root, absolutePath).split(sep).join("/");
			const folder = posix.dirname(path);
			const extension = extname(entry.name).toLowerCase();

			assets.push({
				name: entry.name,
				path,
				folder: folder === "." ? "" : folder,
				url: `/assets/${toUrlPath(path)}`,
				size: info.size,
				kind: IMAGE_EXTENSIONS.has(extension) ? "image" : "file",
			});
		}
	}

	await walk(root);
	assets.sort(
		(left, right) =>
			left.folder.localeCompare(right.folder, undefined, { numeric: true }) ||
			left.name.localeCompare(right.name, undefined, { numeric: true }),
	);

	return { assets };
}

export function assetsPlugin(options: AssetsPluginOptions): PluginDescriptor<AssetsPluginOptions> {
	return {
		id: PLUGIN_ID,
		displayName: "Assets",
		description: "Browse the static files served from /assets.",
		version: PLUGIN_VERSION,
		format: "native",
		entrypoint: options.entrypoint,
		adminEntry: options.adminEntry,
		options,
	};
}

export function createPlugin(options: AssetsPluginOptions) {
	return definePlugin({
		id: PLUGIN_ID,
		displayName: "Assets",
		description: "Browse the static files served from /assets.",
		version: PLUGIN_VERSION,
		routes: {
			list: {
				permission: "plugins:read",
				handler: async () => listAssets(),
			},
		},
		admin: {
			entry: options.adminEntry,
			pages: [{ path: "/", label: "Assets", icon: "images" }],
		},
	});
}
