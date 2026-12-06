(() => {
  "use strict";

  const config = window.BIRTHDAY_CONFIG || {};
  const scenes = Array.from(document.querySelectorAll(".scene"));
  const counter = document.getElementById("screen-counter");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let currentScene = 0;
  let noCount = 0;
  let balloonCount = 0;
  let cakeBlown = false;
  let letterOpened = false;
  let giftOpened = false;
  let transitionPending = false;

  function setText(id, value) {
    if (typeof value === "string") {
      const target = document.getElementById(id);
      if (target) target.textContent = value;
    }
  }

  function addParagraphs(container, paragraphs, className) {
    container.replaceChildren();
    if (!Array.isArray(paragraphs)) return;
    paragraphs.forEach((text) => {
      if (typeof text !== "string" || !text.trim()) return;
      const paragraph = document.createElement("p");
      if (className) paragraph.className = className;
      paragraph.textContent = text;
      container.append(paragraph);
    });
  }

  const name = typeof config.personName === "string" && config.personName.trim()
    ? config.personName.trim()
    : "HER NAME";
  setText("birthday-name", name);
  document.querySelectorAll(".name-inline").forEach((node) => { node.textContent = name; });
  if (typeof config.birthdayDate === "string" && config.birthdayDate.trim()) {
    const date = document.getElementById("birthday-date");
    date.textContent = config.birthdayDate;
    date.hidden = false;
  }

  const questionIllustration = document.getElementById("question-illustration");
  if (
    typeof config.questionIllustration === "string"
    && config.questionIllustration.startsWith("/images/")
    && !config.questionIllustration.includes("..")
  ) {
    questionIllustration.src = config.questionIllustration;
  }

  const bouquetImage = document.getElementById("bouquet-image");
  if (typeof config.bouquetImage === "string" && config.bouquetImage.startsWith("/images/") && !config.bouquetImage.includes("..")) {
    bouquetImage.src = config.bouquetImage;
  }

  const sceneKeys = ["welcome", "question", "balloons", "cake", "bouquet", "memories", "mainLetter", "gift"];
  const backgrounds = config.backgroundIllustrations || {};
  sceneKeys.forEach((key, index) => {
    const path = backgrounds[key];
    if (typeof path !== "string" || !path.startsWith("/images/") || path.includes("..")) return;
    const image = document.createElement("img");
    image.className = "scene-illustration";
    image.src = path;
    image.alt = "";
    image.setAttribute("aria-hidden", "true");
    image.loading = "lazy";
    scenes[index].prepend(image);
  });

  const heartField = document.getElementById("hearts-background");
  const heartSymbols = ["♡", "♥", "♡", "✧"];
  for (let index = 0; index < 17; index += 1) {
    const heart = document.createElement("span");
    heart.className = `floating-heart floating-heart-${(index % 5) + 1}`;
    heart.textContent = heartSymbols[index % heartSymbols.length];
    heart.style.setProperty("--heart-x", `${(index * 37 + 13) % 100}%`);
    heart.style.setProperty("--heart-delay", `${(index % 8) * -1.7}s`);
    heart.style.setProperty("--heart-duration", `${12 + (index % 6) * 2}s`);
    heartField.append(heart);
  }

  function showScene(index) {
    if (transitionPending || index < 0 || index >= scenes.length || index === currentScene) return;
    transitionPending = true;
    const previous = scenes[currentScene];
    const next = scenes[index];
    previous.classList.add("leaving");
    const wait = prefersReducedMotion.matches ? 0 : 280;
    window.setTimeout(() => {
      previous.hidden = true;
      previous.classList.remove("active", "leaving");
      next.hidden = false;
      next.classList.add("active");
      currentScene = index;
      counter.innerHTML = `${String(index + 1).padStart(2, "0")} <span>/ 08</span>`;
      transitionPending = false;
      if (index === 4) scatterFallingLilies(next);
      if (index === 7) document.getElementById("gift-box").focus({ preventScroll: true });
    }, wait);
  }

  document.querySelectorAll("[data-next]").forEach((button) => {
    button.addEventListener("click", () => showScene(currentScene + 1));
  });

  const noButton = document.getElementById("answer-no");
  const noReplies = [
    "Aww, the bears are rooting for a yes!",
    "One tiny yes? They made you a heart!",
    "Okay, okay… we’ll ask the bears again. 🧸"
  ];
  noButton.addEventListener("click", () => {
    document.getElementById("playful-reply").textContent = noReplies[Math.min(noCount, noReplies.length - 1)];
    noCount += 1;
    noButton.classList.remove("button-wiggle");
    if (!prefersReducedMotion.matches) {
      void noButton.offsetWidth;
      noButton.classList.add("button-wiggle");
    }
  });

  document.querySelectorAll(".balloon").forEach((balloon) => {
    balloon.addEventListener("click", () => {
      if (balloon.classList.contains("popped")) return;
      balloon.classList.add("popped");
      balloon.disabled = true;
      balloonCount += 1;
      document.getElementById("balloon-score").innerHTML = `${balloonCount} <span>of</span> 4 popped`;
      burstConfetti(balloon.getBoundingClientRect());
      if (balloonCount === 4) window.setTimeout(() => showScene(3), prefersReducedMotion.matches ? 0 : 850);
    });
  });

  document.getElementById("birthday-cake").addEventListener("click", () => {
    if (cakeBlown) return;
    cakeBlown = true;
    document.getElementById("cake-flame").classList.add("flame-out");
    document.getElementById("cake-instruction").textContent = "Lovely. Now close your eyes and make a wish.";
    document.getElementById("cake-continue").hidden = false;
    burstConfetti(document.getElementById("birthday-cake").getBoundingClientRect());
  });

  const bouquetMessages = document.getElementById("bouquet-messages");
  (Array.isArray(config.bouquetMessages) ? config.bouquetMessages : []).slice(0, 8).forEach((text, index) => {
    if (typeof text !== "string" || !text.trim()) return;
    const note = document.createElement("span");
    note.className = `bouquet-note bouquet-note-${index + 1}`;
    note.textContent = text;
    bouquetMessages.append(note);
  });

  function scatterFallingLilies(scene) {
    const container = document.getElementById("falling-lilies");
    container.replaceChildren();
    const height = scene.getBoundingClientRect().height;
    const colors = ["#ed91aa", "#f4b0bf", "#df829c", "#f1c0c6"];
    const svgNamespace = "http://www.w3.org/2000/svg";

    for (let index = 0; index < 18; index += 1) {
      const lily = document.createElementNS(svgNamespace, "svg");
      lily.setAttribute("viewBox", "-55 -55 110 110");
      lily.setAttribute("class", "falling-lily");
      lily.setAttribute("focusable", "false");
      lily.style.setProperty("--fall-x", `${(index * 47 + Math.random() * 18) % 94}%`);
      lily.style.setProperty("--fall-y", `${Math.round(height * (0.08 + (index % 9) * 0.095))}px`);
      lily.style.setProperty("--fall-drift", `${Math.round(Math.random() * 100 - 50)}px`);
      lily.style.setProperty("--fall-turn", `${Math.round(Math.random() * 280 - 140)}deg`);
      lily.style.setProperty("--fall-delay", `${Math.min(index * 70, 900)}ms`);
      lily.style.setProperty("--fall-duration", `${1900 + (index % 5) * 180}ms`);

      for (let petal = 0; petal < 6; petal += 1) {
        const shape = document.createElementNS(svgNamespace, "path");
        shape.setAttribute("d", "M0 5C-9-5-17-22-11-39C-7-51 5-49 10-38C18-21 9-5 0 5z");
        shape.setAttribute("transform", `rotate(${petal * 60})`);
        shape.setAttribute("fill", colors[(index + petal) % colors.length]);
        shape.setAttribute("stroke", "#c96c88");
        shape.setAttribute("stroke-width", "1.5");
        lily.append(shape);
      }

      const center = document.createElementNS(svgNamespace, "circle");
      center.setAttribute("r", "7");
      center.setAttribute("fill", "#f8d59b");
      lily.append(center);
      container.append(lily);
    }

    if (prefersReducedMotion.matches) container.classList.add("falling-lilies-static");
    else container.classList.remove("falling-lilies-static");
  }

  const gallery = document.getElementById("memory-gallery");
  (Array.isArray(config.memories) ? config.memories : []).slice(0, 8).forEach((memory, index) => {
    if (!memory || typeof memory !== "object") return;
    const figure = document.createElement("figure");
    figure.className = `polaroid polaroid-${(index % 3) + 1}`;
    const frame = document.createElement("div");
    frame.className = "polaroid-image";
    if (typeof memory.photo === "string" && memory.photo.trim()) {
      const image = document.createElement("img");
      image.src = memory.photo;
      image.alt = typeof memory.alt === "string" ? memory.alt : "";
      image.loading = "lazy";
      frame.append(image);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "photo-placeholder";
      const heart = document.createElement("span");
      heart.textContent = "♡";
      heart.setAttribute("aria-hidden", "true");
      const label = document.createElement("small");
      label.textContent = "YOUR PHOTO HERE";
      placeholder.append(heart, label);
      frame.append(placeholder);
    }
    const caption = document.createElement("figcaption");
    caption.textContent = typeof memory.caption === "string" && memory.caption.trim()
      ? memory.caption
      : "A sweet moment";
    figure.append(frame, caption);
    gallery.append(figure);
  });

  const mainLetter = config.mainLetter || {};
  setText("main-letter-heading", mainLetter.heading || "A Message From My Heart");
  addParagraphs(document.getElementById("main-letter-copy"), mainLetter.paragraphs, "letter-paragraph");
  document.getElementById("big-envelope").addEventListener("click", () => {
    if (letterOpened) return;
    letterOpened = true;
    const envelope = document.getElementById("big-envelope");
    envelope.classList.add("envelope-open");
    document.getElementById("letter-instruction").textContent = "A little something, from the heart.";
    window.setTimeout(() => {
      envelope.hidden = true;
      document.getElementById("main-letter-paper").hidden = false;
      requestAnimationFrame(() => document.getElementById("main-letter-paper").classList.add("paper-visible"));
    }, prefersReducedMotion.matches ? 0 : 720);
  });

  const surprise = config.finalSurprise || {};
  setText("surprise-heading", surprise.heading || "A wish, wrapped up for you");
  addParagraphs(document.getElementById("surprise-copy"), surprise.paragraphs, "surprise-paragraph");
  const surprisePhoto = document.getElementById("final-surprise-photo");
  if (typeof surprise.photo === "string" && surprise.photo.startsWith("/images/") && !surprise.photo.includes("..")) {
    surprisePhoto.src = surprise.photo;
  }
  if (typeof surprise.photoAlt === "string") surprisePhoto.alt = surprise.photoAlt;
  document.getElementById("gift-box").addEventListener("click", () => {
    if (giftOpened) return;
    giftOpened = true;
    document.getElementById("gift-box").classList.add("gift-open");
    document.getElementById("gift-instruction").textContent = "Surprise!";
    burstConfetti(document.getElementById("gift-box").getBoundingClientRect(), 35);
    window.setTimeout(() => {
      document.getElementById("surprise-card").hidden = false;
      requestAnimationFrame(() => document.getElementById("surprise-card").classList.add("surprise-visible"));
    }, prefersReducedMotion.matches ? 0 : 670);
  });

  function burstConfetti(bounds, count = 14) {
    if (prefersReducedMotion.matches) return;
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const colors = ["#e98099", "#f0b0b4", "#e7b77d", "#be80a2", "#fff8f1"];
    for (let index = 0; index < count; index += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti";
      piece.setAttribute("aria-hidden", "true");
      piece.style.left = `${x}px`;
      piece.style.top = `${y}px`;
      piece.style.setProperty("--confetti-x", `${Math.round(Math.random() * 240 - 120)}px`);
      piece.style.setProperty("--confetti-y", `${Math.round(Math.random() * -200 - 35)}px`);
      piece.style.setProperty("--confetti-rotate", `${Math.round(Math.random() * 500 - 250)}deg`);
      piece.style.setProperty("--confetti-color", colors[index % colors.length]);
      document.body.append(piece);
      piece.addEventListener("animationend", () => piece.remove(), { once: true });
    }
  }
})();
