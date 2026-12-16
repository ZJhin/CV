const menu = document.querySelector("#menu");
const nav = menu.closest("nav");

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
}

menu.hidden = false;
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", event => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});
for (const type of ["focusin", "pointerdown"]) {
  document.addEventListener(type, event => {
    if (!nav.contains(event.target)) setMenu(false);
  });
}
matchMedia("(max-width: 1010px)").addEventListener("change", () => setMenu(false));

const viewer = document.querySelector("#viewer");
if (typeof viewer.showModal === "function") {
  const previews = [...document.querySelectorAll(".preview")];
  const stage = viewer.querySelector(".stage");
  const image = viewer.querySelector("#large");
  const title = viewer.querySelector("#figure-title");
  const description = viewer.querySelector("#figure-description");
  const original = viewer.querySelector("#original");
  const plus = viewer.querySelector("#plus");
  const minus = viewer.querySelector("#minus");
  const fit = viewer.querySelector("#fit");
  const steps = [1, 1.5, 2, 3, 4];
  let current = 0;
  let zoom = 0;

  function setZoom(step) {
    const centreX = (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth;
    const centreY = (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight;
    zoom = Math.min(steps.length - 1, Math.max(0, step));
    minus.disabled = fit.disabled = zoom === 0;
    plus.disabled = zoom === steps.length - 1;

    if (!zoom || !image.naturalWidth) {
      image.style.width = image.style.height = "100%";
      return;
    }
    // Scale the actual plot, not the blank space around a portrait figure.
    const scale = steps[zoom] * Math.min(
      stage.clientWidth / image.naturalWidth, stage.clientHeight / image.naturalHeight
    );
    image.style.width = image.naturalWidth * scale + "px";
    image.style.height = image.naturalHeight * scale + "px";
    stage.scrollLeft = centreX * stage.scrollWidth - stage.clientWidth / 2;
    stage.scrollTop = centreY * stage.scrollHeight - stage.clientHeight / 2;
  }

  function showFigure(index) {
    current = (index + previews.length) % previews.length;
    const link = previews[current];
    const caption = link.nextElementSibling;
    title.textContent = caption.querySelector("h3").textContent;
    description.textContent = caption.querySelector("p").textContent;
    viewer.querySelector("#counter").textContent = (current + 1) + " / " + previews.length;
    image.alt = link.querySelector("img").alt;
    image.src = original.href = link.href;
    if (!viewer.open) viewer.showModal();
    setZoom(0);
  }

  previews.forEach((link, index) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showFigure(index);
    });
  });

  image.addEventListener("load", () => {
    if (viewer.open) setZoom(zoom);
  });
  image.addEventListener("error", () => {
    const preview = previews[current].querySelector("img");
    if (image.src !== preview.src) image.src = preview.src;
  });
  window.addEventListener("resize", () => {
    if (viewer.open) setZoom(0);
  });
  viewer.querySelector("#close").addEventListener("click", () => viewer.close());
  viewer.querySelector("#prev").addEventListener("click", () => showFigure(current - 1));
  viewer.querySelector("#next").addEventListener("click", () => showFigure(current + 1));
  plus.addEventListener("click", () => setZoom(zoom + 1));
  minus.addEventListener("click", () => setZoom(zoom - 1));
  fit.addEventListener("click", () => setZoom(0));

  viewer.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case "ArrowLeft": showFigure(current - 1); break;
      case "ArrowRight": showFigure(current + 1); break;
      case "+": case "=": setZoom(zoom + 1); break;
      case "-": setZoom(zoom - 1); break;
      case "0": setZoom(0); break;
      default: return;
    }
    event.preventDefault();
  });

  // Swiping changes figures only when the whole plot fits. Otherwise, pan normally.
  let start;
  stage.addEventListener("touchstart", event => {
    start = !zoom && event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  stage.addEventListener("touchend", event => {
    if (!start || zoom) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      showFigure(current + (dx < 0 ? 1 : -1));
    }
  });
}
