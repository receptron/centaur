// Shared by the scripts that copy an upstream tool into this plugin (scripts/sync-*.mjs).
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export const failer = (tag) => (message) => {
  console.error(`${tag}: ${message}`);
  process.exit(1);
};

export const replaceCounted = (fail, text, from, to, expected, where) => {
  const count = text.split(from).length - 1;
  if (count !== expected) fail(`${where}: expected ${expected} of ${JSON.stringify(from)}, found ${count}`);
  return text.split(from).join(to);
};

// Sets the frontmatter `name:` (centaur's convention) and puts the generated notice above the body.
export const withNameAndNotice = (fail, text, name, notice, rewriteBody) => {
  const lines = text.split("\n");
  if (lines[0] !== "---") fail(`skills/${name}: no frontmatter`);
  const end = lines.indexOf("---", 1);
  const frontmatter = lines.slice(1, end).filter((line) => !line.startsWith("name:"));
  const body = rewriteBody(lines.slice(end + 1).join("\n"));
  return ["---", `name: ${name}`, ...frontmatter, "---", notice, body].join("\n");
};

export const exists = (file) => statSync(file, { throwIfNoEntry: false }) !== undefined;

export const filesUnder = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? filesUnder(full) : [full];
  });

const relativeFiles = (root, dirs) =>
  dirs
    .map((dir) => path.join(root, dir))
    .filter(exists)
    .flatMap(filesUnder)
    .map((file) => path.relative(root, file));

// Compares the files under `expectedDirs` in expectedRoot with those under `actualDirs` in the cwd.
export const treeDifferences = (expectedRoot, expectedDirs, actualDirs) => {
  const expected = relativeFiles(expectedRoot, expectedDirs);
  const actual = relativeFiles(".", actualDirs);
  const extra = actual.filter((file) => !expected.includes(file)).map((file) => `not upstream: ${file}`);
  const changed = expected.flatMap((file) => {
    if (!exists(file)) return [`missing: ${file}`];
    return readFileSync(file).equals(readFileSync(path.join(expectedRoot, file))) ? [] : [`differs: ${file}`];
  });
  return [...extra, ...changed];
};
