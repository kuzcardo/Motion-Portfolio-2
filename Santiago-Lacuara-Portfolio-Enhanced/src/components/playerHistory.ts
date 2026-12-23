/**
 * The open video adds a step to the browser history, so "back" closes it instead of leaving the site.
 * Going back over that step must not move the page: Safari jumps to the last menu section visited (#work…),
 * so the browser's own scrolling is turned off meanwhile and the position is put back by hand.
 */
let closing = false;

export function pushPlayer() {
  const y = window.scrollY;
  closing = false;
  window.history.scrollRestoration = "manual"; // for the step we will come back to
  window.history.pushState({ player: true }, "");
  window.addEventListener("popstate", () => {
    let frames = 0;
    const hold = () => {
      if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: "instant" });
      if (++frames < 8) requestAnimationFrame(hold);
      else window.history.scrollRestoration = "auto";
    };
    hold();
  }, { once: true });
}

/** Closes the video by going back once, even if the X gets a double click. */
export function popPlayer() {
  if (closing) return;
  closing = true;
  window.history.back();
}
