import { useRef, useState } from "react";
import { MdErrorOutline, MdVerified } from "react-icons/md";
import Button from "../../common/Button/Button";
import { submitVerificationDoc } from "../../../services/verificationService";
import { LOAD_STATUS } from "../../../constants/loadStatus";
import {
  MAX_VERIFICATION_MB,
  VERIFICATION_DOCS,
  VERIFICATION_LABEL,
  VERIFICATION_STATUS,
  VERIFICATION_TYPES,
} from "../../../constants/verification";
import { describeVerificationDoc, isAccountVerified } from "../../../utils/verification";
import { validateVerificationFile } from "../../../utils/validators";
import styles from "./VerificationCard.module.css";

function StatusPill({ status }) {
  return <span className={`${styles.pill} ${styles[status] ?? ""}`}>{VERIFICATION_LABEL[status]}</span>;
}

// One document: what it is, where it stands, and a button to upload or replace it.
function DocumentRow({ doc, entry }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const { status, detail, canUpload } = describeVerificationDoc(entry);
  const detailId = `verify-${doc.key}-detail`;

  const handlePick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // so picking the same file again still counts
    if (!file) return;
    const problem = validateVerificationFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setUploading(true);
    try {
      await submitVerificationDoc(doc.key, file, entry?.path);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <li className={styles.row}>
      <div className={styles.rowText}>
        <p className={styles.docName}>{doc.label}</p>
        <p id={detailId} className={status === VERIFICATION_STATUS.REJECTED ? styles.warn : styles.detail}>
          {detail}
        </p>
        {status === VERIFICATION_STATUS.NONE && <p className={styles.detail}>{doc.hint}</p>}
        {entry?.fileName && status !== VERIFICATION_STATUS.VERIFIED && (
          <p className={styles.fileName}>Sent: {entry.fileName}</p>
        )}
        {error && (
          <p className={styles.error} role="alert">
            <MdErrorOutline size={16} aria-hidden="true" />
            {error}
          </p>
        )}
      </div>
      <div className={styles.rowSide}>
        <StatusPill status={status} />
        {canUpload && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept={VERIFICATION_TYPES.join(",")}
              className={styles.fileInput}
              onChange={handlePick}
              tabIndex={-1}
              aria-hidden="true"
            />
            <Button
              variant="secondary"
              loading={uploading}
              onClick={() => inputRef.current?.click()}
              aria-label={`${status === VERIFICATION_STATUS.NONE ? "Upload" : "Replace"} ${doc.label}`}
              aria-describedby={detailId}
            >
              {status === VERIFICATION_STATUS.NONE ? "Upload" : "Replace"}
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

// Account verification: a government ID and a driver's license, each reviewed by an admin.
// record/status/error come from useVerification (the page also uses them for its menu).
export default function VerificationCard({ record, status, error }) {
  const verified = isAccountVerified(record);

  let body;
  if (status === LOAD_STATUS.LOADING) {
    body = <p className={styles.detail}>Loading your documents…</p>;
  } else if (status === LOAD_STATUS.ERROR) {
    body = (
      <p className={styles.error} role="alert">
        <MdErrorOutline size={16} aria-hidden="true" />
        {error}
      </p>
    );
  } else {
    body = (
      <ul className={styles.list}>
        {VERIFICATION_DOCS.map((doc) => (
          <DocumentRow key={doc.key} doc={doc} entry={record[doc.key]} />
        ))}
      </ul>
    );
  }

  return (
    <>
      <p className={styles.intro}>
        {verified ? (
          <span className={styles.verifiedNote}>
            <MdVerified size={18} aria-hidden="true" /> Your account is verified.
          </span>
        ) : (
          "Verify your identity and driver's license so owners know who they're renting to."
        )}
      </p>
      {body}
      <p className={styles.footnote}>
        JPG, PNG, WebP or PDF, up to {MAX_VERIFICATION_MB} MB. Only you and the CaRent team can see
        these files.
      </p>
    </>
  );
}
