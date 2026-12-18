import type { CommitLogLinkRule } from "../../types/api";

/** Where a line of a snippet file opens; `line` null for the whole file. */
export type SnippetFileLink = (
  side: "old" | "new",
  path: string,
  line: number | null,
  commitHash: string | null,
) => string | null;

/** A path in a URL keeps its slashes readable. */
const encodePath = (path: string) =>
  encodeURIComponent(path).replace(/%2F/g, "/");

/**
 * The first enabled rule whose regex matches the repository turns its
 * template into links: `${PATH}`, `${LINE}`, `${COMMIT_HASH}`, `${REF}` (the
 * commit, its parent on the old side, master without a hash) and the regex's
 * named groups.
 */
export function snippetFileLink(
  rules: CommitLogLinkRule[],
  repository: string | null,
): SnippetFileLink | null {
  if (!repository) {
    return null;
  }
  for (const rule of rules) {
    if (!rule.enabled) {
      continue;
    }
    let match: RegExpMatchArray | null;
    try {
      match = repository.match(new RegExp(rule.regex));
    } catch {
      continue;
    }
    if (!match) {
      continue;
    }
    const groups = match.groups ?? {};
    return (side, path, line, commitHash) => {
      const values: Record<string, string> = {
        ...groups,
        PATH: encodePath(path),
        LINE: line === null ? "" : String(line),
        COMMIT_HASH: commitHash ?? "",
        REF: commitHash
          ? side === "old"
            ? `${commitHash}^`
            : commitHash
          : "master",
      };
      return rule.linkTemplate.replace(
        /\$\{(\w+)\}/g,
        (token, name: string) => values[name] ?? token,
      );
    };
  }
  return null;
}
