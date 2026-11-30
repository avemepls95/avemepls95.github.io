// Блюда приёма пищи: правка и её блюда, кофе приёма пищи, блюда без продуктов при сохранении, общий текст.
// Правка: { t, mode?, n?, f?, at?, d? }, первое блюдо в t, mode, n, остальные в d: [{ t, mode?, n? }].
(function (root) {
  "use strict";

  const FOODS = typeof module === "object" && module.exports ? require("./foods.js") : root.FOODS;
  // У COFFEE_RE флаг g, поэтому он идёт только в match и replace.
  const { COFFEE_RE } = FOODS;

  function readEdit(edit) {
    const { d, ...rest } = edit;
    const dishes = Array.isArray(d) ? d.filter((x) => typeof x?.t === "string") : [];
    return dishes.length ? { ...rest, d: dishes } : rest;
  }

  const dishOf = ({ t, mode, n }) => ({ t, ...(mode && { mode }), ...(n && { n }) });

  function dishesOf(edit) {
    return [dishOf(edit), ...(edit.d || [])];
  }

  function entryOf(dishes) {
    const [first, ...rest] = dishes;
    return rest.length ? { ...dishOf(first), d: rest.map(dishOf) } : dishOf(first);
  }

  // Кофе из состава.
  const coffeeOf = (comp) => (comp.match(COFFEE_RE) || []).map((c) => c.trim()).join(" ");
  // Состав без кофе и точки в конце.
  const foodOf = (comp) => comp.replace(COFFEE_RE, "").replace(/[\s.]+$/, "").trim();
  const withCoffee = (food, coffee) => (coffee && food ? `${food.replace(/[\s.]+$/, "")}. ${coffee}` : food || coffee);

  // Блоки без еды уходят, их кофе переходит к первому оставшемуся. Если еды нет ни в одном блоке,
  // остаётся первый со своим кофе.
  function compact(comps) {
    const food = comps.map((c, i) => (foodOf(c) ? i : -1)).filter((i) => i >= 0);
    const kept = food.length ? food : [0];
    const coffee = comps.filter((c, i) => !kept.includes(i)).map(coffeeOf).filter(Boolean).join(" ");
    return { kept, coffee };
  }

  const joinTexts = (texts) => texts.filter(Boolean).join(" + ");

  const api = { readEdit, dishesOf, entryOf, coffeeOf, foodOf, withCoffee, compact, joinTexts };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MEALS = api;
})(typeof window !== "undefined" ? window : globalThis);
