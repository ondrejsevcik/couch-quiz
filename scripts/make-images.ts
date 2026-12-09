// Renders the PNG icons and the link-preview image into public/ with the
// Playwright Chromium the e2e tests already use. Rerun after changing the
// look: node scripts/make-images.ts
import { chromium } from "@playwright/test";
const out = "public";
const icon = (size: number) => `<body style="margin:0"><div style="width:${size}px;height:${size}px;background:#0b1a6b;display:flex;align-items:center;justify-content:center;font:bold ${Math.round(size*0.62)}px 'Helvetica Neue',Arial,sans-serif;color:#ffcc4d">?</div></body>`;
const vals = [100,200,300,400,500,600];
const tiles = vals.map(v => Array.from({length:6},()=>`<div class="t">${v}</div>`).join("")).join("");
const og = `<body style="margin:0"><div style="width:1200px;height:630px;background:#060b2e;display:flex;gap:56px;align-items:center;padding:0 64px;box-sizing:border-box;font-family:'Helvetica Neue',Arial,sans-serif">
<div style="flex:1;color:#fff"><div style="font-size:92px;font-weight:bold;color:#ffcc4d;line-height:1">Couch Quiz</div>
<div style="font-size:36px;margin-top:28px;line-height:1.3">Trivia board for 2–6 players on one shared screen.</div>
<div style="font-size:28px;margin-top:20px;opacity:.75">30 categories · no accounts · free</div></div>
<style>.g{display:grid;grid-template-columns:repeat(6,72px);gap:8px}.t{height:62px;background:#0b1a6b;color:#ffcc4d;font-weight:bold;font-size:22px;display:flex;align-items:center;justify-content:center;border-radius:6px}</style>
<div class="g">${tiles}</div></div></body>`;
const b = await chromium.launch();
const shot = async (html: string, w: number, h: number, file: string) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(html); await p.screenshot({ path: `${out}/${file}` }); await p.close(); };
await shot(icon(180),180,180,"apple-touch-icon.png");
await shot(icon(192),192,192,"icon-192.png");
await shot(icon(512),512,512,"icon-512.png");
await shot(og,1200,630,"og-image.png");
await b.close();
