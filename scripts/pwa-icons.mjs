// Génère les icônes PNG de la PWA depuis le symbole SVG du logo (src/assets/brand/carais-symbole.svg),
// avec le Chromium de Playwright (déjà installé pour les E2E) : aucune dépendance de plus.
// À relancer si le designer livre un nouveau symbole : npm run pwa:icons
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('src/assets/brand/carais-symbole.svg', 'utf8');
const source = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/** padding : marge autour du symbole (part du côté) ; background : null = transparent. */
const ICONS = [
  // « any » : fond transparent, le symbole occupe presque toute l'icône
  { file: 'pwa-192x192.png', size: 192, padding: 0.06, background: null },
  { file: 'pwa-512x512.png', size: 512, padding: 0.06, background: null },
  // « maskable » : fond plein, symbole dans la zone sûre (cercle de 80 % du côté)
  { file: 'maskable-icon-512x512.png', size: 512, padding: 0.22, background: '#FFFFFF' },
  // iOS n'accepte pas la transparence (fond noir sinon)
  { file: 'apple-touch-icon-180x180.png', size: 180, padding: 0.14, background: '#FFFFFF' },
];

const browser = await chromium.launch();
try {
  for (const { file, size, padding, background } of ICONS) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const inner = Math.round(size * (1 - 2 * padding));
    await page.setContent(
      `<html><body style="margin:0;width:${size}px;height:${size}px;display:flex;align-items:center;` +
        `justify-content:center;background:${background ?? 'transparent'}">` +
        `<img src="${source}" width="${inner}" height="${inner}" alt=""></body></html>`,
    );
    await page.screenshot({ path: `public/${file}`, omitBackground: background === null });
    await page.close();
    console.log(`public/${file}`);
  }
} finally {
  await browser.close();
}
