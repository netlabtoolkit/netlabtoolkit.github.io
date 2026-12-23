// Picks the download file for each platform from a GitHub release.
// Kept outside src/_data/ because Eleventy treats every export of a data file
// as data; src/_data/downloads.js imports it.
//
// The download buttons link straight to the files in the latest NTK release.
// File names change between releases (NTK-darwin-arm64.zip became
// NTK-2026.21.0-mac-arm64.dmg, then NTK-2.0.0-alpha.4-mac-arm64.dmg), so each
// platform is matched by pattern, in order of preference. If nothing matches,
// the button links to the release page instead, so a rename can't break it.
export const PLATFORMS = {
	mac: [/mac-arm64\.dmg$/i, /(mac|darwin)-arm64\.zip$/i],
	windows: [/win(32)?-x64\.zip$/i],
};

export function findAsset(assets, patterns) {
	for (const pattern of patterns) {
		const asset = assets.find((a) => pattern.test(a.name));
		if (asset) {
			return {
				url: asset.browser_download_url,
				name: asset.name,
				type: asset.name.split(".").pop().toUpperCase(),
				size: `${Math.round(asset.size / 1e6)} MB`,
			};
		}
	}
	return null;
}
