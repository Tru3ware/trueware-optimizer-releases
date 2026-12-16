// Draws downloads.svg with the real number of installer downloads. Only .exe assets count:
// latest.json and .sig are fetched by the app itself when it looks for updates.
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

export const count = (releases) =>
  releases.flatMap((r) => r.assets).filter((a) => a.name.endsWith('.exe')).reduce((n, a) => n + a.download_count, 0);

assert.equal(count([{ assets: [{ name: 'a.exe', download_count: 2 }, { name: 'latest.json', download_count: 9 }, { name: 'a.exe.sig', download_count: 5 }] }]), 2);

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

export function draw(total, date) {
  const digits = String(total).split('');
  const W = 46;
  const x0 = 450 - (digits.length * W) / 2;
  const column = (d, i) => {
    const end = -(10 + Number(d)) * 70;
    const strip = Array.from({ length: 11 + Number(d) }, (_, n) => `<text x="${x0 + i * W + W / 2}" y="${92 + n * 70}">${n % 10}</text>`).join('');
    return `<g class="d" style="--to:${end}px;animation-delay:${i * 0.15}s;transform:translateY(${end}px)">${strip}</g>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="160" viewBox="0 0 900 160" role="img" aria-label="${total} instaladores baixados">
<style>.d{animation:roll 2.4s cubic-bezier(.2,.8,.2,1) both}@keyframes roll{from{transform:translateY(0)}to{transform:translateY(var(--to))}}
.dot{animation:blink 1.4s infinite}@keyframes blink{50%{opacity:.2}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<rect width="900" height="160" rx="16" fill="#050505"/><rect y="156" width="900" height="4" fill="#ef4444"/>
<defs><clipPath id="c"><rect x="0" y="34" width="900" height="72"/></clipPath></defs>
<g font-family="'Segoe UI',system-ui,Arial,sans-serif" text-anchor="middle">
<g clip-path="url(#c)" font-size="62" font-weight="700" fill="#fff">${digits.map(column).join('')}</g>
<text x="450" y="135" font-size="14" letter-spacing="5" fill="#a8a8a8">INSTALADORES BAIXADOS</text>
<circle class="dot" cx="26" cy="27" r="5" fill="#ef4444"/><text x="40" y="32" font-size="12" fill="#777" text-anchor="start">contagem real do GitHub · ${date}</text></g>
</svg>
`;
}

const repo = process.env.GITHUB_REPOSITORY || 'True-Ltda/trueware-optimizer-releases';
const total = count(await allReleases(repo));
writeFileSync(process.argv[2] || 'downloads.svg', draw(total, new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })));
console.log('downloads:', total);
