// Fails when the help skill's map leaves out a skill under skills/, or names one that does not exist.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const HELP = "skills/help/SKILL.md";
const MAP_HEADING = "## Skill map";

const shipped = readdirSync("skills").filter((name) => statSync(path.join("skills", name)).isDirectory());

const helpText = readFileSync(HELP, "utf8");
const mapStart = helpText.indexOf(MAP_HEADING);
if (mapStart < 0) {
  console.error(`${HELP}: no "${MAP_HEADING}" section`);
  process.exit(1);
}
const mapRows = helpText
  .slice(mapStart)
  .split("\n")
  .filter((line) => line.startsWith("|") && line.includes("`/"));
const named = mapRows.flatMap((row) => [...row.matchAll(/`\/(?:centaur:)?([a-z0-9-]+)/g)].map((match) => match[1]));

const missing = shipped.filter((name) => !named.includes(name));
const unknown = [...new Set(named)].filter((name) => !shipped.includes(name));

missing.forEach((name) => console.error(`${HELP}: skill map has no row for /${name}`));
unknown.forEach((name) => console.error(`${HELP}: skill map names /${name}, which is not under skills/`));
if (missing.length > 0 || unknown.length > 0) process.exit(1);
console.log(`${HELP}: skill map covers all ${shipped.length} skills and names no missing one`);
