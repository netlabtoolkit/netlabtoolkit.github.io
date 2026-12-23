import { HtmlBasePlugin } from "@11ty/eleventy";
import markdownIt from "markdown-it";
import path from "node:path";
import * as pagefind from "pagefind";

// Heading ids in the style the widget docs link to: "How it works" -> "How-it-works".
function headingIds(md) {
	md.core.ruler.push("heading_ids", (state) => {
		const tokens = state.tokens;
		for (let i = 0; i < tokens.length; i++) {
			if (tokens[i].type !== "heading_open" || tokens[i].attrGet("id")) continue;
			const text = tokens[i + 1].children
				.filter((t) => t.type === "text" || t.type === "code_inline")
				.map((t) => t.content)
				.join("");
			const id = text
				.trim()
				.replace(/[^\p{L}\p{N}\s-]/gu, "")
				.replace(/\s+/g, "-");
			if (id) tokens[i].attrSet("id", id);
		}
	});
}

const md = markdownIt({ html: true, linkify: false }).use(headingIds);

export default function (eleventyConfig) {
	// Prefixes root-relative URLs (/download/ etc.) with pathPrefix when one is set,
	// so the site works at netlabtoolkit.github.io/github.io/ before the custom domain is live.
	eleventyConfig.addPlugin(HtmlBasePlugin);

	// Static files copied through as-is.
	eleventyConfig.addPassthroughCopy("src/assets");
	eleventyConfig.addPassthroughCopy("src/documentation/widgets/images");
	eleventyConfig.addPassthroughCopy("src/.nojekyll");

	eleventyConfig.setLibrary("md", md);

	// Widget doc pages: every Markdown file in the widgets folder.
	eleventyConfig.addCollection("widgets", (api) =>
		api.getFilteredByGlob("src/documentation/widgets/*.md"),
	);

	// fileSlugs of a collection, e.g. to check which widgets have a page yet.
	eleventyConfig.addFilter("fileSlugs", (pages) => pages.map((p) => p.page.fileSlug));

	// Render a Markdown string (used for GitHub release notes).
	eleventyConfig.addFilter("markdown", (str) => md.render(str ?? ""));

	eleventyConfig.addFilter("year", () => new Date().getFullYear());

	// Image placeholder for the redesign: {% placeholder "What goes here", "16 / 9" %}
	eleventyConfig.addShortcode("placeholder", (label, ratio = "16 / 9", extraClass = "") => {
		const esc = String(label).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
		return `<div class="placeholder ${extraClass}" data-pagefind-ignore style="aspect-ratio: ${ratio}" role="img" aria-label="Image placeholder: ${esc}"><span>${esc}</span></div>`;
	});

	// Full-text search: after every build (including `npm start`), Pagefind indexes the
	// finished HTML in _site/ and writes its search files to _site/pagefind/.
	// Only content inside data-pagefind-body (the <main> element) is indexed.
	eleventyConfig.on("eleventy.after", async ({ dir }) => {
		const { index, errors } = await pagefind.createIndex({ forceLanguage: "en" });
		if (!index) throw new Error(`Pagefind could not start: ${errors.join(", ")}`);
		const { page_count } = await index.addDirectory({ path: dir.output });
		await index.writeFiles({ outputPath: path.join(dir.output, "pagefind") });
		await pagefind.close();
		console.log(`[pagefind] Indexed ${page_count} pages`);
	});

	eleventyConfig.addFilter("readableDate", (iso) =>
		new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
	);
}

export const config = {
	dir: {
		input: "src",
		includes: "_includes",
		data: "_data",
		output: "_site",
	},
	markdownTemplateEngine: "njk",
	htmlTemplateEngine: "njk",
	pathPrefix: process.env.PATH_PREFIX || "/",
};
