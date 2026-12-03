import { useCallback, useMemo, useState } from "react";
import { validateAttachment } from "../utils/validators";

// The file a user has picked to send in a chat, and why it was refused if it was.
// dropProps: spread onto the chat window so a file can also be dropped or pasted in.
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

  const dropProps = useMemo(
    () => ({
      onDragOver: (e) => {
        if (e.dataTransfer?.types?.includes("Files")) e.preventDefault();
      },
      onDrop: (e) => {
        const dropped = e.dataTransfer?.files?.[0];
        if (!dropped) return;
        e.preventDefault();
        pick(dropped);
      },
      onPaste: (e) => {
        const pasted = e.clipboardData?.files?.[0];
        if (!pasted) return;
        e.preventDefault();
        pick(pasted);
      },
    }),
    [pick],
  );

  return { file, error, pick, clear, dropProps };
}
