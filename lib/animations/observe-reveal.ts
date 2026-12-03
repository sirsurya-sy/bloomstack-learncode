export interface ObserveRevealOptions {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
  revealImmediatelyOnReducedMotion?: boolean;
  baseClassName?: string;
  onBeforeObserve?: (node: HTMLElement, reducedMotion: boolean) => void;
  onReveal?: (node: HTMLElement, reducedMotion: boolean) => void;
  onHide?: (node: HTMLElement) => void;
  onFocusReveal?: (node: HTMLElement) => void;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Attaches an IntersectionObserver reveal trigger to a DOM element while handling
 * reduced-motion preferences, anchor-hash jumps, and keyboard focus reveal.
 */
export function observeElementReveal(
  node: HTMLElement,
  options: ObserveRevealOptions = {},
): () => void {
  const {
    threshold = 0.15,
    rootMargin = "0px 0px -40px 0px",
    once = true,
    revealImmediatelyOnReducedMotion = true,
    baseClassName,
    onBeforeObserve,
    onReveal,
    onHide,
    onFocusReveal,
  } = options;

  if (baseClassName) {
    node.classList.add(baseClassName);
  }

  const reducedMotion = prefersReducedMotion();

  const revealNode = () => {
    node.dataset.revealed = "true";
    node.classList.add("is-revealed");
    onReveal?.(node, reducedMotion);
  };

  const hideNode = () => {
    delete node.dataset.revealed;
    node.classList.remove("is-revealed");
    onHide?.(node);
  };

  onBeforeObserve?.(node, reducedMotion);

  const targetsAnchor =
    typeof window !== "undefined" &&
    Boolean(node.id) &&
    window.location?.hash === `#${node.id}`;

  if (
    typeof IntersectionObserver === "undefined" ||
    targetsAnchor ||
    (reducedMotion && revealImmediatelyOnReducedMotion)
  ) {
    revealNode();
    return () => {};
  }

  let observer: IntersectionObserver | null = null;

  const stopObserving = () => {
    observer?.unobserve(node);
    observer?.disconnect();
  };

  const handleFocusIn = () => {
    onFocusReveal?.(node);
    revealNode();
    if (once) {
      stopObserving();
    }
  };

  node.addEventListener("focusin", handleFocusIn);

  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const passedAboveViewport =
          once &&
          entry.boundingClientRect.height > 0 &&
          entry.boundingClientRect.bottom <= 0;

        if (entry.isIntersecting || passedAboveViewport) {
          revealNode();
          if (once) {
            stopObserving();
          }
        } else if (!once) {
          hideNode();
        }
      }
    },
    { threshold, rootMargin },
  );

  observer.observe(node);

  return () => {
    observer?.disconnect();
    node.removeEventListener("focusin", handleFocusIn);
  };
}
