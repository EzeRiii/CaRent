import { MdChevronLeft, MdChevronRight } from "react-icons/md";
import { GAP, pageNumbers } from "../../../utils/pagination";
import styles from "./Pagination.module.css";

// Previous, page numbers and Next. Hidden when everything fits on one page.
//   page, pageCount  1-based
//   onChange(page)   called with the page to show
//   label            what the pages are of, for screen readers ("Car results")
export default function Pagination({ page, pageCount, onChange, label = "Pages" }) {
  if (pageCount <= 1) return null;

  return (
    <nav className={styles.pagination} aria-label={`${label}, pages`}>
      <button
        type="button"
        className={`${styles.button} ${styles.step}`}
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        aria-label="Previous page"
      >
        <MdChevronLeft size={20} aria-hidden="true" />
        <span className={styles.stepText}>Previous</span>
      </button>

      <ol className={styles.pages}>
        {pageNumbers(page, pageCount).map((n, i) =>
          n === GAP ? (
            <li key={`gap-${i}`} className={styles.gap} aria-hidden="true">
              {GAP}
            </li>
          ) : (
            <li key={n}>
              <button
                type="button"
                className={`${styles.button} ${n === page ? styles.current : ""}`}
                onClick={() => onChange(n)}
                aria-current={n === page ? "page" : undefined}
                aria-label={`Page ${n}`}
              >
                {n}
              </button>
            </li>
          ),
        )}
      </ol>

      {/* Phones show "2 / 5" instead of the whole row of numbers */}
      <span className={styles.compact} aria-hidden="true">
        {page} / {pageCount}
      </span>

      <button
        type="button"
        className={`${styles.button} ${styles.step}`}
        onClick={() => onChange(page + 1)}
        disabled={page === pageCount}
        aria-label="Next page"
      >
        <span className={styles.stepText}>Next</span>
        <MdChevronRight size={20} aria-hidden="true" />
      </button>
    </nav>
  );
}
