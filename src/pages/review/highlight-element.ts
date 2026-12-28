const highlightClass = "diff-anchor-highlight";

const flash = (element: HTMLElement) => {
  element.classList.add(highlightClass);
  window.setTimeout(() => {
    element.classList.remove(highlightClass);
  }, 2000);
};

/** Scrolls an element to the middle of the screen and flashes it. */
const highlightElement = (element: HTMLElement) => {
  element.scrollIntoView({ behavior: "smooth", block: "center" });
  flash(element);
};

const lookForMs = 10_000;
const holdForMs = 3_000;
const readerEvents = ["wheel", "touchstart", "pointerdown", "keydown"];

/**
 * Jumps to an element once it is there, as the diff of a commit may still be
 * loading, then holds it in the middle of the screen while the files around
 * it load and push it away, until the reader does anything. Scrolling
 * smoothly would draw every lazy block on the way, and end off the mark.
 */
export const highlightOncePresent = (id: string, onDone?: () => void) => {
  let frame = 0;
  let found = false;
  let deadline = performance.now() + lookForMs;

  const stop = () => {
    cancelAnimationFrame(frame);
    for (const type of readerEvents) {
      window.removeEventListener(type, finish, true);
    }
  };
  const finish = () => {
    stop();
    onDone?.();
  };
  const look = () => {
    const element = document.getElementById(id);
    element?.scrollIntoView({ behavior: "instant", block: "center" });
    if (element && !found) {
      found = true;
      deadline = performance.now() + holdForMs;
      flash(element);
      for (const type of readerEvents) {
        window.addEventListener(type, finish, true);
      }
    }
    if (performance.now() < deadline) {
      frame = requestAnimationFrame(look);
    } else {
      finish();
    }
  };
  frame = requestAnimationFrame(look);

  return stop;
};

/** The inline comment below the middle of the screen, or the first one. */
export const scrollToNextComment = () => {
  const elements = [
    ...document.querySelectorAll<HTMLElement>(".diff-inline-comment"),
  ];
  if (!elements.length) {
    return;
  }

  const next =
    elements.find(
      (element) =>
        element.getBoundingClientRect().top > window.innerHeight / 2 + 24,
    ) ?? elements[0];
  highlightElement(next);
};
