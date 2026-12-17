# Frota BH

Portal da frota de ônibus de Belo Horizonte com dados abertos da PBH (CC BY): busca por prefixo, consórcios, linhas, mapa ao vivo com satélite, bairros e pontos, comunidade de fotos e painel administrativo.

- `src/`: código do site. `python3 scripts/build.py` monta `site/`.
- `site/`: publicado no GitHub Pages. `site/config.js` guarda só o Project URL e a chave **anon** (pública).
- `supabase/`: banco (RLS), armazenamento de fotos e a função `onibus-ao-vivo` (posições da PBH a cada 20 s).
- `data/`: dados da PBH já convertidos, carregados por `scripts/seed.mjs`.

Chaves secretas (service_role, senha do banco, token) ficam só em Settings → Secrets and variables → Actions.
