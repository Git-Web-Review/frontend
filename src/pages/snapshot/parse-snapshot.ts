import type { ReviewDiffFile } from "../../types/api";

/** One commit of a snapshot: what precedes its diff, then its files. */
export type SnapshotCommit = {
  hash: string | null;
  /** The first line of its message, `null` for a bare diff. */
  subject: string | null;
  header: string;
  files: ReviewDiffFile[];
};

/** A commit of `git show` / `git log -p`, or a mail of `git format-patch`. */
const commitStart = /^(?=commit [0-9a-f]{7,40}\b|From [0-9a-f]{40} )/m;

/** Where the diff of a commit starts: a git diff or a plain `diff -u`. */
const diffStart = /^(?:diff --git |--- .*\n\+\+\+ )/m;

/** The `-- ` signature line `git format-patch` ends a mail with. */
const mailSignature = /\n-- \n[^\n]*\s*$/;

/** The path of a `--- a/x` / `+++ b/x` line, without its prefix and date. */
const plainDiffPath = (line: string | undefined) =>
  line
    ?.slice(4)
    .split("\t")[0]
    ?.replace(/^[ab]\//, "") ?? null;

const parseFile = (patch: string): ReviewDiffFile => {
  const lines = patch.split("\n");
  const gitHeader = lines[0]?.match(/^diff --git a\/(.+) b\/(.+)$/);
  const oldLine = plainDiffPath(lines.find((line) => line.startsWith("--- ")));
  const newLine = plainDiffPath(lines.find((line) => line.startsWith("+++ ")));
  let path = gitHeader?.[2] ?? (newLine !== "/dev/null" ? newLine : oldLine);
  let oldPath: string | null = null;
  let status = "MODIFIED";
  if (oldLine === "/dev/null") {
    status = "ADDED";
  } else if (newLine === "/dev/null") {
    status = "DELETED";
  }

  let additions = 0;
  let deletions = 0;
  let inHunk = false;
  for (const line of lines) {
    if (line.startsWith("@@")) {
      inHunk = true;
    } else if (!inHunk && line.startsWith("rename from ")) {
      oldPath = line.slice("rename from ".length);
      status = "RENAMED";
    } else if (!inHunk && line.startsWith("rename to ")) {
      path = line.slice("rename to ".length);
      status = "RENAMED";
    } else if (inHunk && line.startsWith("+")) {
      additions += 1;
    } else if (inHunk && line.startsWith("-")) {
      deletions += 1;
    }
  }

  return {
    path: path ?? "unknown",
    oldPath,
    status,
    additions,
    deletions,
    patch,
  };
};

/**
 * The first line of a commit message: a mail's `Subject:` without its
 * `[PATCH]` tag, else the first indented line `git show` prints.
 */
const subjectOf = (header: string) =>
  header.match(/^Subject: (?:\[[^\]]*\] *)?(.+)$/m)?.[1]?.trim() ??
  header.match(/^ {4}(\S.*)$/m)?.[1]?.trim() ??
  null;

const parseCommit = (text: string): SnapshotCommit => {
  const hash = text.match(/^(?:commit|From) ([0-9a-f]{7,40})\b/)?.[1] ?? null;
  const start = text.search(diffStart);
  if (start === -1) {
    const header = text.trim();
    return { hash, subject: subjectOf(header), header, files: [] };
  }

  const diff = text.slice(start).replace(mailSignature, "\n");
  const fileStart = /^diff --git /m.test(diff)
    ? /^(?=diff --git )/m
    : /^(?=--- .*\n\+\+\+ )/m;
  const header = text.slice(0, start).trim();
  return {
    hash,
    subject: subjectOf(header),
    header,
    files: diff
      .split(fileStart)
      .map((section) => section.trimEnd())
      .filter(Boolean)
      .map(parseFile),
  };
};

/**
 * The commits of pasted text: `git show`, `git log -p`, `git format-patch`
 * mails, or a bare diff.
 */
export const parseSnapshot = (text: string): SnapshotCommit[] =>
  text
    .replace(/\r\n/g, "\n")
    .split(commitStart)
    .filter((chunk) => chunk.trim())
    .map(parseCommit);

/** What a snapshot is called: its commit, its first commit, or its files. */
export const snapshotTitle = (commits: SnapshotCommit[]) => {
  const subject = commits.find((commit) => commit.subject)?.subject;
  if (subject) {
    return commits.length > 1 ? `${subject} (+${commits.length - 1})` : subject;
  }
  const paths = commits.flatMap((commit) => commit.files.map((f) => f.path));
  return paths.length > 1
    ? `${paths[0]} (+${paths.length - 1})`
    : (paths[0] ?? "Patch");
};
