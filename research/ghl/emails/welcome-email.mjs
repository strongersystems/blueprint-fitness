/**
 * The welcome email (Joined 01, "Welcome to Blueprint <studio> — your first steps") rewritten to carry what the
 * 2024 welcome booklet said that is still true, and Leytonstone's booklet PDF taken off it (Matt, 28 Dec 2026).
 * The booklet said six per coach at Leytonstone (it is five), a fixed A/B/C week and an old email address.
 * Replaces the template in place in all three studios (they share it), after a backup, printing the lines
 * that change; then removes the attachment from the "1. Signed Up - 30 Day Trial" welcome step.
 *
 *   node welcome-email.mjs <backup-dir> [--dry]
 */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { makeClient } from '/home/user/stronger-web-1/ghl-internal-mcp/nurture/src/client.mjs';
import { load, save, backup } from '/home/user/stronger-web-1/ghl-internal-mcp/nurture/src/workflow.mjs';
import { STUDIOS } from './render.mjs';
import { build } from './content.mjs';

const { client } = makeClient();
const DRY = process.argv.includes('--dry');
const BACKUP = process.argv[2];
mkdirSync(BACKUP, { recursive: true });
const MAP = JSON.parse(readFileSync(new URL('./template-map.json', import.meta.url)));
const lines = (h) => h.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ').split('\n').map((s) => s.trim()).filter(Boolean);
const getTpl = async (loc, id) => { const r = await client.rawRequest({ method: 'GET', path: `/emails/builder/${loc}/${id}` });
  return r.data?.downloadUrl ? (await fetch(r.data.downloadUrl)).text() : null; };
const findWf = async (loc, name, parentId = 'root') => { const q = await client.listWorkflows({ locationId: loc, parentId, limit: 200 });
  for (const w of q.rows || []) { if (w.type === 'directory' || w.type === 'folder') { const f = await findWf(loc, name, w._id || w.id); if (f) return f; continue; } if (w.name === name) return w._id || w.id; } };

for (const [slug, m] of Object.entries(MAP)) {
  const loc = m.locationId, s = STUDIOS[slug], id = m.templates['join-01'];
  const html = build(s).find((x) => x.key === 'join-01').html;
  const live = await getTpl(loc, id);
  const a = lines(live), b = lines(html);
  console.log(`\n${s.name} join-01 (${id})\n  - ${a.filter((x) => !b.includes(x)).join('\n  - ')}\n  + ${b.filter((x) => !a.includes(x)).join('\n  + ')}`);
  if (!DRY) {
    writeFileSync(`${BACKUP}/${slug}-join-01-${id}.html`, live);
    const up = await client.rawRequest({ method: 'POST', path: '/emails/builder/data',
      body: { locationId: loc, templateId: id, html, editorType: 'html', updatedBy: process.env.GHL_USER_ID } });
    if (!up.ok) throw new Error(`update ${slug}: ${up.status} ${JSON.stringify(up.data).slice(0, 200)}`);
  }
  const wf = await findWf(loc, '1. Signed Up - 30 Day Trial');
  if (!wf) continue;
  const got = await load(client, loc, wf);
  const steps = got.templates.filter((t) => t.type === 'email' && t.attributes?.template_id === id);
  for (const st of steps) {
    const att = st.attributes.attachments || [];
    console.log(`  "${st.name}" (subject "${st.attributes.subject}") attachments: ${att.map((x) => x.name).join(', ') || 'none'}`);
  }
  if (DRY || !steps.some((st) => (st.attributes.attachments || []).length)) continue;
  await backup(client, loc, wf, 'before-welcome-booklet-removed');
  for (const st of steps) st.attributes.attachments = [];
  const res = await save(client, loc, wf, got.workflow, got.templates, { status: got.workflow.status });
  console.log(`  booklet removed -> ${res.workflowStatus}`);
}
