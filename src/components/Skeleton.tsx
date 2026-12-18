import type { ReactNode } from "react";
import { RefreshButton } from "./RefreshButton";

// Placeholders that take exactly the room of what they stand for, so a page
// does not move when its data arrives (see styles/workbench/skeleton.css).
// A page skeleton keeps its real chrome (tabs, titles, labels) and the same
// wrapping elements as the content; only the data becomes bars. The bars
// are hidden from screen readers, which hear the loading label instead.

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
    <div aria-busy="true" className={className}>
      <span className="visually-hidden" role="status">
        {label}
      </span>
      {children}
    </div>
  );
}

/**
 * One line of text (`inline` for a run inside a line), sized by the font of
 * the element it sits in: put it where the real text goes. The bar sits in
 * a line box of that font, so it is exactly one text line tall.
 */
export function SkeletonBar({
  width,
  inline = false,
  className = "",
}: {
  width: string;
  inline?: boolean;
  className?: string;
}) {
  // The wrapper holds the line box, even as a flex item, where a bare
  // inline-block would be blockified and lose the line height.
  return (
    <span className={`${inline ? "" : "skeleton-line"} ${className}`}>
      <span
        aria-hidden="true"
        className="skeleton skeleton-inline"
        style={{ width }}
      />
    </span>
  );
}

/**
 * A real control (`className` of a button, badge, avatar...) drawn as a
 * placeholder: the same box, without ink. `text` sizes it like its content.
 */
export function SkeletonBox({
  className,
  text = "\u00a0",
  width,
}: {
  className: string;
  text?: ReactNode;
  width?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`${className} skeleton-box`}
      style={width ? { width } : undefined}
    >
      <span className="skeleton-ink">{text}</span>
    </span>
  );
}

/** A form field drawn as a placeholder: the real input, or textarea. */
export function SkeletonField({
  className = "form-control",
  rows,
}: {
  className?: string;
  rows?: number;
}) {
  const props = {
    "aria-hidden": true,
    className: `${className} skeleton skeleton-field`,
    disabled: true,
    tabIndex: -1,
  };
  return rows ? <textarea rows={rows} {...props} /> : <input {...props} />;
}

/** Text lines of varied width: a paragraph, an empty state, a diff. */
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
    <SkeletonStatus className={`w-100 ${className ?? ""}`} label={label}>
      {Array.from({ length: lines }, (_, index) => (
        <SkeletonBar key={index} width={barWidth(index, 95)} />
      ))}
    </SkeletonStatus>
  );
}

/** Rows laid out like the dashboard rows: title, meta, footer, status, date. */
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
              <span className="review-row-title">
                <SkeletonBar width={barWidth(index, 70)} />
              </span>
              <div className="review-row-meta">
                <SkeletonBox className="review-repo-badge" text="project" />
                <SkeletonBox
                  className="badge review-meta-badge"
                  text="branch-name"
                />
              </div>
              <div className="review-row-footer">
                <SkeletonBar inline width="280px" />
              </div>
            </div>
            <div className="review-row-side">
              <SkeletonBox
                className="badge review-status-badge"
                text="IN REVIEW"
              />
              <span className="review-row-updated">
                <SkeletonBar inline width="110px" />
              </span>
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
          {column === columns - 1 ? (
            <div className="d-flex justify-content-end">
              <SkeletonBox className="btn btn-sm" width="72px" />
            </div>
          ) : (
            <SkeletonBar inline width={barWidth(row + column, 85)} />
          )}
        </td>
      ))}
    </tr>
  ));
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
      <div className="card-header d-flex flex-wrap align-items-center justify-content-between gap-3">
        <h3 className="card-title">{title}</h3>
        <RefreshButton loading onClick={() => undefined} />
      </div>
      <SkeletonStatus className="card-body" label={label}>
        {Array.from({ length: fields }, (_, index) => (
          <div className="mb-3" key={index}>
            <span className="form-label d-block">
              <SkeletonBar inline width={barWidth(index, 30)} />
            </span>
            <SkeletonField />
          </div>
        ))}
        <SkeletonBox className="btn btn-primary" width="96px" />
      </SkeletonStatus>
    </div>
  );
}
