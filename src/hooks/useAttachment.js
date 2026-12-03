import { useCallback, useState } from "react";
import { validateAttachment } from "../utils/validators";

// The file a user has picked to send in a chat, and why it was refused if it was.
export function useAttachment() {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  const pick = useCallback((picked) => {
    const problem = validateAttachment(picked);
    setError(problem);
    setFile(problem ? null : picked);
  }, []);

  const clear = useCallback(() => {
    setFile(null);
    setError("");
  }, []);

  return { file, error, pick, clear };
}
