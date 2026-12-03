export async function api(path, method = "GET", data) {
  const response = await fetch("/api" + path, {
    method,
    credentials: "include",
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  let result;
  try {
    result = await response.json();
  }
  catch {
    throw new Error("API недоступен. Проверьте запуск Express на порту 3001.");
  }
  if (!response.ok) throw new Error(result.message || "Ошибка запроса");
  return result;
}

export const money = (value) =>
  new Intl.NumberFormat("ru-BY", { style: "currency", currency: "BYN" }).format(
    value || 0,
  );

export function dateInput(value) {
  const date = value ? new Date(value) : new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
