// Busca a posição dos ônibus na PBH (atualizada a cada ~20 s) e devolve em JSON.
// Fonte: Dados Abertos PBH, "Tempo real ônibus - coordenada atualizada" (CC BY).
const FONTE = "https://temporeal.pbh.gov.br/?param=C";
let cache: { at: number; body: string } | null = null;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// separa uma linha CSV respeitando aspas ("-19,89" fica inteiro)
function splitCSV(line: string, sep: string): string[] {
  const out: string[] = []; let f = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"') { if (line[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true; else if (ch === sep) { out.push(f.trim()); f = ""; } else f += ch;
  }
  out.push(f.trim()); return out;
}

function parse(text: string) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  const sep = lines[0].includes(";") ? ";" : ",";
  const head = lines[0].split(sep).map((h) => h.trim().replace(/"/g, "").toUpperCase());
  const ix = (k: string) => head.indexOf(k);
  const [iHR, iLT, iLG, iNV, iVL, iNL, iDG, iSV] = ["HR", "LT", "LG", "NV", "VL", "NL", "DG", "SV"].map(ix);
  const rows: unknown[] = [];
  let max = "";
  for (const l of lines.slice(1)) {
    const c = splitCSV(l, sep);
    const lat = +String(c[iLT]).replace(",", "."), lon = +String(c[iLG]).replace(",", ".");
    if (!lat || !lon) continue;
    const h = String(c[iHR] ?? "");
    const hr = h.length >= 14 ? `${h.slice(0, 4)}-${h.slice(4, 6)}-${h.slice(6, 8)}T${h.slice(8, 10)}:${h.slice(10, 12)}:${h.slice(12, 14)}` : "";
    if (hr > max) max = hr;
    rows.push([c[iNV], +lat.toFixed(5), +lon.toFixed(5), +c[iVL] || 0, c[iNL] ?? "", "", hr, c[iSV] ?? "", c[iDG] ? +c[iDG] : -1]);
  }
  return { capturedAt: max, count: rows.length, rows };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (!cache || Date.now() - cache.at > 15000) {
      const r = await fetch(FONTE, { headers: { "User-Agent": "FrotaBH/1.0" }, signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error("PBH respondeu " + r.status);
      const buf = new Uint8Array(await r.arrayBuffer());
      let text: string;
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch { text = new TextDecoder("windows-1252").decode(buf); }
      cache = { at: Date.now(), body: JSON.stringify(parse(text)) };
    }
    return new Response(cache.body, { headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "max-age=10" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
