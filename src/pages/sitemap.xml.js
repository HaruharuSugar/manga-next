// File: src/pages/sitemap.xml.js
import { getWorks } from "../lib/works.js";

export async function GET({ site }) {
  const works = await getWorks();
  const origin = site ? site.origin : "";
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");

  const urls = [
    `${origin}${base}/`,
    `${origin}${base}/about/`,
    `${origin}${base}/privacy/`,
    ...works.map((w) => `${origin}${base}/works/${w.slug}/`)
  ];

  const lastmod = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml" }
  });
}
