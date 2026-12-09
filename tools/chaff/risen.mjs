// Lists the chaff findings a branch added to the Markdown documents it changed: for each rule, the
// count on the branch against the count on the base, so findings already there are not blamed on it.
//   node tools/chaff/risen.mjs <base ref>
// Exit: 0 nothing risen, 1 a rule has more findings than on the base, 2 could not run.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { errorSummary, isGeneratedSkill, runMain, Stop, withTempDir } from "../../scripts/lib/vendor.mjs";

const MIN_NODE_MAJOR = 24;
const CANNOT_RUN = 2;
// One chaff run is a few seconds once cached; a first npx download can take longer, a hang never ends.
const CHAFF_TIMEOUT_MS = 180_000;
const DOC_PATTERN = /\.(md|mdx|markdown)$/;
const RULE_LINE = /^ {10,}([a-z0-9/-]+)$/;
const pin = JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "UPSTREAM.json"), "utf8"));
const CHAFF = ["-y", `${pin.package}@${pin.version}`];

const cannotRun = (reason) => {
  throw new Stop(`chaff not run: ${reason}`, CANNOT_RUN);
};

const git = (args) => {
  try {
    return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    return cannotRun(`git ${args.join(" ")} failed: ${errorSummary(error)}`);
  }
};

// One entry per added, modified or renamed document: where it is now, and where it was on the base.
const changedDocs = (base) =>
  git(["diff", "--name-status", "-M", "--diff-filter=AMR", `${base}...HEAD`])
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"))
    .map(([status, first, second]) => ({ head: second ?? first, base: status.startsWith("A") ? null : first }))
    .filter((doc) => DOC_PATTERN.test(doc.head))
    .filter((doc) => !isGeneratedSkill(doc.head, readFileSync(doc.head, "utf8")));

const baseText = (base, file) => {
  try {
    return execFileSync("git", ["show", `${base}:${file}`], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch {
    return null;
  }
};

// chaff exits 1 both for findings and for "checked nothing", so a run counts only when it printed
// the header line naming the file; one file per run guarantees that header even with no findings.
const runChaffOn = (cwd, file) => {
  const result = (() => {
    try {
      return { status: 0, stdout: execFileSync("npx", [...CHAFF, "--compact", file], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: CHAFF_TIMEOUT_MS }) };
    } catch (error) {
      return { status: error.status, stdout: typeof error.stdout === "string" ? error.stdout : "", error };
    }
  })();
  const checked = result.stdout.split("\n").some((line) => line.startsWith(`${file} `));
  if ((result.status === 0 || result.status === 1) && checked) return result.stdout.split("\n");
  return cannotRun(`npx ${CHAFF.join(" ")} did not check ${file}: ${result.error ? errorSummary(result.error) : "no report"}`);
};

const countByRule = (lines) =>
  lines.reduce((counts, line) => {
    const rule = RULE_LINE.exec(line)?.[1];
    return rule ? counts.set(rule, (counts.get(rule) ?? 0) + 1) : counts;
  }, new Map());

const addCounts = (maps) =>
  maps.reduce((total, counts) => {
    counts.forEach((count, rule) => total.set(rule, (total.get(rule) ?? 0) + count));
    return total;
  }, new Map());

// The base text is checked under the branch's path, so a rename does not change the genre.
const baseCounts = (base, docs) =>
  withTempDir("chaff-base-", (root) =>
    addCounts(
      docs.flatMap((doc) => {
        const text = doc.base === null ? null : baseText(base, doc.base);
        if (text === null) return [];
        mkdirSync(path.join(root, path.dirname(doc.head)), { recursive: true });
        writeFileSync(path.join(root, doc.head), text);
        return [countByRule(runChaffOn(root, doc.head))];
      }),
    ),
  );

const findingsOf = (lines, rules) =>
  lines.flatMap((line, index) => {
    const rule = RULE_LINE.exec(lines[index + 1] ?? "")?.[1];
    return rule && rules.includes(rule) ? [`${line.trim()}  [${rule}]`] : [];
  });

const report = (docs, before, headLines) => {
  const after = countByRule(headLines);
  const risen = [...after].filter(([rule, count]) => count > (before.get(rule) ?? 0)).map(([rule]) => rule);
  console.log(`chaff ${pin.version} on ${docs.length} changed document(s): ${docs.map((doc) => doc.head).join(", ")}`);
  risen.forEach((rule) => console.log(`risen: ${rule} ${before.get(rule) ?? 0} -> ${after.get(rule)}`));
  findingsOf(headLines, risen).forEach((line) => console.log(`  ${line}`));
  if (risen.length === 0) console.log("no rule has more findings than on the base");
  process.exitCode = risen.length === 0 ? 0 : 1;
};

const main = () => {
  const base = process.argv[2];
  if (!base) cannotRun("usage: node tools/chaff/risen.mjs <base ref>");
  const major = Number(process.versions.node.split(".")[0]);
  if (major < MIN_NODE_MAJOR) cannotRun(`chaff needs Node ${MIN_NODE_MAJOR}+, this is ${process.versions.node}`);
  process.chdir(git(["rev-parse", "--show-toplevel"]).trim());
  const docs = changedDocs(base);
  if (docs.length === 0) return console.log("no changed Markdown documents");
  const before = baseCounts(base, docs);
  report(docs, before, docs.flatMap((doc) => runChaffOn(".", doc.head)));
};

runMain("risen", main);
