// File: src/lib/works.js
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        cell += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += c;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

// 見出しに使うのは「本編」の行だけ。劇場版/映画/OVA/OADは番外として扱う
const NON_MAIN_RE = /劇場版|映画|OVA|OAD/;

export function isMainSeason(row) {
  const season = String(row?.season ?? "").trim();
  return !NON_MAIN_RE.test(season);
}

export async function getWorks() {
  const url = process.env.CSV_URL ?? import.meta.env.CSV_URL;
  if (!url) {
    throw new Error("CSV_URL が設定されていません");
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`シートの取得に失敗しました: ${res.status}`);
  }

  const rows = parseCSV(await res.text());
  const headers = rows[0].map((h) => h.trim());

  const records = rows
    .slice(1)
    .filter((r) => r.some((v) => v.trim() !== ""))
    .map((r) => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = (r[i] || "").trim();
      });
      return obj;
    });

  // 同じ slug の行を、1作品にまとめる
  const map = new Map();
  for (const r of records) {
    if (!r.slug) {
      console.warn(`slug が空の行をスキップしました: ${r.title}`);
      continue;
    }
    if (!map.has(r.slug)) {
      map.set(r.slug, { slug: r.slug, title: r.title, description: "", seasons: [] });
    }
    const w = map.get(r.slug);
    if (!w.title && r.title) w.title = r.title;
    if (!w.description && r.description) w.description = r.description;
    w.seasons.push({
      season: r.season,
      media: r.media,
      anime: r.anime,
      next: r.next,
      note: r.note,
      amazon: r.amazon
    });
  }

  // 見出しは「最後の本編シーズン」のグループにする（劇場版・OVA等は番外として対応表にのみ出す）
  return [...map.values()].map((w) => {
    const seasons = w.seasons;
    const mainIndices = seasons
      .map((s, i) => (isMainSeason(s) ? i : -1))
      .filter((i) => i >= 0);

    let latests = [];
    let headlineSource = "main";
    if (mainIndices.length > 0) {
      const lastMainIndex = mainIndices[mainIndices.length - 1];
      const lastMainSeason = seasons[lastMainIndex].season;
      for (let i = lastMainIndex; i >= 0; i--) {
        if (seasons[i].season === lastMainSeason && isMainSeason(seasons[i])) latests.unshift(seasons[i]);
        else break;
      }
    } else {
      // 劇場版しかない作品は従来どおり最後の行のグループを見出しにする
      const lastSeason = seasons[seasons.length - 1].season;
      latests = seasons.filter((s) => s.season === lastSeason);
      headlineSource = "nonMainOnly";
    }

    // 完結の判定：見出しの全行が完結 → all、一部だけ → partial、なし → none
    const completeCount = latests.filter((s) => /完結/.test(s.next || "")).length;
    const completion =
      latests.length > 0 && completeCount === latests.length
        ? "all"
        : completeCount > 0
          ? "partial"
          : "none";

    const extras = seasons.filter((s) => !isMainSeason(s));
    const latest = latests[latests.length - 1] ?? seasons[seasons.length - 1];
    // リンク文言用: 見出しグループの末尾から最初に見つかる空でない next（最終行が未到達で空の場合の保険）
    const displayNext =
      [...latests].reverse().find((s) => (s.next || "").trim() !== "")?.next ??
      [...seasons].reverse().find((s) => (s.next || "").trim() !== "")?.next ??
      "";
    return { ...w, latest, latests, completion, headlineSource, extras, displayNext };
  });
}

// 人気作品リンク等のアンカーテキスト（空欄・完結でも文が崩れない形にする）
export function continueLabel(w) {
  const dn = (w.displayNext || "").trim();
  if (!dn) return `${w.title}の続き情報`;
  if (/^完結/.test(dn)) return `${w.title}のアニメは原作の最後まで映像化済み`;
  return `${w.title}のアニメの続きは${dn.replace(/から$/, "")}から`;
}
