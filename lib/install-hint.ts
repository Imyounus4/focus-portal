const DISMISSED_KEY = "install-hint-dismissed";

/** True in Safari on iPhone or iPad when the app isn't already installed. */
export function canInstallFromSafari(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  // iPads identify as Macs by default, but no Mac has a touchscreen.
  const isIos =
    /iPhone|iPad|iPod/.test(userAgent) ||
    (userAgent.includes("Macintosh") && maxTouchPoints > 1);
  // Other iOS browsers add their own token; in-app browsers omit "Safari".
  const isSafari =
    /Version\/[\d.]+.*Safari\//.test(userAgent) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA|DuckDuckGo|Ddg\//.test(userAgent);
  const isInstalled =
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && navigator.standalone === true);
  return isIos && isSafari && !isInstalled;
}

export function shouldShowInstallHint(): boolean {
  if (!canInstallFromSafari()) return false;
  try {
    return localStorage.getItem(DISMISSED_KEY) === null;
  } catch {
    return true; // Storage is blocked, so a dismissal can't be remembered.
  }
}

export function rememberInstallHintDismissed(): void {
  try {
    localStorage.setItem(DISMISSED_KEY, "1");
  } catch {
    // Storage is blocked. The hint still closes for this visit.
  }
}
