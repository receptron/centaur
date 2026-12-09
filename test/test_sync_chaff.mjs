import assert from "node:assert/strict";
import { test } from "node:test";
import { pinCalls } from "../scripts/sync-chaff.mjs";
import { errorSummary, Stop } from "../scripts/lib/vendor.mjs";

const pin = { package: "chaffjs", version: "1.0.0" };
const rewrite = pinCalls(pin);

test("pins every package-spec form", () => {
  const cases = [
    ["npx chaffjs --genre x a.md", "npx -y chaffjs@1.0.0 --genre x a.md"],
    ["npx -y chaffjs rules", "npx -y chaffjs@1.0.0 rules"],
    ["npx --yes chaffjs rules", "npx -y chaffjs@1.0.0 rules"],
    ["`npx chaffjs`", "`npx -y chaffjs@1.0.0`"],
    ["npx -p chaffjs -p @anthropic-ai/sdk chaffjs test", "npx -p chaffjs@1.0.0 -p @anthropic-ai/sdk chaffjs test"],
    ["npx --package chaffjs chaffjs test", "npx --package chaffjs@1.0.0 chaffjs test"],
    ["npx --package=chaffjs chaffjs test", "npx --package=chaffjs@1.0.0 chaffjs test"],
    ["npx chaffjs@latest rules", "npx -y chaffjs@1.0.0 rules"],
    ["npx -y chaffjs@^1 rules", "npx -y chaffjs@1.0.0 rules"],
    ["npx -p chaffjs@next chaffjs test", "npx -p chaffjs@1.0.0 chaffjs test"],
    ["npx --package=chaffjs@0.9.0 chaffjs test", "npx --package=chaffjs@1.0.0 chaffjs test"],
    ["`npx chaffjs@latest`", "`npx -y chaffjs@1.0.0`"],
  ];
  cases.forEach(([input, expected]) => assert.equal(rewrite(input), expected));
});

test("leaves prose and already pinned calls alone", () => {
  ["chaffjs is a linter", "npx -y chaffjs@1.0.0 rules", "the chaffjs/grade module", "npx chaffjs-other x"].forEach((text) =>
    assert.equal(rewrite(text), text),
  );
});

test("refuses an unpinned call it cannot rewrite", () => {
  ["ok\nnpx --quiet chaffjs rules", "ok\nnpx --quiet chaffjs@latest rules"].forEach((text) =>
    assert.throws(() => rewrite(text), (error) => error instanceof Stop && /body line 2/.test(error.message)),
  );
});

test("errorSummary skips warnings and prefers the error line", () => {
  const error = {
    status: 1,
    stderr: "(node:1) Warning: The 'NO_COLOR' env is ignored\nnpm warn something\nnpm error code EPERM\nnpm error path /x",
  };
  assert.equal(errorSummary(error), "npm error code EPERM (exit 1)");
  assert.equal(errorSummary({ message: "spawn tar ENOENT" }), "spawn tar ENOENT");
  assert.equal(errorSummary({ status: 2, stderr: "" }), "no output (exit 2)");
});
