import { useEffect, useState } from "react";
import { getChatAttachmentUrl } from "../services/photoService";

// The link to show for a chat attachment. Older attachments carry their own link; newer ones
// are fetched by path, which only works for the two people in the chat.
// Returns { url, failed }: url is "" while loading.
// A photo still being sent carries previewUrl (the picked file on this device): shown as is.
export function useAttachmentUrl(attachment) {
  const { path, previewUrl } = attachment;
  const url = attachment.url || previewUrl;
  const [state, setState] = useState({ path: "", url: "", failed: false });

  useEffect(() => {
    if (url || !path) return;
    let cancelled = false;
    getChatAttachmentUrl(path)
      .then((link) => !cancelled && setState({ path, url: link, failed: false }))
      .catch(() => !cancelled && setState({ path, url: "", failed: true }));
    return () => {
      cancelled = true;
    };
  }, [path, url]);

  if (url) return { url, failed: false };
  if (state.path !== path) return { url: "", failed: false };
  return { url: state.url, failed: state.failed };
}
