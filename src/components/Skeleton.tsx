import type { ReactNode } from "react";

// Placeholders shaped like the content they stand for, so a page keeps its
// layout while it loads (no jump, no false "nothing here" empty state).

/** Width of the nth bar: varied so rows don't read as one solid block. */
const barWidth = (index: number, widest: number) =>
  `${widest - ((index * 17) % 35)}%`;

/** A screen-reader status around decorative bars. */
function SkeletonStatus({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div aria-busy="true" className={`w-100 ${className ?? ""}`} role="status">
      <span className="visually-hidden">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

/** Text lines of varied width: a paragraph, a table, a diff. */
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
        <span
          className="skeleton skeleton-line"
          key={index}
          style={{ width: barWidth(index, 95) }}
        />
      ))}
    </SkeletonStatus>
  );
}

/** Rows laid out like the dashboard review rows: title, meta, status, date. */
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
              <span
                className="skeleton skeleton-title"
                style={{ width: barWidth(index, 70) }}
              />
              <span
                className="skeleton skeleton-line"
                style={{ width: barWidth(index + 1, 50) }}
              />
              <span className="skeleton skeleton-line mb-0 w-25" />
            </div>
            <div className="review-row-side">
              <span className="skeleton skeleton-pill" />
              <span className="skeleton skeleton-line mb-0 w-75" />
            </div>
          </div>
        </div>
      ))}
    </SkeletonStatus>
  );
}

/** A page-level card: title, a meta line, then body text. */
export function SkeletonCard({
  label,
  lines = 6,
}: {
  label: string;
  lines?: number;
}) {
  return (
    <div className="card">
      <div className="card-header border-bottom-0 p-3 pb-0" aria-hidden="true">
        <span className="skeleton skeleton-title w-50" />
        <span className="skeleton skeleton-line mb-0 w-25" />
      </div>
      <SkeletonLines className="card-body" label={label} lines={lines} />
    </div>
  );
}
