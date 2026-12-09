"use client";

import { useEffect, useRef } from "react";
import sizes from "./sizes.json";
import styles from "./ScreenStack.module.css";

export function ScreenStack() {
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;

    const screens = Array.from(main.children) as HTMLElement[];
    const pending = new Set<ReturnType<typeof setTimeout>>();
    let next = 0;

    const schedule = (callback: () => void, delay: number) => {
      const timer = setTimeout(() => {
        pending.delete(timer);
        callback();
      }, delay);
      pending.add(timer);
    };
    const hideAll = () => {
      for (const screen of screens) screen.classList.remove(styles.visible);
    };
    const reveal = () => {
      if (next < screens.length) {
        screens[next++].classList.add(styles.visible);
        schedule(reveal, 100);
        return;
      }
      schedule(hideAll, 10_000);
      schedule(() => {
        next = 0;
        reveal();
      }, 20_000);
    };

    hideAll();
    reveal();
    main.dataset.ready = "true";

    return () => {
      for (const timer of pending) clearTimeout(timer);
      pending.clear();
      hideAll();
      delete main.dataset.ready;
    };
  }, []);

  return (
    <main ref={mainRef} className={styles.stack} aria-label="Overlapping browser windows">
      {sizes.map((_, index) => (
        <div key={index} className={styles.screen} data-screen aria-hidden="true" />
      ))}
    </main>
  );
}
