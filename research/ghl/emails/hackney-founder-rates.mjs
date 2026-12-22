/**
 * Hackney's "What happens when your 30 days are up" email (30 Day Email Sequence / 6. Price List) shows the
 * founder rates the way the studio's founder-rate card does (Stu, 22 Dec 2026): the standard price struck
 * through, then the founder rate, and "15% off our standard prices". Rebuilds that one template from
 * content.mjs and replaces it in place, after a backup; reads it back.
 *
 *   node hackney-founder-rates.mjs <backup-dir> [--dry]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { makeClient } from '/home/user/stronger-web-1/ghl-internal-mcp/nurture/src/client.mjs';
import { STUDIOS } from './render.mjs';
import { build } from './content.mjs';

const { client } = makeClient();
const LOC = '147m777NnBtnn7yLrsdb', ID = '6aa904f7b0cd6d00857fa16f';
const DRY = process.argv.includes('--dry');
const BACKUP = process.argv[2];
mkdirSync(BACKUP, { recursive: true });
const e = build(STUDIOS.hackney).find((x) => x.key === 'join-07');
if (!e) throw new Error('join-07 not built');
const html = e.html;
const text = (h) => h.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
console.log((text(html).match(/SGPT \d+ — .{0,40}|These are our.{0,90}|Sessions Mon.{0,50}/g) || []).join('\n'));
const r = await client.rawRequest({ method: 'GET', path: `/emails/builder/${LOC}/${ID}` });
const before = await (await fetch(r.data.downloadUrl)).text();
if (DRY) process.exit(0);
writeFileSync(`${BACKUP}/${ID}.html`, before);
const up = await client.rawRequest({ method: 'POST', path: '/emails/builder/data',
  body: { locationId: LOC, templateId: ID, html, editorType: 'html', updatedBy: process.env.GHL_USER_ID } });
if (!up.ok) throw new Error(`update: ${up.status} ${JSON.stringify(up.data).slice(0, 200)}`);
const back = await client.rawRequest({ method: 'GET', path: `/emails/builder/${LOC}/${ID}` });
const now = await (await fetch(back.data.downloadUrl)).text();
console.log('read back:', now.includes('£279</s> £237') ? 'founder rates with struck-through prices ✓' : '!! not found');
