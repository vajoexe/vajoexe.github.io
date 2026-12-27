document.querySelectorAll(".social-item").forEach((item) => {
  const heading = item.querySelector(".social-heading");
  const description = item.querySelector(".social-description");
  const paragraph = description?.querySelector("p");
  if (!heading || !description || !paragraph) return;

  // Preserve inline links while animating their text character by character.
  const textNodes = [];
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  let totalCount = 0;
  textNodes.forEach((node) => {
    const text = node.textContent;
    const fragment = document.createDocumentFragment();
    [...text].forEach((character) => {
      const span = document.createElement("span");
      span.className = "social-char";
      span.textContent = character;
      fragment.appendChild(span);
      totalCount++;
    });
    node.replaceWith(fragment);
  });

  const characters = [...paragraph.querySelectorAll(".social-char")];
  const count = characters.length;
  const staggerDuration = Math.max(300, 1050 / Math.pow(1 + count / 48, 0.48));
  const characterDuration = 260;
  const curve = (progress) => 1 - Math.pow(1 - progress, 2);
  const revealDuration = count > 1 ? staggerDuration + characterDuration : characterDuration;

  characters.forEach((span, index) => {
    const progress = count > 1 ? index / (count - 1) : 0;
    const revealDelay = staggerDuration * curve(progress);
    const hideDelay = Math.max(0, revealDuration - revealDelay - characterDuration);
    span.style.setProperty("--char-reveal-delay", `${revealDelay}ms`);
    span.style.setProperty("--char-hide-delay", `${hideDelay}ms`);
    span.style.setProperty("--char-duration", `${characterDuration}ms`);
  });

  description.style.setProperty("--reveal-duration", `${revealDuration}ms`);
  let closeTimer;
  let transitionHandler;

  heading.addEventListener("click", (event) => {
    event.preventDefault();
    window.clearTimeout(closeTimer);
    if (transitionHandler) {
      description.removeEventListener("transitionend", transitionHandler);
      transitionHandler = null;
    }

    if (!item.open) {
      item.classList.remove("is-closing");
      item.open = true;
      description.classList.remove("is-hiding", "is-revealing");
      description.style.height = "0px";
      requestAnimationFrame(() => {
        description.style.height = `${description.scrollHeight}px`;
        void description.offsetWidth;
        description.classList.add("is-revealing");
      });

      transitionHandler = (transitionEvent) => {
        if (transitionEvent.target !== description || transitionEvent.propertyName !== "height") return;
        description.style.height = "auto";
        description.removeEventListener("transitionend", transitionHandler);
        transitionHandler = null;
      };
      description.addEventListener("transitionend", transitionHandler);
    } else {
      description.style.height = `${description.scrollHeight}px`;
      description.classList.remove("is-revealing");
      void description.offsetWidth;
      description.classList.add("is-hiding");

      closeTimer = window.setTimeout(() => {
        item.classList.add("is-closing");
        description.style.height = `${description.scrollHeight}px`;
        requestAnimationFrame(() => { description.style.height = "0px"; });
        const finishClose = () => {
          item.open = false;
          description.classList.remove("is-hiding");
          if (transitionHandler) description.removeEventListener("transitionend", transitionHandler);
          transitionHandler = null;
        };
        transitionHandler = (transitionEvent) => {
          if (transitionEvent.target !== description || transitionEvent.propertyName !== "height") return;
          finishClose();
        };
        description.addEventListener("transitionend", transitionHandler);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finishClose();
      }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : revealDuration);
    }
  });
});
