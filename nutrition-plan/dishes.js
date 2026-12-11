// Мои блюда: списки с архивом и без, поиск по названию, занятое название порции и свободное название.
// dishes: { id: { n название, t состав, p порцией, w вес готового блюда, a момент архива (ISO) } }.
// Блюда плана: скрытые, архив и приёмы пищи, которые ещё стоят в плане.
(function (root) {
  "use strict";

  const isArchived = (dish) => Boolean(dish.a);
  const byTitle = ([, a], [, b]) => a.n.localeCompare(b.n, "ru");

  function listed(dishes) {
    return Object.entries(dishes).filter(([, d]) => !isArchived(d)).sort(byTitle);
  }

  // Сверху блюдо, убранное в архив последним.
  function archived(dishes) {
    return Object.entries(dishes).filter(([, d]) => isArchived(d)).sort(([, a], [, b]) => b.a.localeCompare(a.a));
  }

  // Варианты поля «Блюдо»: блюда вне архива и уже выбранное в приёме пищи блюдо, даже если оно в архиве.
  function choices(dishes, selectedId) {
    return Object.entries(dishes).filter(([id, d]) => !isArchived(d) || id === selectedId).sort(byTitle);
  }

  // Название без учёта регистра. Одноимённые блюда продуктами допустимы, тогда блюдо вне архива находится раньше.
  function byName(dishes, name) {
    const key = name.toLowerCase();
    const found = Object.entries(dishes).filter(([, d]) => d.n.toLowerCase() === key);
    return (found.find(([, d]) => !isArchived(d)) || found[0])?.[0];
  }

  // Другое блюдо порцией, порция которого в составе приёма пищи совпадает с порцией блюда name.
  // keyOf: ключ порции по названию блюда.
  function portionOwner(dishes, exceptId, name, keyOf) {
    const key = keyOf(name);
    return Object.keys(dishes).find((id) => id !== exceptId && dishes[id].p && keyOf(dishes[id].n) === key);
  }

  // Название, которого нет среди блюд, в том числе в архиве: «Торт», потом «Торт 2», «Торт 3».
  function freeName(dishes, name) {
    let candidate = name;
    for (let n = 2; byName(dishes, candidate); n++) candidate = `${name} ${n}`;
    return candidate;
  }

  // Блюда плана: store { код: { a момент архива, x момент удаления } } из np.v1.recipes.
  // Отметки из хранилища raw без битых значений: момент остаётся, только если это дата строкой.
  function planStore(raw) {
    const store = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return store;
    for (const [code, mark] of Object.entries(raw)) {
      const clean = {};
      for (const key of ["a", "x"]) {
        const value = mark?.[key];
        if (typeof value === "string" && !Number.isNaN(Date.parse(value))) clean[key] = value;
      }
      if (clean.a || clean.x) store[code] = clean;
    }
    return store;
  }

  const planHidden = (store, code) => Boolean(store[code]?.a || store[code]?.x);

  // Блюда плана в архиве без удалённых, сверху убранное последним.
  function planArchived(store) {
    return Object.entries(store).filter(([, s]) => s.a && !s.x).sort(([, a], [, b]) => b.a.localeCompare(a.a));
  }

  // Строки экрана архива: мои блюда и блюда плана вместе, сверху убранное последним.
  function archiveRows(dishes, store) {
    const rows = [
      ...archived(dishes).map(([id, d]) => ({ kind: "dish", id, a: d.a })),
      ...planArchived(store).map(([id, s]) => ({ kind: "plan", id, a: s.a })),
    ];
    return rows.sort((a, b) => b.a.localeCompare(a.a));
  }

  // Минуты последнего времени слота: «23:00/23:30» → 23:30.
  function slotEnd(time) {
    const [h, m] = time.split("/").pop().split(":").map(Number);
    return h * 60 + m;
  }

  // Приёмы пищи meals ([{ key, iso, time, code, edited }]) с блюдом code без правки, которые ещё не наступили:
  // день позже today или сегодня со временем слота позже minutes.
  function pendingMeals(meals, code, today, minutes) {
    return meals.filter((m) => m.code === code && !m.edited && (m.iso > today || (m.iso === today && slotEnd(m.time) > minutes)))
      .map((m) => m.key);
  }

  const api = { isArchived, listed, archived, choices, byName, portionOwner, freeName, planStore, planHidden, planArchived, archiveRows, pendingMeals };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.DISHES = api;
})(typeof window !== "undefined" ? window : globalThis);
