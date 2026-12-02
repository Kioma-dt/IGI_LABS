try {
  if (localStorage.getItem("zoomarket-theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
  }
} catch (error) {}

document.addEventListener("DOMContentLoaded", function () {
  const button = document.getElementById("theme-toggle");
  function updateButton() {
    const dark = document.documentElement.dataset.theme === "dark";
    button.textContent = dark ? "Светлая тема" : "Тёмная тема";
    button.setAttribute("aria-pressed", String(dark));
  }
  button.addEventListener("click", function () {
    const theme =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("zoomarket-theme", theme);
    } catch (error) {}
    updateButton();
  });
  updateButton();
});
