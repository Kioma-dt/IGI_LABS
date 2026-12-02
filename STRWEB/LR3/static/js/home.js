class ImageSlider {
  constructor(element, options) {
    this.element = element;
    this.slides = element.querySelectorAll(".slide");
    this.options = Object.assign(
      {
        loop: true,
        navs: true,
        pags: true,
        auto: true,
        stopMouseHover: true,
        delay: 5,
      },
      options,
    );
    this.index = 0;
    this.timer = null;
    this.hovered = false;
    this.pages = element.querySelector("#slide-pages");
    for (let i = 0; i < this.slides.length; i++) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = String(i + 1);
      button.addEventListener("click", () => this.show(i));
      this.pages.appendChild(button);
    }
    element
      .querySelector("#slide-prev")
      .addEventListener("click", () => this.show(this.index - 1));
    element
      .querySelector("#slide-next")
      .addEventListener("click", () => this.show(this.index + 1));
    element.addEventListener("mouseenter", () => {
      this.hovered = true;
      this.start();
    });
    element.addEventListener("mouseleave", () => {
      this.hovered = false;
      this.start();
    });
    this.show(0);
  }
  show(index) {
    if (this.options.loop)
      index = (index + this.slides.length) % this.slides.length;
    this.index = Math.max(0, Math.min(index, this.slides.length - 1));
    for (let i = 0; i < this.slides.length; i++) {
      this.slides[i].hidden = i !== this.index;
      this.pages.children[i].setAttribute(
        "aria-current",
        String(i === this.index),
      );
    }
    this.element.querySelector("#slide-count").textContent =
      this.index + 1 + "/" + this.slides.length;
    const previous = this.element.querySelector("#slide-prev");
    const next = this.element.querySelector("#slide-next");
    previous.hidden = next.hidden = !this.options.navs;
    previous.disabled = !this.options.loop && this.index === 0;
    next.disabled = !this.options.loop && this.index === this.slides.length - 1;
    this.pages.hidden = !this.options.pags;
    this.start();
  }
  start() {
    clearInterval(this.timer);
    if (!this.options.auto || (this.hovered && this.options.stopMouseHover))
      return;
    if (!this.options.loop && this.index === this.slides.length - 1) return;
    this.timer = setInterval(
      () => this.show(this.index + 1),
      this.options.delay * 1000,
    );
  }
}

let sliderOptions = {};
try {
  sliderOptions = JSON.parse(localStorage.getItem("zoomarket-slider")) || {};
} catch (error) {}

const slider = new ImageSlider(
  document.getElementById("home-slider"),
  sliderOptions,
);

const settings = document.getElementById("slider-settings");

if (settings) {
  settings.elements.delay.value = slider.options.delay;
  for (const name of ["loop", "navs", "pags", "auto", "stopMouseHover"])
      settings.elements[name].checked = slider.options[name];
    
  settings.addEventListener("submit", function (event) {
    event.preventDefault();
    slider.options.delay = Number(settings.elements.delay.value);
    for (const name of ["loop", "navs", "pags", "auto", "stopMouseHover"])
      slider.options[name] = settings.elements[name].checked;
    try {
      localStorage.setItem("zoomarket-slider", JSON.stringify(slider.options));
    } catch (error) {}
    slider.show(slider.index);
  });
}

const stage = document.querySelector(".scroll-stage");
function moveProducts() {
  const progress = Math.max(
    0,
    Math.min(
      1,
      (innerHeight - stage.getBoundingClientRect().top) /
        (innerHeight + stage.offsetHeight),
    ),
  );
  for (const image of stage.querySelectorAll("img")) {
    const distance = (progress - 0.5) * Math.min(stage.clientWidth, 700);
    image.style.transform =
      "translate(" +
      distance * Number(image.dataset.speed) +
      "px, " +
      distance * 0.12 +
      "px)";
  }
}
window.addEventListener("scroll", moveProducts, { passive: true });
window.addEventListener("resize", moveProducts);
moveProducts();
