const fieldToggle = document.getElementById("field-toggle");
const fieldBuilder = document.getElementById("field-builder");
const fieldContainer = document.getElementById("custom-fields");
let savedFields = [];

try {
  const stored = JSON.parse(localStorage.getItem("zoomarket-fields"));
  if (Array.isArray(stored)) savedFields = stored;
} catch (error) {}

function saveFields() {
  try {
    localStorage.setItem("zoomarket-fields", JSON.stringify(savedFields));
  } catch (error) {
    document.getElementById("field-storage-status").textContent =
      "Браузер не разрешил сохранение полей.";
  }
}

function renderFields() {
  fieldContainer.replaceChildren();

  for (let i = 0; i < savedFields.length; i++) {
    const data = savedFields[i];
    const block = document.createElement("fieldset");
    const legend = document.createElement("legend");

    legend.textContent = "Поле " + (i + 1);
    block.appendChild(legend);

    const previewLabel = document.createElement("label");
    previewLabel.textContent = "Ваша заметка ";

    const preview = document.createElement("input");
    preview.type = "text";

    function updatePreview() {
      preview.name = data.name;
      preview.placeholder = data.placeholder;
      preview.maxLength = Number(data.maxlength);
      preview.value = data.value;
      preview.readOnly = data.readonly;
      preview.disabled = data.disabled;
    }

    updatePreview();

    previewLabel.appendChild(preview);
    block.appendChild(previewLabel);

    const valueControls = {};
    preview.addEventListener("input", function () {
      data.value = preview.value;
      valueControls.value.value = data.value;
      saveFields();
    });

    for (const name of [
      "name",
      "placeholder",
      "maxlength",
      "value",
      "readonly",
      "disabled",
    ]) {
      const label = document.createElement("label");
      label.textContent = name + " ";
      const control = document.createElement("input");
      valueControls[name] = control;

      if (name === "readonly" || name === "disabled") {
        control.type = "checkbox";
        control.checked = data[name];
      } else {
        control.type = name === "maxlength" ? "number" : "text";
        control.value = data[name];
      }

      if (name === "maxlength") {
        control.min = 0;
        control.max = 10000;
      }

      control.addEventListener("input", function () {
        if (
          !control.checkValidity() ||
          (name === "maxlength" && control.value === "")
        )
          return;

        data[name] =
          control.type === "checkbox" ? control.checked : control.value;

        updatePreview();
        saveFields();
      });

      label.appendChild(control);
      block.appendChild(label);
    }

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Удалить это поле";
    remove.addEventListener("click", function () {
      savedFields.splice(i, 1);
      saveFields();
      renderFields();
    });
    block.appendChild(remove);

    fieldContainer.appendChild(block);
  }
}

fieldToggle.checked = savedFields.length > 0;
fieldBuilder.hidden = !fieldToggle.checked;
fieldToggle.addEventListener("change", function () {
  fieldBuilder.hidden = !fieldToggle.checked;
  if (fieldToggle.checked && savedFields.length === 0) addField();
});

function addField() {
  savedFields.push({
    name: "pet_note_" + Date.now(),
    placeholder: "Заметка о питомце",
    maxlength: 100,
    value: "",
    readonly: false,
    disabled: false,
  });
  saveFields();
  renderFields();
}

document.getElementById("field-add").addEventListener("click", addField);

renderFields();

const speechButton = document.getElementById("speak-about");
const speechStatus = document.getElementById("speech-status");
speechButton.addEventListener("click", function () {
  if (
    !("speechSynthesis" in window) ||
    !("SpeechSynthesisUtterance" in window)
  ) {
    speechStatus.textContent = "Этот браузер не поддерживает синтез речи.";
    return;
  }
    
  speechSynthesis.cancel();
  const text =
    document.querySelector('#about-mission [itemprop="description"]') ||
    document.querySelector("#site-main p");
  const speech = new SpeechSynthesisUtterance(text.textContent);
    speech.lang = "ru-RU";
    
  speech.onstart = function () {
    speechStatus.textContent = "Читаем описание магазина…";
  };
  speech.onend = function () {
    speechStatus.textContent = "Чтение завершено.";
  };
  speech.onerror = function () {
    speechStatus.textContent =
      "Не удалось воспроизвести речь. Проверьте наличие голосов в браузере.";
  };
    
    speechStatus.textContent = "Подготовка речи…";
    
  speechSynthesis.speak(speech);
});

window.addEventListener("pagehide", function () {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
});
