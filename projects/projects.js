document.querySelectorAll(".project-item").forEach((item) => {
  const heading = item.querySelector(".project-heading");
  const description = item.querySelector(".project-description");
  const paragraph = description?.querySelector("p");
  if (!heading || !description || !paragraph) return;

  // Keep descriptions as ordinary editable text in HTML. Whitespace is preserved
  // while each character gets its own span for the staggered reveal.
  const text = paragraph.textContent;
  paragraph.textContent = "";
  const characters = [...text];
  const count = characters.length;

  // Longer descriptions get a progressively shorter timeline. The eased
  // stagger packs later characters closer together, creating an acceleration.
  const timeline = Math.max(420, 1180 / Math.pow(1 + count / 42, 0.42));
  const characterDuration = 260;
  const curve = (progress) => 1 - Math.pow(1 - progress, 2);

  characters.forEach((character, index) => {
    const span = document.createElement("span");
    span.className = "project-char";
    span.textContent = character;
    const progress = count > 1 ? index / (count - 1) : 0;
    const reverseProgress = count > 1 ? (count - 1 - index) / (count - 1) : 0;
    span.style.setProperty("--char-delay", `${timeline * curve(progress)}ms`);
    span.style.setProperty("--char-close-delay", `${timeline * curve(reverseProgress)}ms`);
    span.style.setProperty("--char-duration", `${characterDuration}ms`);
    paragraph.appendChild(span);
  });

  // Preserve actual spaces between the inline character spans.
  paragraph.style.whiteSpace = "pre-wrap";
  description.style.setProperty("--expand-duration", `${timeline + characterDuration}ms`);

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
      item.open = true;
      description.classList.remove("is-hiding");
      description.classList.remove("is-revealing");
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
      description.classList.add("is-hiding");
      requestAnimationFrame(() => {
        description.style.height = "0px";
      });

      const duration = timeline + characterDuration + 40;
      closeTimer = window.setTimeout(() => {
        item.open = false;
        description.classList.remove("is-hiding");
      }, duration);
    }
  });
});
