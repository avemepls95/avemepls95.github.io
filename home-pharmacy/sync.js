// Общий список в приватной репе GitHub: чтение и запись файла, слияние правок с двух телефонов.
(function (root) {
  "use strict";

  const API = "https://api.github.com/repos/avemepls95/home-pharmacy-data";
  const FILE = "meds.json";
  const APP = "home-pharmacy";
  const VERSION = 1;
  // Подвисший запрос через 20 с прерывается, список сверяется при следующей попытке.
  const TIMEOUT = 20000;

  const encode = (text) => {
    let s = "";
    for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b);
    return btoa(s);
  };
  const decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

  const sameMed = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // Одинаковы ли два списка. Порядок лекарств не важен, записи должны быть после MEDS.clean.
  function same(a, b) {
    const ids = Object.keys(a);
    return ids.length === Object.keys(b).length && ids.every((id) => id in b && sameMed(a[id], b[id]));
  }

  // Список после слияния: remote и поверх него то, что поменялось на этом телефоне с прошлой сверки (base).
  // Одно и то же лекарство поменяли оба: остаётся правка этого телефона, она отправляется последней.
  // Один удалил, другой в это время поменял: лекарство остаётся.
  function merge(base, local, remote) {
    const out = { ...remote };
    for (const id of new Set([...Object.keys(base), ...Object.keys(local)])) {
      const was = base[id];
      const now = local[id];
      if (sameMed(was, now)) continue;
      if (now) out[id] = now;
      else if (sameMed(was, remote[id])) delete out[id];
    }
    return out;
  }

  const headers = (token) => ({ Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" });

  // Чем кончился неудачный запрос: "auth" ключ не подходит, "limit" слишком много запросов, "rights" нет права
  // на запись, иначе код ответа GitHub.
  function failure(res) {
    if (res.status === 401) return "auth";
    if (res.status === 429 || (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0")) return "limit";
    if (res.status === 403) return "rights";
    return res.status;
  }

  // Общий список. { meds, sha, etag }, { same: true }, если с прошлого раза (etag) он не менялся,
  // { meds: null }, если файла ещё нет, или { error }.
  async function pull(token, etag, fetchFn = (url, init) => fetch(url, init)) {
    const init = () => ({ headers: headers(token), cache: "no-store", signal: AbortSignal.timeout(TIMEOUT) });
    try {
      const request = init();
      if (etag) request.headers["If-None-Match"] = etag;
      const res = await fetchFn(`${API}/contents/${FILE}`, request);
      if (res.status === 304) return { same: true };
      if (res.status === 404) {
        // Без доступа к приватной репе GitHub тоже отвечает 404, поэтому проверяется сама репа.
        const repo = await fetchFn(API, init());
        if (repo.ok) return { meds: null };
        return { error: repo.status === 404 ? "access" : failure(repo) };
      }
      if (!res.ok) return { error: failure(res) };
      const file = await res.json();
      let body;
      try {
        body = JSON.parse(decode(file.content));
      } catch {
        return { error: "format" };
      }
      if (body?.app !== APP || body.version !== VERSION || !body.meds || typeof body.meds !== "object") return { error: "format" };
      return { meds: body.meds, sha: file.sha, etag: res.headers.get("etag") };
    } catch {
      return { error: "network" };
    }
  }

  // Записывает список вместо версии sha (без sha создаёт файл). { sha }, { conflict: true }, если список успел
  // поменять другой телефон, или { error }.
  async function push(token, meds, sha, fetchFn = (url, init) => fetch(url, init)) {
    // Лекарства в порядке кодов, чтобы в истории репы было видно только то, что поменялось.
    const sorted = Object.fromEntries(Object.keys(meds).sort().map((id) => [id, meds[id]]));
    const text = JSON.stringify({ app: APP, version: VERSION, meds: sorted }, null, 2);
    const body = { message: "Правка списка", content: encode(text) };
    if (sha) body.sha = sha;
    try {
      const res = await fetchFn(`${API}/contents/${FILE}`, {
        method: "PUT",
        headers: { ...headers(token), "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT),
      });
      if (res.ok) return { sha: (await res.json()).content.sha };
      // 422 приходит, когда файл без sha создаётся, а другой телефон его уже создал.
      if (res.status === 409 || res.status === 422) return { conflict: true };
      // С ключом только на чтение GitHub отвечает на запись 403 или 404.
      return { error: res.status === 404 ? "rights" : failure(res) };
    } catch {
      return { error: "network" };
    }
  }

  const api = { same, merge, pull, push, encode, decode };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SYNC = api;
})(typeof window !== "undefined" ? window : globalThis);
