// File: src/lib/next.js
/** next 文字列（例:「21巻 第181話から」「完結」）を表示用に分解する */
export function parseNext(next = "") {
  const raw = String(next).normalize("NFKC").trim();
  const vol = raw.match(/(\d+(?:\.\d+)?)\s*巻/);
  if (vol) {
    const rest = raw.replace(vol[0], "").trim();
    const ep = raw.match(/第\s*(\d+)\s*話/);
    return { kind: "volume", volume: vol[1], rest, episode: ep ? ep[1] : undefined, raw };
  }
  if (/完結/.test(raw)) return { kind: "complete", raw };
  if (/オリジナル/.test(raw)) return { kind: "original", raw };
  return { kind: "other", raw: raw || "調査中" };
}

/** season が 1 / "1" / "第1期" のどれでも表示できるようにする */
export function seasonLabel(season) {
  if (season === undefined || season === null || season === "") return "";
  const s = String(season).normalize("NFKC").trim();
  return /^\d+$/.test(s) ? `第${s}期` : s;
}
