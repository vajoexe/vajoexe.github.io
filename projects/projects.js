document.querySelectorAll(".project-item").forEach((item) => {
  const heading = item.querySelector(".project-heading");
  const description = item.querySelector(".project-description");
  const paragraph = description?.querySelector("p");
  if (!heading || !description || !paragraph) return;

  // Animate text nodes in place while keeping spaces as normal whitespace.
  // Each word is an unbreakable unit, so wrapping happens between words.
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) {
    if (walker.currentNode.textContent.length) textNodes.push(walker.currentNode);
  }

  const characters = [];
  textNodes.forEach((textNode) => {
    const fragment = document.createDocumentFragment();
    textNode.textContent.split(/(\\s+)/u).forEach((part) => {
      if (!part) return;
      if (/^\\s+$/u.test(part)) {
        fragment.appendChild(document.createTextNode(part));
        return;
      }

      const word = document.createElement("span");
      word.className = "project-word";
      [...part].forEach((character) => {
        const span = document.createElement("span");
        span.className = "project-char";
        span.textContent = character;
        characters.push(span);
        word.appendChild(span);
      });
      fragment.appendChild(word);
    });
    textNode.parentNode.replaceChild(fragment, textNode);
  });

  const count = characters.length;

  // Keep the stagger in a readable range, even for long descriptions.
  const staggerDuration = Math.min(1050, Math.max(700, 1050 / Math.pow(1 + count / 48, 0.48)));
  const characterDuration = 260;
  const curve = (progress) => 1 - Math.pow(1 - progress, 2);
  const revealDuration = count > 1
    ? staggerDuration + characterDuration
    : characterDuration;

  characters.forEach((span, index) => {
    const progress = count > 1 ? index / (count - 1) : 0;
    const revealDelay = staggerDuration * curve(progress);
    // Exact time-reversal of the reveal: last visible character exits first.
    const hideDelay = Math.max(0, revealDuration - revealDelay - characterDuration);

    span.style.setProperty("--char-reveal-delay", `${revealDelay}ms`);
    span.style.setProperty("--char-hide-delay", `${hideDelay}ms`);
    span.style.setProperty("--char-duration", `${characterDuration}ms`);
  });

  description.style.setProperty("--reveal-duration", `${revealDuration}ms`);

  let closeTimer;
  let transitionHandler;
  let animationEndTarget;
  let animationEndHandler;
  let collapseFrame = 0;
  let expandFrame = 0;
  let phase = "closed";
  let operation = 0;

  const removeTransitionHandler = () => {
    if (!transitionHandler) return;
    description.removeEventListener("transitionend", transitionHandler);
    transitionHandler = null;
  };

  const removeAnimationEndHandler = () => {
    if (!animationEndTarget || !animationEndHandler) return;
    animationEndTarget.removeEventListener("animationend", animationEndHandler);
    animationEndTarget = null;
    animationEndHandler = null;
  };

  const startCollapse = (operationId) => {
    if (operationId !== operation || phase !== "reversing") return;
    closeTimer = null;
    phase = "collapsing";
    item.classList.add("is-closing");
    description.style.height = `${description.getBoundingClientRect().height}px`;
    collapseFrame = requestAnimationFrame(() => {
      if (operationId !== operation || phase !== "collapsing") return;
      collapseFrame = 0;
      description.style.height = "0px";
    });

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishClose(operationId);
      return;
    }

    transitionHandler = (transitionEvent) => {
      if (operationId !== operation || phase !== "collapsing") return;
      if (transitionEvent.target !== description || transitionEvent.propertyName !== "height") return;
      finishClose(operationId);
    };
    description.addEventListener("transitionend", transitionHandler);
  };

  const animateHeightToAuto = (operationId) => {
    removeTransitionHandler();
    transitionHandler = (transitionEvent) => {
      if (operationId !== operation || phase !== "opening") return;
      if (transitionEvent.target !== description || transitionEvent.propertyName !== "height") return;
      description.style.height = "auto";
      removeTransitionHandler();
      phase = "open";
    };
    description.addEventListener("transitionend", transitionHandler);
  };

  const finishClose = (operationId) => {
    if (operationId !== operation || phase !== "collapsing") return;
    item.open = false;
    item.classList.remove("is-reversing", "is-closing");
    description.classList.remove("is-hiding", "is-revealing");
    description.style.height = "0px";
    phase = "closed";
    removeTransitionHandler();
    removeAnimationEndHandler();
  };

  heading.addEventListener("click", (event) => {
    event.preventDefault();
    const operationId = ++operation;
    window.clearTimeout(closeTimer);
    closeTimer = null;
    removeAnimationEndHandler();
    if (collapseFrame) cancelAnimationFrame(collapseFrame);
    if (expandFrame) cancelAnimationFrame(expandFrame);
    collapseFrame = 0;
    expandFrame = 0;
    removeTransitionHandler();

    // A click during either half of closing reverses the close in place.
    if (phase === "reversing" || phase === "collapsing") {
      const currentHeight = description.getBoundingClientRect().height;
      description.style.height = `${currentHeight}px`;
      item.classList.remove("is-closing", "is-reversing");
      description.classList.remove("is-hiding", "is-revealing");
      void description.offsetWidth;
      description.classList.add("is-revealing");
      phase = "opening";
      description.style.height = `${description.scrollHeight}px`;
      animateHeightToAuto(operationId);
      return;
    }

    if (phase === "closed" || !item.open) {
      item.classList.remove("is-closing", "is-reversing");
      item.open = true;
      description.classList.remove("is-hiding", "is-revealing");
      description.style.height = "0px";
      phase = "opening";

      expandFrame = requestAnimationFrame(() => {
        if (operationId !== operation || phase !== "opening") return;
        expandFrame = 0;
        description.style.height = `${description.scrollHeight}px`;
        void description.offsetWidth;
        description.classList.add("is-revealing");
      });
      animateHeightToAuto(operationId);
      return;
    }

    // Start the reverse character animation while keeping the panel expanded.
    phase = "reversing";
    item.classList.add("is-reversing");
    description.style.height = `${description.scrollHeight}px`;
    description.classList.remove("is-revealing");
    void description.offsetWidth;
    description.classList.add("is-hiding");

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || !characters.length) {
      closeTimer = window.setTimeout(() => startCollapse(operationId), 0);
    } else {
      // The first character has the longest reverse delay, so its animationend
      // marks the actual end of the complete staggered text-out sequence.
      animationEndTarget = characters[0];
      animationEndHandler = (animationEvent) => {
        if (operationId !== operation || phase !== "reversing") return;
        if (animationEvent.target !== animationEndTarget ||
            animationEvent.animationName !== "project-character-in") return;
        removeAnimationEndHandler();
        startCollapse(operationId);
      };
      animationEndTarget.addEventListener("animationend", animationEndHandler);
    }
  });
});
