import type { ReactNode } from "react";

// Placeholders shaped like the content they stand for, so a page keeps its
// layout while it loads (no jump, no false "nothing here" empty state). A
// page skeleton keeps its real chrome (tabs, titles, labels) and only puts
// bars where the data goes; the bars are hidden from screen readers, which
// hear the loading label instead.

/** Width of the nth bar: varied so rows don't read as one solid block. */
export const barWidth = (index: number, widest: number) =>
  `${widest - ((index * 17) % 35)}%`;

/** A busy region announcing `label`; its real chrome stays readable. */
export function SkeletonStatus({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div aria-busy="true" className={`w-100 ${className ?? ""}`}>
      <span className="visually-hidden" role="status">
        {label}
      </span>
      {children}
    </div>
  );
}

type BarKind =
  "line" | "title" | "pill" | "btn" | "input" | "avatar" | "inline";

/** One placeholder bar, `width` as any CSS length. */
export function SkeletonBar({
  width,
  kind = "line",
  className = "",
}: {
  width: string;
  kind?: BarKind;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton skeleton-${kind} ${className}`}
      style={{ width }}
    />
  );
}

/** Text lines of varied width: a paragraph, an empty table, a diff. */
export function SkeletonLines({
  label,
  lines = 3,
  className,
}: {
  label: string;
  lines?: number;
  className?: string;
}) {
  return (
    <SkeletonStatus className={className} label={label}>
      {Array.from({ length: lines }, (_, index) => (
        <SkeletonBar key={index} width={barWidth(index, 95)} />
      ))}
    </SkeletonStatus>
  );
}

/** Rows laid out like the dashboard rows: title, meta, status, date. */
export function SkeletonListRows({
  label,
  rows = 5,
}: {
  label: string;
  rows?: number;
}) {
  return (
    <SkeletonStatus className="list-group list-group-flush" label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <div className="list-group-item review-list-item" key={index}>
          <div className="review-row">
            <div className="review-row-main">
              <SkeletonBar kind="title" width={barWidth(index, 70)} />
              <SkeletonBar width={barWidth(index + 1, 50)} />
              <SkeletonBar className="mb-0" width="25%" />
            </div>
            <div className="review-row-side">
              <SkeletonBar kind="pill" width="72px" />
              <SkeletonBar className="mb-0" width="75%" />
            </div>
          </div>
        </div>
      ))}
    </SkeletonStatus>
  );
}

/** Body rows for a table whose header is already real: one bar per cell. */
export function SkeletonTableRows({
  label,
  columns,
  rows = 4,
}: {
  label: string;
  columns: number;
  rows?: number;
}) {
  return Array.from({ length: rows }, (_, row) => (
    <tr aria-busy="true" key={row}>
      {Array.from({ length: columns }, (_, column) => (
        <td key={column}>
          {row === 0 && column === 0 ? (
            <span className="visually-hidden" role="status">
              {label}
            </span>
          ) : null}
          <SkeletonBar
            className={`my-1 ${column === columns - 1 ? "ms-auto" : ""}`}
            width={barWidth(row + column, 85)}
          />
        </td>
      ))}
    </tr>
  ));
}

/** A diff file card: path and counters in the header, code lines below. */
export function SkeletonDiffFile({ lines }: { lines: number }) {
  return (
    <div className="card mb-3">
      <div className="card-header py-2 d-flex align-items-center gap-2 diff-file-header">
        <i aria-hidden="true" className="bi bi-chevron-down" />
        <SkeletonBar kind="inline" width="35%" />
        <SkeletonBar kind="pill" width="32px" />
        <SkeletonBar kind="pill" width="32px" />
      </div>
      <div className="card-body py-2">
        {Array.from({ length: lines }, (_, index) => (
          <SkeletonBar key={index} width={barWidth(index * 3, 85)} />
        ))}
      </div>
    </div>
  );
}

/** A settings card: its real title, then label and field placeholders. */
export function SkeletonFormCard({
  title,
  label,
  fields = 2,
}: {
  title: string;
  label: string;
  fields?: number;
}) {
  return (
    <div className="card card-outline h-100">
      <div className="card-header">
        <h3 className="card-title">{title}</h3>
      </div>
      <SkeletonStatus className="card-body" label={label}>
        {Array.from({ length: fields }, (_, index) => (
          <div className="mb-3" key={index}>
            <SkeletonBar width={barWidth(index, 30)} />
            <SkeletonBar kind="input" width="100%" />
          </div>
        ))}
        <SkeletonBar kind="btn" width="96px" />
      </SkeletonStatus>
    </div>
  );
}
