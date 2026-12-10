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
  "leaderboard.js",
  "spoiler.js",
  "page-transition.js",
  "favicon.svg",
  "profile-placeholder.svg",
  "badge-partner.svg",
  "badge-challenger.svg",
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

// 첫 기록이 등록되면 OCI 발행 서버가 만드는 파일입니다.
try {
  await copyFile(new URL("data.js", root), new URL("data.js", output));
  files.push("data.js");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

console.log(`Cloudflare Pages: ${files.length} public files copied to dist/`);
