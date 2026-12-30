/** Opening the mail app can make a phone reload this page: the step where the code goes survives it. */
export type CodePurpose = "login" | "password";
export interface PendingCode {
  email: string;
  purpose: CodePurpose;
  sentAt: number;
}

const KEY = "bria:code";
export const CODE_MINUTES = 10;

export function savePendingCode(pending: PendingCode | null): void {
  try {
    if (pending) window.sessionStorage.setItem(KEY, JSON.stringify(pending));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    /* storage blocked: only a reload loses the step */
  }
}

export function readPendingCode(): PendingCode | null {
  try {
    const pending = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as PendingCode | null;
    return pending && Date.now() - pending.sentAt < CODE_MINUTES * 60_000 ? pending : null;
  } catch {
    return null;
  }
}
