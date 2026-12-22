import { describe, it, expect } from "vitest";
import { parseFeed } from "../src";

const feed = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:letterboxd="https://letterboxd.com">
  <channel>
    <title>vaeseth</title>
    <item>
      <title>Perfect Blue, 1997 - ★★★★½</title>
      <link>https://letterboxd.com/vaeseth/film/perfect-blue/</link>
      <pubDate>Mon, 15 Jan 2024 12:00:00 +0000</pubDate>
      <description><![CDATA[<p><img src="https://a.ltrbxd.com/resized/perfect-blue.jpg" /></p><p>so good</p>]]></description>
      <letterboxd:watchedDate>2024-01-14</letterboxd:watchedDate>
      <letterboxd:rewatch>Yes</letterboxd:rewatch>
      <letterboxd:filmTitle>Perfect Blue</letterboxd:filmTitle>
      <letterboxd:filmYear>1997</letterboxd:filmYear>
      <letterboxd:memberRating>4.5</letterboxd:memberRating>
    </item>
    <item>
      <title>A list I made</title>
      <link>https://letterboxd.com/vaeseth/list/things/</link>
      <description><![CDATA[<p>some list</p>]]></description>
    </item>
  </channel>
</rss>`;

describe("letterboxd feed parsing", () => {
	it("keeps film entries and skips lists", () => {
		const entries = parseFeed(feed);
		expect(entries).toHaveLength(1);
		expect(entries[0]).toMatchObject({
			title: "Perfect Blue",
			year: "1997",
			link: "https://letterboxd.com/vaeseth/film/perfect-blue/",
			poster: "https://a.ltrbxd.com/resized/perfect-blue.jpg",
			rating: 4.5,
			rewatch: true,
			watchedDate: "2024-01-14",
		});
	});

	it("returns an empty array for an empty feed", () => {
		expect(parseFeed("<rss><channel></channel></rss>")).toEqual([]);
	});
});
