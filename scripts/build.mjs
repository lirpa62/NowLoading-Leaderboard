import { access, copyFile, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { recordSnapshot } from './record-snapshot.mjs';
import { recordPages } from './record-pages.mjs';
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const defaultRoot = fileURLToPath(new URL("../", import.meta.url));

// 소스는 역할별로 나누되 공개 URL은 기존 루트 경로를 유지합니다.
// 공개 파일을 추가할 때 이 목록에 등록하세요.
const sourceGroups = [
  ["src/pages", [
    "404.html",
    "index.html",
    "submit.html",
    "status.html",
  ]],
  ["src/styles", [
    "index.css",
    "submit.css",
    "theme-95.css",
    "record-pages.css",
    "speedrun-guide.css",
  ]],
  ["src/scripts", [
    "common-ui.js",
    "chart-distribution.js",
    "form-enhancements.js",
    "form-inputs.js",
    "index.js",
    "leaderboard-panels.js",
    "leaderboard.js",
    "live-records.js",
    "record-updates.js",
    "pending-records.js",
    "page-transition.js",
    "speedrun-window.js",
    "speedrun-guide.js",
    "submission.js",
    "submit.js",
    "window-ui.js",
  ]],
  ["src/images/badges", [
    "badge-balloon.svg",
    "badge-challenger.svg",
    "badge-clear.svg",
    "badge-ending.svg",
    "badge-first-clear.svg",
    "badge-first-ending.svg",
    "badge-first-speedrun.svg",
    "badge-loading.svg",
    "badge-partner.svg",
    "badge-speedrun.svg",
    "badge-speedrun-updates.svg",
  ]],
  ["src/images/medals", [
    "medal-1.svg",
    "medal-2.svg",
    "medal-3.svg",
  ]],
  ["src/images/guides", [
    "badge-proof-ending.png",
    "badge-proof-loading.png",
    "badge-proof-main.png",
    "loading-time-example.png",
    "speedrun-finish-example.png",
    "speedrun-finish-standard.png",
    "speedrun-finish-notification.png",
    "speedrun-finish-notification-full.png",
  ]],
  ["src/images/icons", [
    "favicon.svg",
    "favicon-96x96.png",
    "favicon.ico",
    "profile-placeholder.svg",
  ]],
  ["src/images", [
    "og-image.png",
  ]],
  ["public", [
    "_headers",
    "robots.txt",
    "sitemap.xml",
  ]],
];

export async function build({ root = defaultRoot, output = join(root, "dist") } = {}) {
  root = resolve(root);
  output = resolve(output);
  if (root === output) throw new Error("빌드 출력은 소스 루트와 달라야 합니다.");

  const files = sourceGroups.flatMap(([directory, names]) =>
    names.map(name => ({ source: join(root, directory, name), name }))
  );
  // 누락된 필수 파일이 있으면 기존 출력물을 지우기 전에 중단합니다.
  await Promise.all(files.map(file => access(file.source)));

  // 운영 서버가 이 두 파일을 루트에서 직접 갱신합니다. 위치를 옮기지 않습니다.
  for (const name of ["data.js", "records.json"]) {
    try {
      await access(join(root, name));
      files.push({ source: join(root, name), name });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  if (new Set(files.map(file => file.name)).size !== files.length) {
    throw new Error("공개 파일 이름이 중복됩니다. 빌드 경로를 확인하세요.");
  }

  // These are build artifacts: the server continues to publish only its two root files.
  // A version descriptor and immutable snapshot always describe the same deployment.
  const hasData=files.some(file=>file.name==='data.js'),hasManifest=files.some(file=>file.name==='records.json');
  if(hasData!==hasManifest)throw new Error('data.js와 records.json을 함께 배포해야 합니다.');
  const snapshot=hasData?recordSnapshot(await readFile(join(root,'data.js'),'utf8'),await readFile(join(root,'records.json'),'utf8')):null;
  const speedrunRules=await readFile(join(root,'src/partials/speedrun-rules.html'),'utf8');
  const speedrunTimingHelp=await readFile(join(root,'src/partials/speedrun-timing-help.html'),'utf8');
  const sourcePages=await Promise.all(['index.html','submit.html'].map(async name=>{
    const html=await readFile(join(root,'src/pages',name),'utf8');
    if(!html.includes('<!-- SPEEDRUN_RULES -->'))throw new Error(`${name}: 스피드런 측정 규칙 위치가 없습니다.`);
    if(!html.includes('<!-- SPEEDRUN_TIMING_HELP -->'))throw new Error(`${name}: 스피드런 기준 변경 안내 위치가 없습니다.`);
    return html.replace('<!-- SPEEDRUN_RULES -->',speedrunRules).replace('<!-- SPEEDRUN_TIMING_HELP -->',speedrunTimingHelp);
  }));
  const pages=recordPages(snapshot?JSON.parse(snapshot.content).records:[],sourcePages[0]);
  pages.set('submit.html',sourcePages[1]);

  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await Promise.all(files.map(file => copyFile(file.source, join(output, file.name))));
  await writeFile(join(output,'record-bootstrap.js'),`globalThis.NOWLOADING_LIVE_VERSION=${JSON.stringify(snapshot?.version || null)};\n`);
  files.push({name:'record-bootstrap.js'});
  if(snapshot){
    await mkdir(join(output,'record-snapshots'),{recursive:true});
    await writeFile(join(output,snapshot.version.path),snapshot.content);
    await writeFile(join(output,'record-version.json'),JSON.stringify(snapshot.version)+'\n');
    files.push({name:snapshot.version.path},{name:'record-version.json'});
  }
  for(const [name,content] of pages){
    await mkdir(dirname(join(output,name)),{recursive:true});
    await writeFile(join(output,name),content);
    if(!files.some(file=>file.name===name))files.push({name});
  }
  return files.map(file => file.name);
}

const entry = process.argv[1] ? await realpath(resolve(process.argv[1])).catch(() => null) : null;
if (entry && import.meta.url === pathToFileURL(entry).href) {
  const files = await build();
  console.log(`Cloudflare Pages: ${files.length} public files copied to dist/`);
}
