(() => {
const LETTERBOXD_URL = "https://letterboxd.vaeseth.workers.dev";
const PROFILE_URL = "https://letterboxd.com/vaeseth/";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function starsFill(rating) {
	return Math.max(0, Math.min(100, (rating / 5) * 100));
}

function formatDate(value) {
	const date = new Date(value);
	if (isNaN(date)) return value;

	return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function savedDate(entry) {
	return entry.watchedDate || entry.publishedAt || "";
}

function link(href, className) {
	const a = document.createElement("a");
	a.className = className;
	a.href = href || PROFILE_URL;
	a.target = "_blank";
	a.rel = "noopener noreferrer";
	return a;
}

async function fetchEntries() {
	try {
		const res = await fetch(LETTERBOXD_URL, { cache: "no-store" });
		if (res.ok) {
			const data = await res.json();
			if (Array.isArray(data)) return data;
		}
	} catch (err) {
		console.error(err);
	}
	return null;
}

function renderEntries(entries) {
	const root = document.querySelector(".letterboxd");
	if (!root) return;

	if (!Array.isArray(entries) || entries.length === 0) {
		root.innerHTML =
			'<p class="letterboxd-loading">no films logged yet, check back later</p>';
		return;
	}

	root.innerHTML = "";

	const [latest, ...others] = entries;

	const inner = document.createElement("div");
	inner.className = "lb-inner";

	const feature = link(latest.link, "lb-feature");
	const featurePoster = document.createElement("span");
	featurePoster.className = "lb-poster";
	const featureImg = document.createElement("img");
	featureImg.alt = latest.title;
	featurePoster.appendChild(featureImg);
	feature.appendChild(featurePoster);

	const title = link(latest.link, "lb-title");

	const meta = document.createElement("span");
	meta.className = "lb-meta";

	const rating = document.createElement("span");
	rating.className = "lb-rating";
	const base = document.createElement("span");
	base.className = "lb-stars";
	base.textContent = "★★★★★";
	const filled = document.createElement("span");
	filled.className = "lb-stars lb-stars-on";
	filled.textContent = "★★★★★";
	rating.append(base, filled);

	const date = document.createElement("span");
	date.className = "lb-date";

	meta.append(rating, date);

	const thumbs = document.createElement("div");
	thumbs.className = "lb-thumbs";

	const show = (entry) => {
		feature.href = entry.link || PROFILE_URL;
		title.href = entry.link || PROFILE_URL;
		title.textContent = entry.year
			? `${entry.title} (${entry.year})`
			: entry.title;

		if (entry.poster) {
			featureImg.src = entry.poster;
		} else {
			featureImg.removeAttribute("src");
		}
		featureImg.alt = entry.title;

		if (entry.rating != null) {
			filled.style.setProperty("--fill", `${starsFill(entry.rating)}%`);
			rating.setAttribute("role", "img");
			rating.setAttribute("aria-label", `${entry.rating} out of 5 stars`);
		} else {
			filled.style.setProperty("--fill", "0%");
			rating.removeAttribute("role");
			rating.removeAttribute("aria-label");
		}

		const when = savedDate(entry);
		date.textContent = when ? formatDate(when) : "";
		date.hidden = !when;
	};

	show(latest);

	for (const entry of others.slice(0, 5)) {
		const thumb = link(entry.link, "lb-thumb");
		thumb.title = entry.title;

		const thumbPoster = document.createElement("span");
		thumbPoster.className = "lb-thumb-poster";
		if (entry.poster) {
			const img = document.createElement("img");
			img.src = entry.poster;
			img.alt = entry.title;
			thumbPoster.appendChild(img);
		}
		thumb.appendChild(thumbPoster);

		thumb.addEventListener("mouseenter", () => show(entry));
		thumb.addEventListener("focus", () => show(entry));
		thumbs.appendChild(thumb);
	}

	thumbs.addEventListener("mouseleave", () => show(latest));

	inner.append(feature, title, meta, thumbs);
	root.appendChild(inner);
}

function refreshEntries() {
	fetchEntries().then((entries) => {
		if (entries) renderEntries(entries);
	});
}

// kick off immediately (no DOM wait) so data arrives ~with first paint
const firstLoad = fetchEntries();

document.addEventListener("DOMContentLoaded", () => {
	firstLoad.then(renderEntries);
});

setInterval(refreshEntries, 300000);
})();
