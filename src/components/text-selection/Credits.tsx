'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import styles from './Credits.module.css';

export function Credits() {
  const [open, setOpen] = useState(false);
  return (
    <aside className={styles.root}>
      {open && (
        <section className={styles.panel} aria-label="About this work">
          <header className={styles.panelHeader}>
            <h2>What You See Is What You Do Is What You Get</h2>
            <button className={styles.close} type="button" aria-label="Close credits" onClick={() => setOpen(false)}>
              <X size={15} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </header>
          <p>Inspired by “<a href="https://whatyouseeiswhatyouget.net/" target="_blank" rel="noreferrer">What You See Is What You Get</a>” (2012) by Jonas Lund.</p>
          <p>This adaptation transforms browser-window outlines into the evolving shapes of text selections, exploring the repeated gesture of selecting and copying text.</p>
        </section>
      )}
      <button className={styles.trigger} type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        About / Credits
      </button>
    </aside>
  );
}
