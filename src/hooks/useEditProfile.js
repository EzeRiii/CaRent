import { useCallback, useState } from "react";
import { useAuth } from "./useAuth";

// Saves the logged-in user's profile. save(values) resolves to true when it saved and never
// throws: a failed save sets `error` for the form to show, so nothing typed is lost.
export function useEditProfile() {
  const { user, updateProfile } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const save = useCallback(
    async (values) => {
      if (!user || submitting) return false; // the route is protected; this is a safety net
      setSubmitting(true);
      setError("");
      try {
        await updateProfile(values);
        return true;
      } catch (err) {
        setError(err.message);
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [user, submitting, updateProfile],
  );

  return { save, submitting, error };
}
