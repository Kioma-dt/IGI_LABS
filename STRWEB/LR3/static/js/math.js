function calculateSeries(x, terms) {
  if (
    !Number.isFinite(x) ||
    Math.abs(x) <= 1 ||
    !Number.isInteger(terms) ||
    terms < 1
  )
    throw new Error("Нужны |x| > 1 и положительное целое число членов.");

  let sum = 0;
  for (let n = 0; n < terms; n++)
    sum += 1 / ((2 * n + 1) * Math.pow(x, 2 * n + 1));
  return 2 * sum;
}

let functionChart = null;

function drawFunction() {
  const terms = Number(document.getElementById("series-terms").value);
  if (!Number.isInteger(terms) || terms < 1 || terms > 1000) return;
  const series = [];
  const exact = [];
  const body = document.getElementById("math-results");
  body.replaceChildren();

  for (let i = 11; i <= 50; i++) {
    const x = i / 10;
    const value = calculateSeries(x, terms);
    const mathValue = Math.log((x + 1) / (x - 1));
    series.push({ x: x, y: value });
    exact.push({ x: x, y: mathValue });
    const row = document.createElement("tr");
    for (const cellValue of [
      x.toFixed(1),
      value.toFixed(8),
      terms,
      mathValue.toFixed(8),
    ]) {
      const cell = document.createElement("td");
      cell.textContent = cellValue;
      row.appendChild(cell);
    }
    body.appendChild(row);
  }

  if (typeof Chart === "undefined") {
    document.getElementById("chart-status").textContent =
      "Chart.js не загрузился. Таблица вычислений доступна.";
    return;
  }

  if (functionChart) functionChart.destroy();

  functionChart = new Chart(document.getElementById("function-chart"), {
    type: "line",
    data: {
      datasets: [
        {
          label: "Ряд (" + terms + " членов)",
          data: series,
          borderColor: "#007b83",
          borderWidth: 3,
        },
        {
          label: "Math.log",
          data: exact,
          borderColor: "#d34820",
          borderDash: [6, 4],
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: true,
      plugins: {
        legend: { display: true },
        title: { display: true, text: "F(x) = ln((x+1)/(x−1))" },
        subtitle: {
          display: true,
          text: "x > 1; чем больше членов, тем точнее сумма ряда",
        },
      },
      scales: {
        x: { type: "linear", title: { display: true, text: "x" } },
        y: { beginAtZero: true, title: { display: true, text: "F(x)" } },
      },
    },
    plugins: [
      {
        id: "whiteBackground",
        beforeDraw(chart) {
          const context = chart.ctx;
          context.save();
          context.globalCompositeOperation = "destination-over";
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, chart.width, chart.height);
          context.restore();
        },
      },
    ],
  });
  document.getElementById("chart-save").disabled = false;
}

document
  .getElementById("math-form")
  .addEventListener("submit", function (event) {
    event.preventDefault();
    drawFunction();
  });

document.getElementById("chart-save").addEventListener("click", function () {
  if (!functionChart) return;
  const link = document.createElement("a");
  link.download = "zoomarket-function.png";
  link.href = functionChart.toBase64Image();
  link.click();
});

drawFunction();
