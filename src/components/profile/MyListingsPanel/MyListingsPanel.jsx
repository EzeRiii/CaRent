import { useCallback, useState } from "react";
import MarkRentedDialog from "../../cars/MarkRentedDialog/MarkRentedDialog";
import MyListingCard from "../../cars/MyListingCard/MyListingCard";
import Button from "../../common/Button/Button";
import ConfirmDialog from "../../common/ConfirmDialog/ConfirmDialog";
import Spinner from "../../common/Spinner/Spinner";
import Toast from "../../common/Toast/Toast";
import { buildPath } from "../../../constants/routePaths";
import { LOAD_STATUS } from "../../../constants/loadStatus";
import styles from "./MyListingsPanel.module.css";

const DIALOG = { RENT: "rent", DELETE: "delete" };

// The owner's own listings, with edit, mark rented / available, and delete.
// Pass it everything useMyCars() returns: <MyListingsPanel {...useMyCars()} />
export default function MyListingsPanel({
  cars,
  status,
  error,
  retry,
  busyId,
  actionError,
  clearActionError,
  markRented,
  markAvailable,
  remove,
}) {
  // Which popup is open, and for which car: { type, car } or null
  const [dialog, setDialog] = useState(null);
  const closeDialog = useCallback(() => setDialog(null), []);

  const target = dialog?.car ?? null;
  const targetBusy = Boolean(target) && busyId === target.id;

  const handleRented = async (availableFrom) => {
    await markRented(target, availableFrom);
    setDialog(null); // if it failed, the toast explains why
  };
  const handleDelete = async () => {
    await remove(target);
    setDialog(null);
  };

  let content;
  if (status === LOAD_STATUS.LOADING) {
    content = <Spinner />;
  } else if (status === LOAD_STATUS.ERROR) {
    content = (
      <div className={styles.notice} role="alert">
        <h2 className={styles.noticeTitle}>Couldn&apos;t load your listings</h2>
        <p className={styles.noticeText}>{error}</p>
        <Button variant="secondary" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  } else {
    content = (
      <ul className={styles.list}>
        {cars.map((car) => (
          <li key={car.id}>
            <MyListingCard
              car={car}
              detailPath={buildPath.listing(car.id)}
              editPath={buildPath.editListing(car.id)}
              busy={busyId === car.id}
              onMarkRented={(c) => setDialog({ type: DIALOG.RENT, car: c })}
              onMarkAvailable={markAvailable}
              onDelete={(c) => setDialog({ type: DIALOG.DELETE, car: c })}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <>
      {content}

      <MarkRentedDialog
        open={dialog?.type === DIALOG.RENT}
        car={target}
        busy={targetBusy}
        onConfirm={handleRented}
        onCancel={closeDialog}
      />
      <ConfirmDialog
        open={dialog?.type === DIALOG.DELETE}
        title="Delete this listing?"
        message={target ? `"${target.model}" will be removed for good. This can't be undone.` : ""}
        confirmLabel="Delete listing"
        busy={targetBusy}
        onConfirm={handleDelete}
        onCancel={closeDialog}
      />
      <Toast message={actionError} onDismiss={clearActionError} />
    </>
  );
}