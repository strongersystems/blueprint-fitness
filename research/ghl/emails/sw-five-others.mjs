/**
 * South Woodford is six to a coach, so a full group is you and five others (23 Dec 2026). Two lead emails still
 * said "four other people": Lead 02 (Motivation) and Lead 09 (What it costs). Swaps that phrase in place in
 * every South Woodford template that has it, after a backup; nothing else changes.
 *
 *   node sw-five-others.mjs <backup-dir> [--dry]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { makeClient } from '/home/user/stronger-web-1/ghl-internal-mcp/nurture/src/client.mjs';
import { load } from '/home/user/stronger-web-1/ghl-internal-mcp/nurture/src/workflow.mjs';
const { client } = makeClient();
const LOC = 'cquQsieyBZx9vRgEqBge', DRY = process.argv.includes('--dry'), BACKUP = process.argv[2];
mkdirSync(BACKUP, { recursive: true });
const ids = new Map();
const walk = async (parentId) => { const r = await client.listWorkflows({ locationId: LOC, parentId, limit: 200 });
  for (const w of r.rows || []) { const id = w._id || w.id; if (w.type === 'directory' || w.type === 'folder') { await walk(id); continue; }
    let got; try { got = await load(client, LOC, id); } catch { continue; }
    for (const s of got.templates || []) if (s.type === 'email' && s.attributes?.template_id) ids.set(s.attributes.template_id, `${w.name} [${got.workflow.status}] / ${s.name}`);
    for (const s of got.templates || []) if (s.type === 'email' && /four other people/.test(s.attributes?.html || '')) console.log('  !! inline:', w.name, s.name);
  } };
await walk('root');
for (const [id, use] of ids) {
  const r = await client.rawRequest({ method: 'GET', path: `/emails/builder/${LOC}/${id}` });
  if (!r.data?.downloadUrl) continue;
  const html = await (await fetch(r.data.downloadUrl)).text();
  if (!/four other people/.test(html)) continue;
  const next = html.replace(/four other people/g, 'five other people');
  console.log(`${r.data.name} (${id}) — ${use}`);
  if (DRY) continue;
  writeFileSync(`${BACKUP}/${id}.html`, html);
  const up = await client.rawRequest({ method: 'POST', path: '/emails/builder/data', body: { locationId: LOC, templateId: id, html: next, editorType: 'html', updatedBy: process.env.GHL_USER_ID } });
  if (!up.ok) throw new Error(`${up.status}`);
}
