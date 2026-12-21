import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  chmodSync,
  utimesSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const dir = "portal-out/card-kit";
mkdirSync(dir, { recursive: true });
const files = {
  "hugh-cards.html": readFileSync("portal-out/hugh-cards.html"),
  "game-cards-en.pdf": readFileSync("public/print/game-cards-en.pdf"),
  "game-cards-zh.pdf": readFileSync("public/print/game-cards-zh.pdf"),
  "START.txt": readFileSync("portal/cards-start.txt"),
};
for (const [file, body] of Object.entries(files)) {
  const path = dir + "/" + file;
  writeFileSync(path, body);
  chmodSync(path, 0o644);
  utimesSync(path, 946684800, 946684800);
}
const archive = "hugh-game-cards.zip";
const zip = execFileSync(
  "zip",
  ["-X", "-q", "-9", "-", ...Object.keys(files).sort()],
  { cwd: dir, env: { ...process.env, TZ: "UTC" } },
);
writeFileSync("portal-out/" + archive, zip);
writeFileSync(
  "portal-out/card-checksums.txt",
  createHash("sha256").update(zip).digest("hex") + "  " + archive + "\n",
);
console.log(archive, zip.length, "bytes");
