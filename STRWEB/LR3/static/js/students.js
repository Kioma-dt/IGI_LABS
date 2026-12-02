// Function-style
function PersonPrototype(firstName, lastName) {
  this.firstName = firstName;
  this.lastName = lastName;
}
PersonPrototype.prototype.getFirstName = function () {
  return this.firstName;
};
PersonPrototype.prototype.setFirstName = function (value) {
  this.firstName = value.trim();
};
PersonPrototype.prototype.getLastName = function () {
  return this.lastName;
};
PersonPrototype.prototype.setLastName = function (value) {
  this.lastName = value.trim();
};
PersonPrototype.prototype.getFullName = function () {
  return this.getFirstName() + " " + this.getLastName();
};

function StudentPrototype(firstName, lastName, schoolClass) {
  PersonPrototype.call(this, firstName, lastName);
  this.schoolClass = schoolClass;
}
StudentPrototype.prototype = Object.create(PersonPrototype.prototype);
StudentPrototype.prototype.constructor = StudentPrototype;
StudentPrototype.prototype.getSchoolClass = function () {
  return this.schoolClass;
};
StudentPrototype.prototype.setSchoolClass = function (value) {
  this.schoolClass = value.trim();
};
StudentPrototype.prototype.addFromForm = function (form, students) {
  const student = new StudentPrototype("", "", "");
  student.setFirstName(form.elements.firstName.value);
  student.setLastName(form.elements.lastName.value);
  student.setSchoolClass(form.elements.schoolClass.value);
  students.push(student);
};
StudentPrototype.prototype.showAll = function (students, element) {
  element.replaceChildren();
  for (const student of students) {
    const item = document.createElement("li");
    item.textContent = student.getFullName() + " — " + student.getSchoolClass();
    element.appendChild(item);
  }
};
StudentPrototype.prototype.showNamesakes = function (students, element) {
  const groups = [];
  const checked = [];
  for (let i = 0; i < students.length; i++) {
    const surname = students[i].getLastName().trim().toLocaleLowerCase("ru");
    if (checked.includes(surname)) continue;
    checked.push(surname);
    const matches = [];
    for (let j = 0; j < students.length; j++) {
      if (
        students[j].getLastName().trim().toLocaleLowerCase("ru") === surname
      ) {
        matches.push(
          students[j].getFullName() + " (" + students[j].getSchoolClass() + ")",
        );
      }
    }
    if (matches.length > 1)
      groups.push(students[i].getLastName() + ": " + matches.join(", "));
  }
  element.textContent = groups.length
    ? groups.join("; ")
    : "Однофамильцев нет.";
};

// Class-style
class Person {
  constructor(firstName, lastName) {
    this._firstName = firstName;
    this._lastName = lastName;
  }
  get firstName() {
    return this._firstName;
  }
  set firstName(value) {
    this._firstName = value.trim();
  }
  get lastName() {
    return this._lastName;
  }
  set lastName(value) {
    this._lastName = value.trim();
  }
  getFullName() {
    return this.firstName + " " + this.lastName;
  }
}

class Student extends Person {
  constructor(firstName, lastName, schoolClass) {
    super(firstName, lastName);
    this._schoolClass = schoolClass;
  }
  get schoolClass() {
    return this._schoolClass;
  }
  set schoolClass(value) {
    this._schoolClass = value.trim();
  }
  addFromForm(form, students) {
    const student = new Student("", "", "");
    student.firstName = form.elements.firstName.value;
    student.lastName = form.elements.lastName.value;
    student.schoolClass = form.elements.schoolClass.value;
    students.push(student);
  }
  showAll(students, element) {
    element.replaceChildren();
    for (const student of students) {
      const item = document.createElement("li");
      item.textContent = student.getFullName() + " — " + student.schoolClass;
      element.appendChild(item);
    }
  }
  showNamesakes(students, element) {
    const groups = [];
    const checked = [];
    for (let i = 0; i < students.length; i++) {
      const surname = students[i].lastName.trim().toLocaleLowerCase("ru");
      if (checked.includes(surname)) continue;
      checked.push(surname);
      const matches = [];
      for (let j = 0; j < students.length; j++) {
        if (students[j].lastName.trim().toLocaleLowerCase("ru") === surname) {
          matches.push(
            students[j].getFullName() + " (" + students[j].schoolClass + ")",
          );
        }
      }
      if (matches.length > 1)
        groups.push(students[i].lastName + ": " + matches.join(", "));
    }
    element.textContent = groups.length
      ? groups.join("; ")
      : "Однофамильцев нет.";
  }
}

const prototypeStudents = [
  new StudentPrototype("Иван", "Иванов", "5А"),
  new StudentPrototype("Анна", "Петрова", "6Б"),
  new StudentPrototype("Пётр", "Иванов", "7А"),
];
const classStudents = [
  new Student("Иван", "Иванов", "5А"),
  new Student("Анна", "Петрова", "6Б"),
  new Student("Пётр", "Иванов", "7А"),
];

const prototypeActions = new StudentPrototype("", "", "");
const classActions = new Student("", "", "");
const studentMode = document.getElementById("student-mode");

function currentStudents() {
  return studentMode.value === "prototype" ? prototypeStudents : classStudents;
}
function currentActions() {
  return studentMode.value === "prototype" ? prototypeActions : classActions;
}

function renderStudents() {
  currentActions().showAll(
    currentStudents(),
    document.getElementById("student-list"),
  );
  document.getElementById("student-result").textContent = "";
}

studentMode.addEventListener("change", renderStudents);

document
  .getElementById("student-form")
  .addEventListener("submit", function (event) {
    event.preventDefault();
    if (
      !this.elements.firstName.value.trim() ||
      !this.elements.lastName.value.trim()
    )
      return;

    currentActions().addFromForm(this, currentStudents());
    this.reset();
    renderStudents();
  });

document
  .getElementById("find-namesakes")
  .addEventListener("click", function () {
    currentActions().showNamesakes(
      currentStudents(),
      document.getElementById("student-result"),
    );
  });
renderStudents();
