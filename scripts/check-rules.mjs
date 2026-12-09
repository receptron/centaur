// Fails when a shipped rule, skill or doc names one person's setup, or when the package-manager
// module lost a placeholder that setup substitutes.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { isGeneratedSkill } from "./lib/vendor.mjs";

const ROOTS = ["rules", "skills"];
const PERSONAL = /\b(isamu|mulmoterminal|mulmoclaude|TNE_CHORE_MERGE)\b|~\/ss\//i;
const PM_PLACEHOLDERS = ["{{PM}}", "{{PM_ADD}}", "{{PM_REMOVE}}", "{{PM_PUBLISH}}"];

const filesUnder = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? filesUnder(full) : full.endsWith(".md") ? [full] : [];
  });

// A skill copied from upstream by scripts/sync-*.mjs carries upstream's own links; its sync check guards it.
const personalHits = ROOTS.flatMap(filesUnder)
  .filter((file) => !isGeneratedSkill(file, readFileSync(file, "utf8")))
  .flatMap((file) =>
    readFileSync(file, "utf8")
      .split("\n")
      .flatMap((line, index) => (PERSONAL.test(line) ? [`${file}:${index + 1}: ${line.trim()}`] : [])),
  );

const pmText = readFileSync("rules/package-manager.md", "utf8");
const missingPlaceholders = PM_PLACEHOLDERS.filter((token) => !pmText.includes(token));

personalHits.forEach((hit) => console.error(`personal reference: ${hit}`));
missingPlaceholders.forEach((token) => console.error(`rules/package-manager.md lost ${token}`));
if (personalHits.length > 0 || missingPlaceholders.length > 0) process.exit(1);
console.log("rules and skills: no personal references; package-manager placeholders present");
