import { copyFile, mkdir, rm } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const output = new URL("dist/", root);
const files = [
  "index.html",
  "submit.html",
  "status.html",
  "404.html",
  "index.css",
  "submit.css",
  "theme-95.css",
  "index.js",
  "submit.js",
  "submission.js",
  "speedrun-window.js",
  "badge-first-clear.svg",
  "badge-first-ending.svg",
  "badge-speedrun.svg",
  "badge-first-speedrun.svg",
  "leaderboard.js",
  "leaderboard-panels.js",
  "common-ui.js",
  "form-enhancements.js",
  "page-transition.js",
  "window-ui.js",
  "favicon.svg",
  "favicon-96x96.png",
  "favicon.ico",
  "og-image.png",
  "profile-placeholder.svg",
  "badge-partner.svg",
  "badge-challenger.svg",
  "badge-clear.svg",
  "badge-loading.svg",
  "badge-balloon.svg",
  "badge-ending.svg",
  "badge-proof-main.png",
  "badge-proof-loading.png",
  "badge-proof-ending.png",
  "medal-1.svg",
  "medal-2.svg",
  "medal-3.svg",
  "loading-time-example.png",
  "_headers",
  "robots.txt",
  "sitemap.xml",
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) {
  await copyFile(new URL(file, root), new URL(file, output));
}

// 운영 발행 서버가 생성하는 공개 기록과 반영 확인 파일입니다.
for (const file of ["data.js", "records.json"]) {
  try {
    await copyFile(new URL(file, root), new URL(file, output));
    files.push(file);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

console.log(`Cloudflare Pages: ${files.length} public files copied to dist/`);
