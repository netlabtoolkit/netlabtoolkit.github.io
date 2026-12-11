import Fetch from "@11ty/eleventy-fetch";
import site from "./site.json" with { type: "json" };

// NTK releases from GitHub, newest first. Cached in .cache/ for an hour so
// `npm start` doesn't hit GitHub's rate limit on every rebuild.
export default async function () {
	try {
		const releases = await Fetch(`https://api.github.com/repos/${site.githubRepo}/releases?per_page=30`, {
			duration: "1h",
			type: "json",
			fetchOptions: { headers: { Accept: "application/vnd.github+json" } },
		});
		return releases.filter((r) => !r.draft && !r.prerelease);
	} catch (e) {
		console.warn(`[releases] Could not fetch GitHub releases: ${e.message}`);
		return [];
	}
}
