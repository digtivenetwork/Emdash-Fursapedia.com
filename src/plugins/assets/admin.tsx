import { Button, Empty, Input, LinkButton, Loader } from "@cloudflare/kumo";
import { apiFetch, parseApiResponse } from "emdash/plugin-utils";
import * as React from "react";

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

function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;

	const units = ["KB", "MB", "GB"] as const;
	let value = bytes / 1024;
	let index = 0;
	while (value >= 1024 && index < units.length - 1) {
		value /= 1024;
		index += 1;
	}
	return `${value >= 10 ? value.toFixed(0) : value.toFixed(1)} ${units[index] ?? "KB"}`;
}

function formatFolder(folder: string): string {
	return folder === "" ? "Root" : folder;
}

function matchesQuery(asset: AssetFile, query: string): boolean {
	if (query === "") return true;
	const haystack = `${asset.folder}/${asset.name}`.toLowerCase();
	return query
		.toLowerCase()
		.split(/\s+/)
		.filter(Boolean)
		.every((term) => haystack.includes(term));
}

interface AssetCardProps {
	asset: AssetFile;
	copiedUrl: string | null;
	onCopy: (url: string) => void;
}

function AssetCard({ asset, copiedUrl, onCopy }: AssetCardProps) {
	const extension = asset.name.includes(".") ? asset.name.split(".").pop()?.toUpperCase() : undefined;

	return (
		<article className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-kumo-line bg-kumo-base">
			<div className="flex aspect-video items-center justify-center bg-kumo-tint/60 p-4">
				{asset.kind === "image" ? (
					<img
						src={asset.url}
						alt=""
						loading="lazy"
						decoding="async"
						className="max-h-full max-w-full object-contain"
					/>
				) : (
					<span className="rounded-md border border-kumo-line bg-kumo-base px-3 py-2 text-xs font-semibold tracking-wide text-kumo-subtle">
						{extension || "FILE"}
					</span>
				)}
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-3 p-3">
				<div className="min-w-0 space-y-1">
					<p className="truncate font-medium text-kumo-default" title={asset.name}>
						{asset.name}
					</p>
					<p className="truncate text-xs text-kumo-subtle" title={asset.url}>
						{asset.url}
					</p>
				</div>
				<div className="mt-auto flex flex-wrap items-center justify-between gap-2">
					<span className="text-xs text-kumo-subtle">{formatBytes(asset.size)}</span>
					<div className="flex items-center gap-1">
						<Button
							type="button"
							size="sm"
							variant="ghost"
							onClick={() => onCopy(asset.url)}
						>
							{copiedUrl === asset.url ? "Copied" : "Copy link"}
						</Button>
						<LinkButton
							href={asset.url}
							external
							size="sm"
							variant="secondary"
							aria-label={`Open ${asset.name} in a new tab`}
						>
							Open
						</LinkButton>
					</div>
				</div>
			</div>
		</article>
	);
}

export function AssetsPage() {
	const [data, setData] = React.useState<AssetsResponse | null>(null);
	const [loading, setLoading] = React.useState(true);
	const [error, setError] = React.useState<string | null>(null);
	const [query, setQuery] = React.useState("");
	const [copiedUrl, setCopiedUrl] = React.useState<string | null>(null);
	const copyTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

	const load = React.useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const response = await apiFetch("/_emdash/api/plugins/assets/list");
			setData(
				await parseApiResponse<AssetsResponse>(response, "Could not load static assets"),
			);
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : String(cause));
		} finally {
			setLoading(false);
		}
	}, []);

	React.useEffect(() => {
		void load();
	}, [load]);

	React.useEffect(() => {
		return () => {
			if (copyTimer.current) clearTimeout(copyTimer.current);
		};
	}, []);

	const handleCopy = React.useCallback((url: string) => {
		void (async () => {
			try {
				await navigator.clipboard.writeText(new URL(url, window.location.origin).toString());
				setCopiedUrl(url);
				if (copyTimer.current) clearTimeout(copyTimer.current);
				copyTimer.current = setTimeout(() => setCopiedUrl(null), 1500);
			} catch {
				setCopiedUrl(null);
			}
		})();
	}, []);

	const assets = data?.assets ?? [];
	const filteredAssets = React.useMemo(
		() => assets.filter((asset) => matchesQuery(asset, query.trim())),
		[assets, query],
	);
	const groups = React.useMemo(() => {
		const byFolder = new Map<string, AssetFile[]>();
		for (const asset of filteredAssets) {
			const entries = byFolder.get(asset.folder) ?? [];
			entries.push(asset);
			byFolder.set(asset.folder, entries);
		}
		return Array.from(byFolder, ([folder, entries]) => ({ folder, entries }));
	}, [filteredAssets]);
	const totalBytes = React.useMemo(
		() => assets.reduce((total, asset) => total + asset.size, 0),
		[assets],
	);

	return (
		<div className="space-y-6">
			<header className="flex flex-wrap items-start justify-between gap-4">
				<div className="min-w-0 space-y-1">
					<h1 className="text-2xl font-semibold text-kumo-default">Assets</h1>
					<p className="text-sm text-kumo-subtle">
						Static files served from{" "}
						<code className="rounded bg-kumo-tint px-1.5 py-0.5">/assets</code>. Edit
						files in{" "}
						<code className="rounded bg-kumo-tint px-1.5 py-0.5">public/assets</code>{" "}
						and refresh this page.
					</p>
				</div>
				<Button
					type="button"
					variant="secondary"
					loading={loading}
					onClick={() => void load()}
				>
					Refresh
				</Button>
			</header>

			{error ? (
				<div
					role="alert"
					className="rounded-lg border border-kumo-danger/40 bg-kumo-base px-4 py-3 text-sm text-kumo-danger"
				>
					{error}
				</div>
			) : null}

			{loading && !data ? (
				<div className="flex min-h-48 items-center justify-center">
					<Loader aria-label="Loading static assets" />
				</div>
			) : assets.length === 0 ? (
				<Empty
					title="No static assets found"
					description="Add files to public/assets, then refresh this page."
				/>
			) : (
				<>
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="w-full max-w-sm">
							<Input
								type="search"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
								placeholder="Filter by name or folder"
								aria-label="Filter assets by name or folder"
								className="w-full"
							/>
						</div>
						<p className="text-sm text-kumo-subtle">
							{filteredAssets.length === assets.length
								? `${assets.length} files`
								: `${filteredAssets.length} of ${assets.length} files`}{" "}
							· {formatBytes(totalBytes)}
						</p>
					</div>

					{groups.length === 0 ? (
						<Empty
							title="No matching assets"
							description="Try a different name or folder."
						/>
					) : (
						<div className="space-y-6">
							{groups.map(({ folder, entries }) => (
								<section key={folder || "root"} className="space-y-3">
									<div className="flex flex-wrap items-baseline gap-2">
										<h2 className="text-lg font-semibold text-kumo-default">
											{formatFolder(folder)}
										</h2>
										<span className="text-xs text-kumo-subtle">
											{entries.length} {entries.length === 1 ? "file" : "files"}
										</span>
										<code className="text-xs text-kumo-subtle">/assets/{folder}</code>
									</div>
									<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
										{entries.map((asset) => (
											<AssetCard
												key={asset.path}
												asset={asset}
												copiedUrl={copiedUrl}
												onCopy={handleCopy}
											/>
										))}
									</div>
								</section>
							))}
						</div>
					)}
				</>
			)}
		</div>
	);
}

export const pages = {
	"/": AssetsPage,
};
