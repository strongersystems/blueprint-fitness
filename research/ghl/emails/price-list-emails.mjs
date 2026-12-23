/**
 * The team's price lists in the "What happens when your 30 days are up" email, all three studios (Matt, 23 Dec
 * 2026: "Paul and Stu shared price lists, can we include these in the emails, also make sure stuff is accurate").
 *
 *  - Rebuilds Joined 06 (Life after the Kickstart) and Joined 07 (What happens after 30 days) from content.mjs
 *    and replaces each template in place, after a backup, printing the lines that change.
 *  - Takes "BF Membership List 2024.pdf" off South Woodford's and Leytonstone's "6. Price List" step: it is
 *    from July 2024 and lists a TEAM-only membership the current price lists do not. The picture replaces it.
 *
 *   node price-list-emails.mjs <backup-dir> [--dry]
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
const lines = (h) => h.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, '[picture: $1]')
  .replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ').split('\n').map((s) => s.trim()).filter(Boolean);
const getTpl = async (loc, id) => {
  const r = await client.rawRequest({ method: 'GET', path: `/emails/builder/${loc}/${id}` });
  return r.data?.downloadUrl ? (await fetch(r.data.downloadUrl)).text() : null;
};
for (const [slug, m] of Object.entries(MAP)) {
  const loc = m.locationId, s = STUDIOS[slug];
  const built = build(s);
  for (const key of ['join-06', 'join-07']) {
    const id = m.templates[key], html = built.find((x) => x.key === key).html;
    const live = await getTpl(loc, id);
    const a = lines(live), b = lines(html);
    console.log(`\n${s.name} ${key} (${id})\n  - ${a.filter((x) => !b.includes(x)).join('\n  - ') || '(nothing removed)'}\n  + ${b.filter((x) => !a.includes(x)).join('\n  + ') || '(nothing added)'}`);
    if (DRY || live === html) continue;
    writeFileSync(`${BACKUP}/${slug}-${key}-${id}.html`, live);
    const up = await client.rawRequest({ method: 'POST', path: '/emails/builder/data',
      body: { locationId: loc, templateId: id, html, editorType: 'html', updatedBy: process.env.GHL_USER_ID } });
    if (!up.ok) throw new Error(`update ${slug} ${key}: ${up.status} ${JSON.stringify(up.data).slice(0, 200)}`);
    if ((await getTpl(loc, id)) !== html) console.log('  !! read-back differs');
  }
  // the 2024 PDF on the price-list step
  const r = await client.listWorkflows({ locationId: loc, parentId: 'root', limit: 200 });
  const find = async (parentId) => { const q = await client.listWorkflows({ locationId: loc, parentId, limit: 200 });
    for (const w of q.rows || []) { if (w.type === 'directory' || w.type === 'folder') { const f = await find(w._id || w.id); if (f) return f; continue; } if (w.name === '30 Day Email Sequence') return w._id || w.id; } };
  const wf = await find('root');
  const got = await load(client, loc, wf);
  const step = got.templates.find((t) => t.type === 'email' && t.attributes?.template_id === m.templates['join-07']);
  const att = step?.attributes?.attachments || [];
  console.log(`  "${step?.name}" attachments: ${att.map((x) => x.name).join(', ') || 'none'}`);
  if (!att.length || DRY) continue;
  await backup(client, loc, wf, 'before-price-list-pdf-removed');
  step.attributes.attachments = [];
  const res = await save(client, loc, wf, got.workflow, got.templates, { status: got.workflow.status });
  console.log(`  PDF removed -> ${res.workflowStatus}`);
}
