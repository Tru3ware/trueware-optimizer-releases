// Draws downloads.svg with the real number of downloads of every version: installers and the update
// packages the app fetches. latest.json and .sig are only checked by the app, so they do not count.
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const counts = (name) => !name.endsWith('.json') && !name.endsWith('.sig');
export const count = (releases) =>
  releases.flatMap((r) => r.assets).filter((a) => counts(a.name)).reduce((n, a) => n + a.download_count, 0);

assert.equal(count([{ assets: [{ name: 'a.exe', download_count: 2 }, { name: 'a.nsis.zip', download_count: 3 }, { name: 'latest.json', download_count: 9 }, { name: 'a.exe.sig', download_count: 5 }] }]), 5);

async function allReleases(repo) {
  const out = [];
  for (let page = 1; ; page++) {
    const headers = { 'user-agent': 'trueware-counter', ...(process.env.GITHUB_TOKEN && { authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) };
    const r = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`, { headers });
    if (!r.ok) throw new Error(`GitHub API ${r.status}`); // keep the old picture rather than draw a wrong number
    const list = await r.json();
    out.push(...list);
    if (list.length < 100) return out;
  }
}

// Odometer: every digit rolls up from 0, the lower ones spin more turns, so the number "counts" when the page opens.
export function draw(total, when) {
  const digits = String(total).split('');
  const W = 64, H = 96, x0 = 450 - (digits.length * W) / 2, top = 58;
  const column = (d, i) => {
    const turns = Math.min(3, digits.length - 1 - i) + 1;
    const steps = turns * 10 + Number(d);
    const strip = Array.from({ length: steps + 1 }, (_, n) => `<text x="${x0 + i * W + W / 2}" y="${top + 78 + n * H}">${n % 10}</text>`).join('');
    return `<g class="d" style="--to:${-steps * H}px;transform:translateY(${-steps * H}px)">${strip}</g>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="250" viewBox="0 0 900 250" role="img" aria-label="${total} downloads">
<style>.d{animation:roll 3.2s cubic-bezier(.16,.84,.24,1) both}@keyframes roll{from{transform:translateY(0)}to{transform:translateY(var(--to))}}
.p{animation:p 1.8s ease-out infinite;transform-origin:44px 40px}@keyframes p{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(3)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<rect width="900" height="250" rx="20" fill="#000"/><rect x=".5" y=".5" width="899" height="249" rx="19.5" fill="none" stroke="#1f1f1f"/>
<defs><clipPath id="c"><rect x="0" y="${top}" width="900" height="${H}"/></clipPath>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient></defs>
<g font-family="Inter,'Segoe UI',system-ui,-apple-system,Arial,sans-serif" text-anchor="middle">
<circle class="p" cx="44" cy="40" r="5" fill="#fff"/><circle cx="44" cy="40" r="5" fill="#fff"/>
<text x="60" y="45" font-size="13" letter-spacing="2.5" fill="#a6a6a6" text-anchor="start">AO VIVO</text>
<text x="856" y="45" font-size="13" fill="#666" text-anchor="end">atualizado ${when}</text>
<g clip-path="url(#c)" font-size="86" font-weight="300" fill="#fff" letter-spacing="-2">${digits.map(column).join('')}</g>
<rect x="0" y="${top}" width="900" height="${H}" fill="url(#f)"/>
<text x="450" y="196" font-size="15" letter-spacing="6" fill="#c4c4c4">DOWNLOADS</text>
<text x="450" y="222" font-size="13" fill="#666">todas as versões, contando instalador e atualizações</text></g>
</svg>
`;
}

const repo = process.env.GITHUB_REPOSITORY || 'True-Ltda/trueware-optimizer-releases';
const total = count(await allReleases(repo));
const when = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às');
writeFileSync(process.argv[2] || 'downloads.svg', draw(total, when));
console.log('downloads:', total);
