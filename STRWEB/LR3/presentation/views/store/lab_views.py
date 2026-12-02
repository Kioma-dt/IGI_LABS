from django.views.generic import ListView
from apps.common.models import Contact


class EmployeesView(ListView):
    template_name = "store/lab/employees.html"
    context_object_name = "employees"

    def get_queryset(self):
        employees = Contact.objects.filter(
            type=Contact.ContactType.EMPLOYEE, is_deleted=False,
        ).order_by("employee_name")
        # В старых контактах имя записано как «Имя Фамилия», новые ФИО — с фамилии.
        for employee in employees:
            parts = employee.employee_name.split()
            employee.lab_surname = parts[-1] if len(parts) == 2 else (parts[0] if parts else "")
        return employees
