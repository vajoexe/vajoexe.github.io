document.querySelectorAll(".project-item").forEach((item) => {
  const heading = item.querySelector(".project-heading");
  const description = item.querySelector(".project-description");
  const paragraph = description?.querySelector("p");
  if (!heading || !description || !paragraph) return;

  // Automatically animate each character while keeping the HTML easy to edit.
  const text = paragraph.textContent;
  paragraph.textContent = "";
  [...text].forEach((character, index) => {
    const span = document.createElement("span");
    span.className = "project-char";
    span.textContent = character;
    span.style.setProperty("--char-delay", `${Math.min(index * 12, 900)}ms`);
    paragraph.appendChild(span);
  });

  let closeTimer;
  heading.addEventListener("click", (event) => {
    event.preventDefault();
    window.clearTimeout(closeTimer);

    if (!item.open) {
      item.open = true;
      description.style.height = "0px";
      description.classList.remove("is-revealing");

      requestAnimationFrame(() => {
        description.style.height = `${description.scrollHeight}px`;
        void description.offsetWidth;
        description.classList.add("is-revealing");
      });

      const finishOpening = (transitionEvent) => {
        if (transitionEvent.target !== description || transitionEvent.propertyName !== "height") return;
        description.style.height = "auto";
        description.removeEventListener("transitionend", finishOpening);
      };
      description.addEventListener("transitionend", finishOpening);
    } else {
      description.style.height = `${description.scrollHeight}px`;
      description.classList.remove("is-revealing");
      requestAnimationFrame(() => { description.style.height = "0px"; });
      closeTimer = window.setTimeout(() => { item.open = false; }, 440);
    }
  });
});
