// Carrega data/*.json na tabela "docs" do Supabase.
// Nome do arquivo vira o caminho: fleet_c0.json -> fleet/c0. Roda no GitHub Actions com segredos.
import { readdir, readFile } from "node:fs/promises";
const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }
const files = (await readdir("data")).filter(f => /^[a-z]+_[a-z0-9]+\.json$/i.test(f));
for (const f of files) {
  const [coll, id] = f.replace(/\.json$/, "").split("_");
  const data = JSON.parse(await readFile(`data/${f}`, "utf8"));
  const r = await fetch(`${url}/rest/v1/docs?on_conflict=path`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ path: `${coll}/${id}`, coll, data }),
  });
  if (!r.ok) { console.error(f, r.status, await r.text()); process.exit(1); }
  console.log("ok", `${coll}/${id}`);
}
