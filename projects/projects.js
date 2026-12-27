document.querySelectorAll(".project-item").forEach((item) => {
  const heading = item.querySelector(".project-heading");
  const description = item.querySelector(".project-description");
  const paragraph = description?.querySelector("p");
  if (!heading || !description || !paragraph) return;

  // Keep the project description editable as plain text in the HTML.
  // Each character (including spaces) receives its own animation span.
  const text = paragraph.textContent;
  paragraph.textContent = "";
  const characters = [...text];
  const count = characters.length;

  // Longer descriptions get a shorter stagger, with a gentle acceleration curve.
  const staggerDuration = Math.max(300, 1050 / Math.pow(1 + count / 48, 0.48));
  const characterDuration = 260;
  const curve = (progress) => 1 - Math.pow(1 - progress, 2);
  const revealDuration = count > 1
    ? staggerDuration + characterDuration
    : characterDuration;

  characters.forEach((character, index) => {
    const span = document.createElement("span");
    span.className = "project-char";
    span.textContent = character;

    const progress = count > 1 ? index / (count - 1) : 0;
    const revealDelay = staggerDuration * curve(progress);
    // Exact time-reversal of the reveal: last visible character exits first.
    const hideDelay = Math.max(0, revealDuration - revealDelay - characterDuration);

    span.style.setProperty("--char-reveal-delay", `${revealDelay}ms`);
    span.style.setProperty("--char-hide-delay", `${hideDelay}ms`);
    span.style.setProperty("--char-duration", `${characterDuration}ms`);
    paragraph.appendChild(span);
  });

  paragraph.style.whiteSpace = "pre-wrap";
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
      // First reverse the character reveal. Keep the description and its
      // divider in place until every character has disappeared.
      description.style.height = `${description.scrollHeight}px`;
      description.classList.remove("is-revealing");
      void description.offsetWidth;
      description.classList.add("is-hiding");

      closeTimer = window.setTimeout(() => {
        item.classList.add("is-closing");
        description.style.height = `${description.scrollHeight}px`;
        requestAnimationFrame(() => {
          description.style.height = "0px";
        });

        transitionHandler = (transitionEvent) => {
          if (transitionEvent.target !== description || transitionEvent.propertyName !== "height") return;
          item.open = false;
          description.classList.remove("is-hiding");
          description.removeEventListener("transitionend", transitionHandler);
          transitionHandler = null;
        };
        description.addEventListener("transitionend", transitionHandler);
      }, revealDuration);
    }
  });
});
