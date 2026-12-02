function validatePhotoUrl(value) {
  if (!/^https?:\/\/\S+\.(php|html)$/i.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch (error) {
    return false;
  }
}

function validateEmployeePhone(value) {
  return /^(?:8\s*(?:\(0\d{2}\)|0\d{2})|\+375\s*(?:\(\d{2}\)|\d{2}))\s*\d{3}[ -]?\d{2}[ -]?\d{2}$/.test(
    value,
  );
}

const employeeBody = document.querySelector("#employee-table tbody");
const employeeRows = Array.from(employeeBody.rows);
const employeePages = document.getElementById("employee-pages");
const employeeForm = document.getElementById("employee-form");
let employeePage = 0;
let employeeQuery = "";
let sortColumn = -1;
let sortDirection = 1;

function cellValue(row, column) {
  const cell = row.cells[column + 1];
  return column === 1
    ? cell.querySelector("img").getAttribute("src")
    : cell.textContent.trim();
}

function renderEmployees() {
  const filtered = [];
  for (const row of employeeRows) {
    row.hidden = true;
    if (row.textContent.toLocaleLowerCase("ru").includes(employeeQuery))
      filtered.push(row);
  }

  if (sortColumn >= 0)
    filtered.sort(function (a, b) {
      return (
        cellValue(a, sortColumn).localeCompare(cellValue(b, sortColumn), "ru") *
        sortDirection
      );
    });

  const pageCount = Math.ceil(filtered.length / 3);
  employeePage = Math.max(0, Math.min(employeePage, pageCount - 1));
  for (let i = 0; i < filtered.length; i++) {
    employeeBody.appendChild(filtered[i]);
    filtered[i].hidden = i < employeePage * 3 || i >= (employeePage + 1) * 3;
  }

  employeePages.replaceChildren();

  for (let i = 0; i < pageCount; i++) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(i + 1);
    button.setAttribute("aria-current", String(i === employeePage));
    button.addEventListener("click", function () {
      runEmployeeOperation(function () {
        employeePage = i;
        renderEmployees();
      });
    });
    employeePages.appendChild(button);
  }

  document.getElementById("employee-count").textContent =
    "Найдено: " +
    filtered.length +
    ". Страница " +
    (pageCount ? employeePage + 1 : 0) +
    " из " +
    pageCount;
}

function runEmployeeOperation(action) {
  const loader = document.getElementById("employee-loader");
  loader.hidden = false;
  setTimeout(function () {
    try {
      action();
    } finally {
      loader.hidden = true;
    }
  }, 3000);
}

for (const button of document.querySelectorAll("#employee-table th button")) {
  const title = button.textContent;
  button.dataset.title = title;
  button.addEventListener("click", function () {
    runEmployeeOperation(function () {
      const column = Number(button.dataset.column);
      sortDirection = sortColumn === column ? -sortDirection : 1;
      sortColumn = column;
      for (const header of document.querySelectorAll(
        "#employee-table th button",
      )) {
        header.textContent = header.dataset.title;
        header.parentElement.removeAttribute("aria-sort");
      }
      button.textContent += sortDirection === 1 ? " ↑" : " ↓";
      button.parentElement.setAttribute(
        "aria-sort",
        sortDirection === 1 ? "ascending" : "descending",
      );
      employeePage = 0;
      renderEmployees();
    });
  });
}

document
  .getElementById("employee-search")
  .addEventListener("submit", function (event) {
    event.preventDefault();
    runEmployeeOperation(function () {
      employeeQuery = document
        .getElementById("employee-query")
        .value.trim()
        .toLocaleLowerCase("ru");
      employeePage = 0;
      renderEmployees();
    });
  });

function showEmployee(row) {
  const info = document.getElementById("employee-info");
  info.replaceChildren();
  const title = document.createElement("h2");
  title.textContent = cellValue(row, 0);
  info.appendChild(title);
  const photo = row.querySelector("img").cloneNode();
  info.appendChild(photo);
  const labels = ["ФИО", "Фотография", "Работы", "Телефон", "Почта"];
  for (let i = 0; i < 5; i++) {
    const paragraph = document.createElement("p");
    paragraph.textContent = labels[i] + ": " + cellValue(row, i);
    info.appendChild(paragraph);
  }
}

function connectEmployeeRow(row) {
  row.addEventListener("click", function (event) {
    if (event.target.type !== "checkbox")
      runEmployeeOperation(function () {
        showEmployee(row);
      });
  });
  row.addEventListener("keydown", function (event) {
    if (event.target === row && event.key === "Enter")
      runEmployeeOperation(function () {
        showEmployee(row);
      });
  });
}

for (const row of employeeRows) connectEmployeeRow(row);
document.getElementById("employee-add").addEventListener("click", function () {
  employeeForm.hidden = !employeeForm.hidden;
});

function validateEmployeeForm() {
  const photo = employeeForm.elements.photo;
  const phone = employeeForm.elements.phone;
  const photoValid = validatePhotoUrl(photo.value.trim());
  const phoneValid = validateEmployeePhone(phone.value.trim());

  photo.classList.toggle("invalid-field", !photoValid);
  phone.classList.toggle("invalid-field", !phoneValid);
  photo.setAttribute("aria-invalid", String(!photoValid));
  phone.setAttribute("aria-invalid", String(!phoneValid));

  let message = "";
  if (!photoValid)
    message += "URL: нужен http:// или https:// и окончание .php или .html. ";
  if (!phoneValid) message += "Телефон: например +375 (29) 111-22-33. ";

  let valid = photoValid && phoneValid;

  for (const name of ["fullName", "job", "email"]) {
    if (
      !employeeForm.elements[name].value.trim() ||
      !employeeForm.elements[name].checkValidity()
    )
      valid = false;
  }

  if (!valid && !message)
    message = "Заполните ФИО, описание и корректную электронную почту.";

  document.getElementById("employee-errors").textContent = message;
  document.getElementById("employee-save").disabled = !valid;
  return valid;
}

employeeForm.addEventListener("input", validateEmployeeForm);

employeeForm.addEventListener("submit", function (event) {
  event.preventDefault();

  if (!validateEmployeeForm()) return;

  runEmployeeOperation(function () {
    const row = document.createElement("tr");
    row.tabIndex = 0;
    const checkCell = row.insertCell();
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.setAttribute(
      "aria-label",
      "Выбрать " + employeeForm.elements.fullName.value.trim(),
    );
    checkCell.appendChild(checkbox);
    row.insertCell().textContent = employeeForm.elements.fullName.value.trim();
    const image = document.createElement("img");
    image.width = image.height = 70;
    image.alt = employeeForm.elements.fullName.value.trim();
    image.addEventListener(
      "error",
      function () {
        image.src = "/static/images/placeholder.jpeg";
      },
      { once: true },
    );
    image.src = employeeForm.elements.photo.value.trim();
    row.insertCell().appendChild(image);
    for (const name of ["job", "phone", "email"])
      row.insertCell().textContent = employeeForm.elements[name].value.trim();
    employeeBody.appendChild(row);
    employeeRows.push(row);
    connectEmployeeRow(row);
    employeeQuery = "";
    document.getElementById("employee-query").value = "";
    sortColumn = -1;
    for (const header of document.querySelectorAll(
      "#employee-table th button",
    )) {
      header.textContent = header.dataset.title;
      header.parentElement.removeAttribute("aria-sort");
    }
    employeePage = Math.ceil(employeeRows.length / 3) - 1;
    renderEmployees();
    employeeForm.reset();
    validateEmployeeForm();
    employeeForm.hidden = true;
  });
});

document
  .getElementById("employee-bonus")
  .addEventListener("click", function () {
    runEmployeeOperation(function () {
      const surnames = [];
      for (const row of employeeRows)
        if (row.querySelector("input").checked)
          surnames.push(
            row.dataset.surname || cellValue(row, 0).split(/\s+/)[0],
          );
      document.getElementById("employee-bonus-result").textContent =
        surnames.length
          ? "Премировать сотрудников: " + surnames.join(", ") + "."
          : "Выберите сотрудников.";
    });
  });

renderEmployees();
