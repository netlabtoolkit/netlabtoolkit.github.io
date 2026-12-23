// NTK site behaviour: header, menu, dropdowns, tabs, search. No dependencies.

// --- Header: solid once the page scrolls (homepage starts transparent) ---
const header = document.querySelector("[data-header]");
if (header) {
	const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
	onScroll();
	window.addEventListener("scroll", onScroll, { passive: true });
}

// --- Back to top: shows after one screen of scrolling ---
const toTop = document.querySelector("[data-to-top]");
if (toTop) {
	const onScroll = () => toTop.classList.toggle("is-visible", window.scrollY > window.innerHeight);
	onScroll();
	window.addEventListener("scroll", onScroll, { passive: true });
	toTop.addEventListener("click", () => {
		// Smooth unless the visitor prefers reduced motion (set in the CSS).
		window.scrollTo({ top: 0 });
		// Put keyboard focus back at the top of the page too.
		document.querySelector(".brand")?.focus({ preventScroll: true });
	});
}

// --- Mobile menu ---
const nav = document.querySelector("[data-nav]");
const navToggle = document.querySelector("[data-nav-toggle]");
function setMenu(open) {
	if (!nav || !navToggle) return;
	navToggle.setAttribute("aria-expanded", String(open));
	navToggle.setAttribute("aria-label", open ? "Close menu" : "Menu");
	nav.classList.toggle("is-open", open);
	header?.classList.toggle("is-open", open);
}
navToggle?.addEventListener("click", () => setMenu(navToggle.getAttribute("aria-expanded") !== "true"));

// --- Dropdowns (Docs, About) ---
const dropdownToggles = [...document.querySelectorAll("[data-dropdown-toggle]")];
function closeDropdowns(except) {
	dropdownToggles.forEach((t) => t !== except && t.setAttribute("aria-expanded", "false"));
}
dropdownToggles.forEach((toggle) => {
	toggle.addEventListener("click", (e) => {
		e.stopPropagation();
		const open = toggle.getAttribute("aria-expanded") === "true";
		closeDropdowns(toggle);
		toggle.setAttribute("aria-expanded", String(!open));
	});
	// Close when focus leaves the item (keyboard users tabbing past).
	toggle.parentElement.addEventListener("focusout", (e) => {
		if (!toggle.parentElement.contains(e.relatedTarget)) toggle.setAttribute("aria-expanded", "false");
	});
});
document.addEventListener("click", (e) => {
	if (!e.target.closest(".has-dropdown")) closeDropdowns();
});
document.addEventListener("keydown", (e) => {
	if (e.key !== "Escape") return;
	const openToggle = dropdownToggles.find((t) => t.getAttribute("aria-expanded") === "true");
	if (openToggle) {
		closeDropdowns();
		openToggle.focus();
	} else if (navToggle?.getAttribute("aria-expanded") === "true") {
		setMenu(false);
		navToggle.focus();
	}
});

// --- Tabs (homepage) ---
document.querySelectorAll("[data-tabs]").forEach((root) => {
	const tabs = [...root.querySelectorAll('[role="tab"]')];
	const select = (tab) => {
		tabs.forEach((t) => {
			const on = t === tab;
			t.setAttribute("aria-selected", String(on));
			t.tabIndex = on ? 0 : -1;
			document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
		});
	};
	tabs.forEach((tab, i) => {
		tab.addEventListener("click", () => select(tab));
		tab.addEventListener("keydown", (e) => {
			const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
			if (next === undefined) return;
			e.preventDefault();
			const target = tabs[(next + tabs.length) % tabs.length];
			select(target);
			target.focus();
		});
	});
});

// --- Widgets overview: highlight the category being scrolled through ---
const chipNav = document.querySelector("[data-chip-nav]");
if (chipNav) {
	const list = chipNav.querySelector("ul");
	const chips = [...list.querySelectorAll("a[href^='#']")];
	const sections = chips.map((c) => document.getElementById(c.hash.slice(1))).filter(Boolean);
	let current;
	const update = () => {
		const line = chipNav.getBoundingClientRect().bottom + 24;
		let active = sections[0];
		for (const section of sections) if (section.getBoundingClientRect().top <= line) active = section;
		// At the very bottom, the last category may never reach the line.
		if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) active = sections.at(-1);
		if (active === current) return;
		current = active;
		chips.forEach((chip) => {
			if (chip.hash !== `#${active.id}`) return chip.removeAttribute("aria-current");
			chip.setAttribute("aria-current", "true");
			// Keep the active chip visible when the menu scrolls sideways (phones).
			list.scrollTo({ left: chip.offsetLeft - list.offsetLeft - 16, behavior: "smooth" });
		});
	};
	let ticking = false;
	window.addEventListener("scroll", () => {
		if (ticking) return;
		ticking = true;
		requestAnimationFrame(() => { update(); ticking = false; });
	}, { passive: true });
	update();
}

// --- Search: full text, from the Pagefind index built into /pagefind/ ---
const dialog = document.querySelector("[data-search]");
if (dialog) {
	const input = dialog.querySelector("[data-search-input]");
	const results = dialog.querySelector("[data-search-results]");
	const status = dialog.querySelector("[data-search-status]");
	let pagefind; // undefined: not loaded yet; null: failed to load
	let latest = 0; // id of the newest query, so slower older ones are dropped

	const loadPagefind = async () => {
		if (pagefind !== undefined) return pagefind;
		try {
			pagefind = await import(`${dialog.dataset.pagefind}pagefind.js`);
			await pagefind.options({ baseUrl: dialog.dataset.base, excerptLength: 24 });
			pagefind.init();
		} catch (e) {
			console.warn("[search] Could not load the Pagefind index:", e);
			pagefind = null;
		}
		return pagefind;
	};

	const escape = (s = "") => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

	// Pagefind excerpts are escaped text with <mark> around the matches.
	const render = (page) => {
		const sections = (page.sub_results || [])
			.filter((sub) => sub.url.includes("#") && sub.title !== page.meta.title)
			.slice(0, 3)
			.map((sub) => `<li><a href="${escape(sub.url)}"><strong>${escape(sub.title)}</strong><span class="search__excerpt">${sub.excerpt}</span></a></li>`)
			.join("");
		return `<li>
			<a href="${escape(page.url)}"><em>${escape(page.meta.section || "Page")}</em><strong>${escape(page.meta.title || page.url)}</strong><span class="search__excerpt">${page.excerpt}</span></a>
			${sections ? `<ul class="search__sections">${sections}</ul>` : ""}
		</li>`;
	};

	const run = async () => {
		const id = ++latest;
		const q = input.value.trim();
		if (!q) {
			results.innerHTML = "";
			status.textContent = "Type to search widgets, docs and release notes.";
			return;
		}
		const pf = await loadPagefind();
		if (!pf) {
			status.textContent = "Search isn’t available right now.";
			return;
		}
		const search = await pf.debouncedSearch(q, {}, 150);
		if (search === null || id !== latest) return; // a newer query replaced this one
		const pages = await Promise.all(search.results.slice(0, 8).map((r) => r.data()));
		if (id !== latest) return;
		const n = search.results.length;
		status.textContent = n ? `${n} page${n === 1 ? "" : "s"} found` : `No results for “${q}”`;
		results.innerHTML = pages.map(render).join("");
	};

	const open = () => {
		setMenu(false);
		dialog.showModal();
		input.select();
		loadPagefind();
	};

	document.querySelectorAll("[data-search-open]").forEach((b) => b.addEventListener("click", open));
	dialog.querySelector("[data-search-close]").addEventListener("click", () => dialog.close());
	dialog.addEventListener("click", (e) => e.target === dialog && dialog.close()); // click on backdrop
	input.addEventListener("input", run);
	input.addEventListener("keydown", (e) => {
		if (e.key === "ArrowDown") {
			e.preventDefault();
			results.querySelector("a")?.focus();
		}
	});
	results.addEventListener("keydown", (e) => {
		if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
		e.preventDefault();
		const links = [...results.querySelectorAll("a")];
		const i = links.indexOf(document.activeElement);
		const next = e.key === "ArrowDown" ? links[i + 1] : links[i - 1];
		(next || (e.key === "ArrowUp" ? input : null))?.focus();
	});

	// "/" opens search, unless typing in a field.
	document.addEventListener("keydown", (e) => {
		if (e.key !== "/" || dialog.open || e.target.closest("input, textarea, select, [contenteditable]")) return;
		e.preventDefault();
		open();
	});
}
