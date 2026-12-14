import test from 'node:test';
import assert from 'node:assert/strict';
import { access, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../scripts/build.mjs';
import { createHash } from 'node:crypto';

const repository = fileURLToPath(new URL('../', import.meta.url));

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'nowloading-build-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const name of ['src', 'public', 'scripts', 'data.js', 'records.json']) {
    await cp(join(repository, name), join(root, name), { recursive: true });
  }
  return root;
}

test('organized sources preserve public URLs and generated record contents', async t => {
  const root = await fixture(t);
  const before = await readFile(join(root, 'data.js'));
  const files = await build({ root });
  for (const name of ['index.html', 'submit.html', 'status.html', '404.html',
    'index.css', 'submit.js', 'badge-first-ending.svg', 'badge-proof-ending.png',
    'favicon.ico', 'favicon-96x96.png', 'og-image.png', '_headers', 'robots.txt',
    'sitemap.xml', 'data.js', 'records.json', 'speedrun-guide.js', 'speedrun-guide.css',
    'speedrun-finish-example.png', 'speedrun-finish-standard.png', 'speedrun-finish-notification.png']) {
    assert.ok(files.includes(name), `${name} must retain its public URL`);
    await access(join(root, 'dist', name));
  }
  assert.deepEqual(await readFile(join(root, 'dist', 'data.js')), before);
  assert.deepEqual(await readFile(join(root, 'data.js')), before);
  assert.deepEqual(await readFile(join(root, 'dist', 'records.json')), await readFile(join(root, 'records.json')));
  const html=await readFile(join(root,'dist','index.html'),'utf8');
  assert.match(html,/href="\/streamers\/[a-f0-9]{32}\//);
  assert.match(html,/<title>로딩게임 리더보드 \| 끝나지않는NowLoading<\/title>/);
  const version=JSON.parse(await readFile(join(root,'dist','record-version.json'),'utf8'));
  const content=await readFile(join(root,'dist',version.path));
  assert.equal(createHash('sha256').update(content).digest('hex'),version.hash);
  assert.equal(JSON.parse(content).revision,JSON.parse(await readFile(join(root,'records.json'),'utf8')).revision);
  assert.equal(JSON.parse(content).records.length,JSON.parse(await readFile(join(root,'records.json'),'utf8')).recordIds.length);
  assert.match(await readFile(join(root,'dist','record-bootstrap.js'),'utf8'),new RegExp(version.hash));
  const rules=await readFile(join(root,'src/partials/speedrun-rules.html'),'utf8');
  const help=await readFile(join(root,'src/partials/speedrun-timing-help.html'),'utf8');
  for(const name of ['index.html','submit.html']){
    const page=await readFile(join(root,'dist',name),'utf8');
    assert.ok(page.includes(rules),`${name} must use the shared measuring rules`);
    assert.ok(page.includes(help),`${name} must use the shared timing explanation`);
    assert.ok(!page.includes('<!-- SPEEDRUN_RULES -->'));
    assert.ok(!page.includes('<!-- SPEEDRUN_TIMING_HELP -->'));
  }
  assert.ok(!files.includes('speedrun-rules.html'),'the build-only partial is not published');
});

test('missing shared rules preserve the previous deployment',async t=>{
  const root=await fixture(t);await mkdir(join(root,'dist'));
  await writeFile(join(root,'dist','previous.txt'),'previous deployment');
  await rm(join(root,'src/partials/speedrun-rules.html'));
  await assert.rejects(build({root}),{code:'ENOENT'});
  assert.equal(await readFile(join(root,'dist','previous.txt'),'utf8'),'previous deployment');
  await cp(join(repository,'src/partials/speedrun-rules.html'),join(root,'src/partials/speedrun-rules.html'));
  await rm(join(root,'src/partials/speedrun-timing-help.html'));
  await assert.rejects(build({root}),{code:'ENOENT'});
  assert.equal(await readFile(join(root,'dist','previous.txt'),'utf8'),'previous deployment');
});

test('an inconsistent published pair is rejected before replacing the previous output',async t=>{
  const root=await fixture(t);await mkdir(join(root,'dist'));
  await writeFile(join(root,'dist','previous.txt'),'previous deployment');
  const manifest=JSON.parse(await readFile(join(root,'records.json'),'utf8'));manifest.recordIds=[];
  await writeFile(join(root,'records.json'),JSON.stringify(manifest));
  await assert.rejects(build({root}),/일치/);
  assert.equal(await readFile(join(root,'dist','previous.txt'),'utf8'),'previous deployment');
});

test('a new approved snapshot regenerates pages and removes revoked streamer URLs',async t=>{
  const root=await fixture(t),initial=await build({root});
  const profile=initial.find(name=>name.startsWith('streamers/'));
  assert.ok(profile);await access(join(root,'dist',profile));
  const manifest=JSON.parse(await readFile(join(root,'records.json'),'utf8'));
  await writeFile(join(root,'data.js'),'globalThis.NOWLOADING_RECORDS = [];\n');
  await writeFile(join(root,'records.json'),JSON.stringify({...manifest,revision:manifest.revision+1,recordIds:[]}));
  const next=await build({root});assert.ok(!next.includes(profile));
  await assert.rejects(access(join(root,'dist',profile)),{code:'ENOENT'});
  assert.ok(!(await readFile(join(root,'dist','sitemap.xml'),'utf8')).includes('/streamers/'));
});

test('a fresh checkout can build before the publishing server generates records', async t => {
  const root = await fixture(t);
  await rm(join(root, 'data.js'));
  await rm(join(root, 'records.json'));
  const files = await build({ root });
  assert.ok(!files.includes('data.js'));
  assert.ok(!files.includes('records.json'));
  await access(join(root, 'dist', 'index.html'));
  await access(join(root, 'dist', 'favicon.ico'));
  await access(join(root,'dist','speedrun/index.html'));
  assert.match(await readFile(join(root,'dist','speedrun/index.html'),'utf8'),/아직 등재된 스피드런 기록이 없습니다/);
});

test('missing required assets leave the previous build intact', async t => {
  const root = await fixture(t);
  await mkdir(join(root, 'dist'));
  await writeFile(join(root, 'dist', 'previous.txt'), 'previous deployment');
  await rm(join(root, 'src/styles/theme-95.css'));
  await assert.rejects(build({ root }), { code: 'ENOENT' });
  assert.equal(await readFile(join(root, 'dist', 'previous.txt'), 'utf8'), 'previous deployment');
});

test('documentation and unlisted files never become public build output', async t => {
  const root = await fixture(t);
  await mkdir(join(root, 'docs'));
  await mkdir(join(root, 'screenshots'));
  for (const name of ['.env', 'docs/internal.md', 'screenshots/example.txt', 'src/pages/draft.html']) {
    await writeFile(join(root, name), 'test fixture');
  }
  const files = await build({ root });
  for (const name of ['.env', 'internal.md', 'example.txt', 'draft.html', 'docs', 'screenshots', 'src']) {
    assert.ok(!files.includes(name));
    await assert.rejects(access(join(root, 'dist', name)), { code: 'ENOENT' });
  }
});

test('the CLI finds sources relative to its script from any working directory', async t => {
  const root = await fixture(t);
  const output = execFileSync(process.execPath, [join(root, 'scripts/build.mjs')], {
    cwd: tmpdir(), encoding: 'utf8',
  });
  assert.match(output, /public files copied to dist/);
  await access(join(root, 'dist', 'index.html'));
});
