/** The link to share a snapshot. */
export const snapshotUrl = (id: string) =>
  new URL(`/snapshot/${id}`, window.location.origin).toString();

/**
 * Copies text, falling back to a hidden selection where the clipboard API is
 * missing (plain http).
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  }
}
