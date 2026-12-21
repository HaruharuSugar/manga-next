// File: src/lib/amazon.js
export const ASSOCIATE_TAG = "haruharusugar-22";

/** /dp/ASIN, /gp/product/ASIN 形式のURLからASINを取り出す。検索URLなら null */
export function extractAsin(url = "") {
  const m = String(url).match(/(?:\/dp\/|\/gp\/product\/|\/ASIN\/)([A-Z0-9]{10})(?:[/?]|$)/i);
  return m ? m[1].toUpperCase() : null;
}

/** tag パラメータが確実に付くようにする */
export function withTag(url, tag = ASSOCIATE_TAG) {
  try {
    const u = new URL(url);
    u.searchParams.set("tag", tag);
    return u.toString();
  } catch {
    return url;
  }
}

export function coverUrl(asin) {
  return `https://m.media-amazon.com/images/P/${asin}._SL500_.jpg`;
}
