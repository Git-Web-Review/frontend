/// <reference types="node" />
// Run: node src/pages/snapshot/parse-snapshot.check.ts
import assert from "node:assert/strict";
import { parseSnapshot, snapshotTitle } from "./parse-snapshot.ts";

const gitShow = `commit ${"a".repeat(40)}
Author: A <a@x>

    fix: thing

diff --git a/src/x.ts b/src/x.ts
index 1111111..2222222 100644
--- a/src/x.ts
+++ b/src/x.ts
@@ -1,2 +1,2 @@
-old
+new
 same
diff --git a/y b/z
similarity index 90%
rename from y
rename to z
`;
const formatPatch = `From ${"b".repeat(40)} Mon Sep 17 00:00:00 2001
Subject: [PATCH] add file

---
 n | 1 +
 1 file changed

diff --git a/n b/n
new file mode 100644
--- /dev/null
+++ b/n
@@ -0,0 +1 @@
+hello
-- 
2.43.0
`;

const [show, mail] = parseSnapshot(gitShow + formatPatch);
assert.match(show!.header, /fix: thing/);
assert.equal(show!.subject, "fix: thing");
assert.equal(show!.hash, "a".repeat(40));
assert.equal(mail!.subject, "add file");
assert.equal(snapshotTitle([show!, mail!]), "fix: thing (+1)");
assert.deepEqual(
  show!.files.map((f) => [f.path, f.oldPath, f.status, f.additions, f.deletions]),
  [
    ["src/x.ts", null, "MODIFIED", 1, 1],
    ["z", "y", "RENAMED", 0, 0],
  ],
);
assert.match(mail!.header, /1 file changed/);
assert.equal(mail!.files[0]!.status, "ADDED");
assert.equal(mail!.files[0]!.additions, 1);
assert.doesNotMatch(mail!.files[0]!.patch, /2\.43/);

const [plain] = parseSnapshot(
  "--- a/p.c\t2024\n+++ b/p.c\t2024\n@@ -1 +1 @@\n-a\n+b\n--- q\n+++ q\n@@ -1 +1 @@\n-c\n+d\n",
);
assert.equal(plain!.header, "");
assert.deepEqual(plain!.files.map((f) => f.path), ["p.c", "q"]);
assert.equal(plain!.subject, null);
assert.equal(snapshotTitle([plain!]), "p.c (+1)");
console.log("parse-snapshot: ok");
