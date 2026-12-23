import getReleases from "./releases.js";
import { PLATFORMS, findAsset } from "../../lib/release-assets.js";

export default async function () {
	const [latest] = await getReleases();
	if (!latest) return null;

	const downloads = {
		version: latest.tag_name.replace(/^v/, ""),
		releaseUrl: latest.html_url,
	};
	for (const [platform, patterns] of Object.entries(PLATFORMS)) {
		downloads[platform] = findAsset(latest.assets || [], patterns);
		if (!downloads[platform]) {
			console.warn(`[downloads] No ${platform} file found in ${latest.tag_name}; linking to the release page instead.`);
		}
	}
	return downloads;
}
