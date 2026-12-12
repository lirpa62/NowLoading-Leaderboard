import test from 'node:test';
import assert from 'node:assert/strict';
import { access, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../scripts/build.mjs';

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
    'sitemap.xml', 'data.js', 'records.json']) {
    assert.ok(files.includes(name), `${name} must retain its public URL`);
    await access(join(root, 'dist', name));
  }
  assert.deepEqual(await readFile(join(root, 'dist', 'data.js')), before);
  assert.deepEqual(await readFile(join(root, 'data.js')), before);
  assert.deepEqual(await readFile(join(root, 'dist', 'records.json')), await readFile(join(root, 'records.json')));
  assert.deepEqual(await readFile(join(root, 'dist', 'index.html')), await readFile(join(root, 'src/pages/index.html')));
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
