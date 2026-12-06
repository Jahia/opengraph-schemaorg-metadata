import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = "https://raw.githubusercontent.com/Jahia/jahia-dev/v1.0.0/oxlintrc.json";
const sha256 = "4837fb22a15585c34ede4c957e72defc706b3d90fcfac422f8aadd6793a1ff19";
const dir = join(tmpdir(), "jahia-dev");
const cache = join(dir, `${sha256}.json`);

const hash = (text: string) => createHash("sha256").update(text).digest("hex");

async function load() {
  try {
    const cached = await readFile(cache, "utf8");
    if (hash(cached) === sha256) return JSON.parse(cached);
  } catch {}
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const text = await response.text();
  if (hash(text) !== sha256) throw new Error(`${url}: sha256 ${hash(text)}, expected ${sha256}`);
  await mkdir(dir, { recursive: true });
  await writeFile(cache, text);
  return JSON.parse(text);
}

// The rules of the former .eslintrc.json that oxlint has. oxlint has no react/boolean-prop-naming, and lints no JSON.
export default {
  extends: [await load()],
  ignorePatterns: [
    "tests/**",
    "src/main/resources/javascript/**",
    ".__mf__temp/**",
    "src/javascript/graphql-env.d.ts",
  ],
  rules: {
    "no-shadow": "error",
  },
};
