// Run with: npx tsx src/pages/snippet/snippet-links.check.ts
import assert from "node:assert/strict";
import { snippetFileLink } from "./snippet-links";

const rule = (regex: string, linkTemplate: string, enabled = true) => ({
  id: regex,
  label: null,
  regex,
  linkTemplate,
  enabled,
  createdAt: "",
  updatedAt: "",
});
const scm = rule(
  "^(?<PROJECT>[^/]+/[^/]+?)(?:\\.git)?/?$",
  "http://scm.6wind.com/${PROJECT}/tree/${PATH}?id=${REF}#n${LINE}",
);

const link = snippetFileLink(
  [rule("^nope$", "x"), scm],
  "framework/make-pkg.git",
);
assert.ok(link);
assert.equal(
  link("new", "src/a b.c", 12, "abc123"),
  "http://scm.6wind.com/framework/make-pkg/tree/src/a%20b.c?id=abc123#n12",
);
assert.equal(
  link("old", "src/a.c", 3, "abc123"),
  "http://scm.6wind.com/framework/make-pkg/tree/src/a.c?id=abc123^#n3",
);
assert.equal(
  link("new", "a.c", null, null),
  "http://scm.6wind.com/framework/make-pkg/tree/a.c?id=master#n",
);
assert.equal(snippetFileLink([scm], null), null);
assert.equal(
  snippetFileLink([{ ...scm, enabled: false }], "framework/make-pkg"),
  null,
);
assert.equal(
  snippetFileLink([rule("(", "x"), scm], "a/b")?.("new", "f", 1, null),
  "http://scm.6wind.com/a/b/tree/f?id=master#n1",
);
console.log("snippet-links ok");
