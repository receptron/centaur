// Fails when the help skill's map leaves out a skill under skills/, or a row does not name exactly one existing skill.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const HELP = "skills/help/SKILL.md";
const MAP_HEADING = "## Skill map";
const SKILL_TOKEN = /`\/(?:centaur:)?([a-z0-9-]+)(?: [^`]*)?`/g;

const shipped = readdirSync("skills").filter((name) => statSync(path.join("skills", name)).isDirectory());

// The map is the first table after the heading: contiguous `|` lines, minus the header and separator rows.
const mapTableRows = (text) => {
  const lines = text.split("\n");
  const headingIndex = lines.findIndex((line) => line.trim() === MAP_HEADING);
  if (headingIndex < 0) return null;
  const tableStart = lines.findIndex((line, index) => index > headingIndex && line.startsWith("|"));
  if (tableStart < 0) return null;
  const tableEnd = lines.findIndex((line, index) => index > tableStart && !line.startsWith("|"));
  return lines.slice(tableStart + 2, tableEnd < 0 ? lines.length : tableEnd);
};

const skillCell = (row) => row.split("|").slice(1, -1).at(-1) ?? "";

const rows = mapTableRows(readFileSync(HELP, "utf8"));
if (rows === null || rows.length === 0) {
  console.error(`${HELP}: no table under "${MAP_HEADING}"`);
  process.exit(1);
}

const problems = [];
const named = rows.flatMap((row) => {
  const names = [...skillCell(row).matchAll(SKILL_TOKEN)].map((match) => match[1]);
  if (names.length !== 1) problems.push(`row does not name exactly one skill: ${row}`);
  return names;
});
named
  .filter((name, index) => named.indexOf(name) !== index)
  .forEach((name) => problems.push(`has more than one row for /${name}`));
named.filter((name) => !shipped.includes(name)).forEach((name) => problems.push(`names /${name}, which is not under skills/`));
shipped.filter((name) => !named.includes(name)).forEach((name) => problems.push(`has no row for /${name}`));

problems.forEach((problem) => console.error(`${HELP}: skill map ${problem}`));
if (problems.length > 0) process.exit(1);
console.log(`${HELP}: skill map has one row per skill for all ${shipped.length} skills`);
