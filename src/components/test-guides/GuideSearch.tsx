"use client";

import { useEffect } from "react";

const tidy = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

/** Turns on the topic filter in the server-rendered guide index. Every link works without it. */
export function GuideSearch() {
  useEffect(() => {
    const input = document.querySelector<HTMLInputElement>("#guide-search");
    const status = document.querySelector<HTMLElement>("#guide-count");
    const box = input?.closest<HTMLElement>(".search");
    if (!input || !status || !box) return;
    const items = [...document.querySelectorAll<HTMLAnchorElement>("a[data-key]")].map(
      (a) => [a, tidy(`${a.dataset.key} ${a.textContent}`)] as const,
    );
    const groups = [...document.querySelectorAll<HTMLDetailsElement>(".search-group")];
    const run = () => {
      const query = tidy(input.value);
      let count = 0;
      for (const [link, key] of items) {
        link.hidden = !key.includes(query);
        if (!link.hidden) count++;
      }
      status.textContent = count
        ? `${count.toLocaleString("en-IN")} matching ${count === 1 ? "topic" : "topics"}`
        : "No match. Try a test abbreviation or a shorter name.";
      for (const group of groups) {
        group.hidden = !group.querySelector("a[data-key]:not([hidden])");
        group.open = query.length > 0 && !group.hidden;
      }
    };
    box.hidden = false;
    input.addEventListener("input", run);
    run();
    return () => input.removeEventListener("input", run);
  }, []);
  return null;
}
