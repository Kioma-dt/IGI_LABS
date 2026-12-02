function calculateAge(birthday, today) {
  let age = today.getFullYear() - birthday.getFullYear();
  if (
    today.getMonth() < birthday.getMonth() ||
    (today.getMonth() === birthday.getMonth() &&
      today.getDate() < birthday.getDate())
  )
    age--;
  return age;
}

const birthdayInput = document.getElementById("id_birth_date");
const birthdayResult = document.getElementById("birthday-result");
const today = new Date();
today.setHours(0, 0, 0, 0);

birthdayInput.max =
  today.getFullYear() +
  "-" +
  String(today.getMonth() + 1).padStart(2, "0") +
  "-" +
  String(today.getDate()).padStart(2, "0");

function checkBirthday() {
  birthdayInput.setCustomValidity("");
  birthdayResult.textContent = "";

  if (!birthdayInput.value) return false;

  const birthday = new Date(birthdayInput.value + "T00:00:00");

  if (Number.isNaN(birthday.getTime()) || birthday > today) {
    birthdayInput.setCustomValidity(
      "Введите дату рождения, не позднее сегодняшней.",
    );
    birthdayResult.textContent = "Дата рождения не может быть в будущем.";
    return false;
  }

  const age = calculateAge(birthday, today);
  if (age < 18) {
    birthdayResult.textContent =
      "Для использования сайта необходимо разрешение родителей.";
    alert(birthdayResult.textContent);
    return false;
  }

  const days = [
    "воскресенье",
    "понедельник",
    "вторник",
    "среда",
    "четверг",
    "пятница",
    "суббота",
  ];
  birthdayResult.textContent =
    "Вам " +
    age +
    " лет. День недели рождения: " +
    days[birthday.getDay()] +
    ".";
  return true;
}

birthdayInput.addEventListener("change", function () {
  checkBirthday();
});

document
  .getElementById("registration-form")
  .addEventListener("submit", function (event) {
    if (!checkBirthday()) {
      event.preventDefault();
      birthdayInput.reportValidity();
    }
  });
