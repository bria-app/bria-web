/** Prints the comprobante on the ticket printer: the PDF already has the size of the paper. */
import { emissionApi } from "@/services/api/emission";

export type Paper = 80 | 58;

const KEY = "bria.paper";

export function savedPaper(): Paper {
  try {
    return window.localStorage.getItem(KEY) === "58" ? 58 : 80;
  } catch {
    return 80;
  }
}

export function savePaper(paper: Paper) {
  try {
    window.localStorage.setItem(KEY, String(paper));
  } catch {
    // private window: it is asked again next time
  }
}

/** Phones cannot print a hidden page: there the PDF opens, and its menu prints or shares it. */
export async function printComprobante(companyId: string, id: string, paper: Paper): Promise<void> {
  const phone = window.matchMedia("(pointer: coarse)").matches;
  const tab = phone ? window.open("", "_blank") : null; // opened within the tap, or the browser blocks it
  try {
    const url = URL.createObjectURL(await emissionApi.pdf(companyId, id, paper));
    window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
    if (tab) {
      tab.location.href = url;
      return;
    }
    const frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0";
    frame.onload = () => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      window.setTimeout(() => frame.remove(), 5 * 60_000); // the dialog needs it while it is open
    };
    frame.src = url;
    document.body.append(frame);
  } catch (err) {
    tab?.close();
    throw err;
  }
}
