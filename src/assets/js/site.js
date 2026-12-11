// NTK site behaviour: header, menu, dropdowns, tabs, search. No dependencies.

// --- Header: solid once the page scrolls (homepage starts transparent) ---
const header = document.querySelector("[data-header]");
if (header) {
	const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
	onScroll();
	window.addEventListener("scroll", onScroll, { passive: true });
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

// --- Search: titles and descriptions from /search-index.json ---
const dialog = document.querySelector("[data-search]");
if (dialog) {
	const input = dialog.querySelector("[data-search-input]");
	const results = dialog.querySelector("[data-search-results]");
	const status = dialog.querySelector("[data-search-status]");
	let index;

	const loadIndex = async () => {
		if (index) return index;
		try {
			index = await (await fetch(dialog.dataset.index)).json();
		} catch {
			index = [];
		}
		return index;
	};

	const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

	const run = async () => {
		const q = input.value.trim().toLowerCase();
		const items = await loadIndex();
		if (!q) {
			results.innerHTML = "";
			status.textContent = "Type to search widgets and pages.";
			return;
		}
		const words = q.split(/\s+/);
		const hits = items
			.map((item) => {
				const title = item.title.toLowerCase();
				const text = `${title} ${item.description.toLowerCase()}`;
				if (!words.every((w) => text.includes(w))) return null;
				return { item, score: (title.startsWith(q) ? 3 : 0) + (title.includes(q) ? 2 : 0) };
			})
			.filter(Boolean)
			.sort((a, b) => b.score - a.score)
			.slice(0, 12);
		status.textContent = hits.length ? `${hits.length} result${hits.length === 1 ? "" : "s"}` : `No results for “${input.value.trim()}”`;
		results.innerHTML = hits
			.map(({ item }) => `<li><a href="${escape(item.url)}"><em>${escape(item.section)}</em><strong>${escape(item.title)}</strong>${item.description ? `<span>${escape(item.description)}</span>` : ""}</a></li>`)
			.join("");
	};

	const open = () => {
		setMenu(false);
		dialog.showModal();
		input.select();
		loadIndex();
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
