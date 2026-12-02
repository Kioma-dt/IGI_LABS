const products = document.querySelectorAll("#catalog-list > ul > li");
const pages = document.getElementById("catalog-pages");

function showCatalogPage(page) {
  for (let i = 0; i < products.length; i++)
    products[i].hidden = i < page * 3 || i >= (page + 1) * 3;
  for (let i = 0; i < pages.children.length; i++)
    pages.children[i].setAttribute("aria-current", String(i === page));
}

for (let i = 0; i < Math.ceil(products.length / 3); i++) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = String(i + 1);
  button.addEventListener("click", function () {
    showCatalogPage(i);
  });
  pages.appendChild(button);
}

showCatalogPage(0);

for (const card of document.querySelectorAll(".tilt-card")) {
  card.addEventListener("mousemove", function (event) {
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.transform =
      "perspective(800px) rotateX(" +
      -y * 10 +
      "deg) rotateY(" +
      x * 10 +
      "deg)";
  });
    
  card.addEventListener("mouseleave", function () {
    card.style.transform = "";
  });
}
