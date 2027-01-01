const CHANGED_EVENT = "cards-changed";

/** Call after anything that changes how many flashcards are ready. */
export function announceCardsChanged() {
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

/** Returns a function that stops listening. */
export function onCardsChanged(listener: () => void): () => void {
  window.addEventListener(CHANGED_EVENT, listener);
  return () => window.removeEventListener(CHANGED_EVENT, listener);
}
