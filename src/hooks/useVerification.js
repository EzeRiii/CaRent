import { useEffect, useState } from "react";
import { useAuth } from "./useAuth";
import { subscribeToVerification } from "../services/verificationService";
import { LOAD_STATUS } from "../constants/loadStatus";

// The logged-in member's verification documents, kept live.
export function useVerification() {
  const { user } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState({ uid: null, record: {}, status: LOAD_STATUS.LOADING, error: "" });

  useEffect(() => {
    if (!uid) return undefined;
    return subscribeToVerification(
      uid,
      (record) => setState({ uid, record, status: LOAD_STATUS.READY, error: "" }),
      (error) => setState({ uid, record: {}, status: LOAD_STATUS.ERROR, error: error.message }),
    );
  }, [uid]);

  // Ignore a previous account's data until this one's first snapshot arrives
  if (state.uid !== uid) return { record: {}, status: LOAD_STATUS.LOADING, error: "" };
  return state;
}
