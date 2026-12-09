'use client';

import { useEffect, useRef } from 'react';
import { selectionConfig as config } from './config';
import styles from './TextSelection.module.css';
import { createCopySound } from './copySound';
import { Credits } from './Credits';

type Rect = { x: number; y: number; width: number; height: number };
type TextRun = { node: Text; start: number; end: number };
type Round = { rapid: boolean; runs: TextRun[]; anchor: number; target: number; duration: number; elapsed: number; correction: boolean; current: Rect[]; phase: 'drag' | 'hold' | 'rest'; hold: number; rest: number };
const fragments = [
  'The page remembers the shape of a thought after the words have gone.',
  'A hand moves across a sentence, hesitates, and returns to where it began.',
  'What is carried away leaves a space that can be measured but never read.',
  'One line follows another. Between paragraphs there is room to change your mind.',
  'I select this part again, as if repetition could keep it from disappearing.',
  'The copied passage waits somewhere else while its outline remains here.',
  'Some things are held only for a moment. Others overlap until their edges become a place.',
  'An unfinished sentence reaches toward the margin and stops before the next word.',
];
const between = (range: readonly [number, number]) => range[0] + Math.random() * (range[1] - range[0]);
const integer = (range: readonly [number, number]) => Math.round(between(range));

/** Read text-node ranges, never paragraph bounding boxes. Merge only same-line fragments. */
function selectionRects(runs: TextRun[], anchor: number, endpoint: number, origin: DOMRect): Rect[] {
  const low = Math.min(anchor, endpoint), high = Math.max(anchor, endpoint);
  if (low === high) return [];
  const range = document.createRange();
  const pieces: Rect[] = [];
  for (const run of runs) {
    const from = Math.max(low, run.start), to = Math.min(high, run.end);
    if (from >= to) continue;
    range.setStart(run.node, from - run.start);
    range.setEnd(run.node, to - run.start);
    for (const r of Array.from(range.getClientRects())) {
      if (r.width > 0.1 && r.height > 0) pieces.push({ x: r.x - origin.x, y: r.y - origin.y, width: r.width, height: r.height });
    }
  }
  pieces.sort((a, b) => a.y - b.y || a.x - b.x);
  const merged: Rect[] = [];
  for (const r of pieces) {
    const last = merged[merged.length - 1];
    if (last && Math.abs(last.y - r.y) < 0.75 && Math.abs(last.height - r.height) < 0.75 && r.x <= last.x + last.width + 0.75) {
      last.width = Math.max(last.x + last.width, r.x + r.width) - last.x;
    } else merged.push({ ...r });
  }
  return merged;
}

export function TextSelection() {
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current, canvas = canvasRef.current, layout = layoutRef.current;
    if (!stage || !canvas || !layout) return;
    const context = canvas.getContext('2d');
    const archive = document.createElement('canvas');
    const archiveContext = archive.getContext('2d');
    if (!context || !archiveContext) return;
    const sound = createCopySound(config.soundEnabled, config.soundVolume);
    const history: Rect[][] = [];
    let width = 0, height = 0, ratio = 1, round: Round | null = null;
    let frame = 0, lastTime = 0, copied = 0, roundNumber = 0, previousEndpoint = -1;
    let origin = stage.getBoundingClientRect();

    const paint = (ctx: CanvasRenderingContext2D, rects: Rect[]) => {
      ctx.fillStyle = `rgba(127,127,127,${config.fillOpacity})`;
      ctx.strokeStyle = config.strokeColor;
      ctx.lineWidth = config.lineWidth;
      for (const r of rects) {
        ctx.fillRect(r.x, r.y, r.width, r.height);
        ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.width, r.height);
      }
    };
    const rebuildArchive = () => {
      archiveContext.clearRect(0, 0, width, height);
      for (const group of history) paint(archiveContext, group);
    };
    const begin = (): Round => {
      const font = between(config.fontSizePx);
      const leading = font * between(config.lineHeightMultiplier);
      const gap = between(config.paragraphGapPx);
      const column = Math.max(80, Math.min(width - 16, between(config.columnWidthPx), width * between(config.columnViewportFraction)));
      const position = Math.random();
      const zone = position < 0.34 ? 'left' : position < 0.67 ? 'center' : 'right';
      const left = zone === 'left' ? 1 : zone === 'center' ? (width - column) / 2 : width - column - 2;
      layout.style.left = `${left}px`;
      layout.style.top = '0px';
      layout.style.width = `${column}px`;
      layout.style.textAlign = Math.random() < 0.65 ? zone : 'left';
      stage.dataset.placement = zone;
      layout.style.fontSize = `${font}px`;
      layout.style.lineHeight = `${leading}px`;
      layout.replaceChildren();
      const runs: TextRun[] = [];
      let offset = 0;
      const paragraphs = integer(config.paragraphsPerRound);
      for (let i = 0; i < paragraphs; i++) {
        const p = document.createElement('p');
        p.style.marginBottom = `${gap}px`;
        const wanted = Math.max(30, Math.floor(integer(config.paragraphLines) * column / (font * 0.46)));
        let text = '';
        while (text.length < wanted) text += `${fragments[integer([0, fragments.length - 1])]} `;
        text = text.slice(0, wanted).replace(/\s+\S*$/, '') + '.';
        const node = document.createTextNode(text);
        p.append(node); layout.append(p);
        if (i > 0 && p.getBoundingClientRect().bottom - origin.top > height - 16) { p.remove(); break; }
        runs.push({ node, start: offset, end: offset + text.length });
        offset += text.length;
      }
      // Position the measured layout in a balanced top/middle/bottom band.
      const maxTop = Math.max(0, height - layout.getBoundingClientRect().height - 8);
      const vertical = Math.random();
      const verticalZone = vertical < 0.28 ? 'top' : vertical < 0.62 ? 'middle' : 'bottom';
      const topRange: readonly [number, number] = verticalZone === 'top'
        ? [0, maxTop * 0.22]
        : verticalZone === 'middle'
          ? [maxTop * 0.3, maxTop * 0.72]
          : [maxTop * 0.78, maxTop];
      layout.style.top = `${between(topRange)}px`;
      stage.dataset.verticalPlacement = verticalZone;
      const choice = Math.random();
      const gesture = choice < config.rapidParagraphProbability ? 'paragraph' : choice < config.rapidParagraphProbability + config.rapidSweepProbability ? 'sweep' : 'deliberate';
      const rapid = gesture !== 'deliberate';
      let start: number, end: number;
      if (gesture === 'paragraph') {
        const run = runs[integer([0, runs.length - 1])];
        start = run.start; end = run.end;
      } else if (gesture === 'sweep') {
        start = integer([0, Math.floor(offset * 0.12)]);
        end = integer([Math.max(start + 1, Math.floor(offset * 0.78)), offset]);
      } else {
        start = integer([0, Math.floor(offset * 0.55)]);
        end = Math.min(offset, start + integer([25, Math.max(80, Math.floor(offset * 0.65))]));
      }
      const reverse = Math.random() < config.reverseProbability;
      const anchor = reverse ? end : start, target = reverse ? start : end;
      const duration = gesture === 'paragraph' ? between(config.rapidParagraphMs) : gesture === 'sweep' ? between(config.rapidSweepMs) : Math.max(config.slowDragMs[0], Math.min(config.slowDragMs[1], (end - start) / between(config.charactersPerSecond) * 1000));
      previousEndpoint = -1;
      stage.dataset.round = String(++roundNumber);
      stage.dataset.direction = reverse ? 'backward' : 'forward';
      stage.dataset.gesture = gesture;
      stage.dataset.duration = String(Math.round(duration));
      stage.dataset.selectionLength = String(end - start);
      return { rapid, runs, anchor, target, duration, elapsed: 0, correction: !rapid && Math.random() < config.correctionProbability, current: [], phase: 'drag', hold: between(rapid ? config.rapidHoldMs : config.holdBeforeCopyMs), rest: between(config.roundIntervalMs) };

    };
    const resize = () => {
      origin = stage.getBoundingClientRect();
      width = origin.width; height = origin.height;
      ratio = Math.min(window.devicePixelRatio || 1, config.maxPixelRatio);
      for (const surface of [canvas, archive]) { surface.width = Math.round(width * ratio); surface.height = Math.round(height * ratio); }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      archiveContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      rebuildArchive(); round = begin(); lastTime = 0;
    };
    // Piecewise endpoint motion includes hesitation, a short correction, then a faster sweep.
    const progress = (t: number, correction: boolean) => {
      const points = correction ? [[0, 0], [0.3, 0.08], [0.37, 0.68], [0.55, 0.48], [0.78, 0.5], [0.88, 0.93], [1, 1]] : [[0, 0], [0.3, 0.09], [0.38, 0.66], [0.7, 0.69], [0.83, 0.96], [1, 1]];
      for (let i = 1; i < points.length; i++) {
        if (t <= points[i][0]) {
          const [ta, a] = points[i - 1], [tb, b] = points[i];
          const u = (t - ta) / (tb - ta);
          return a + (b - a) * (u * u * (3 - 2 * u));
        }
      }
      return 1;
    };
    const tick = (time: number) => {
      const delta = lastTime ? Math.min(time - lastTime, 80) : 0;
      lastTime = time;
      if (!document.hidden && round) {
        round.elapsed += delta;
        if (round.phase === 'drag') {
          const t = Math.min(1, round.elapsed / round.duration);
          const endpoint = Math.round(round.anchor + (round.target - round.anchor) * (round.rapid ? 1 - (1 - t) ** 3 : progress(t, round.correction)));
          if (endpoint !== previousEndpoint) {
            round.current = selectionRects(round.runs, round.anchor, endpoint, origin);
            previousEndpoint = endpoint;
          }
          if (t === 1) { round.phase = 'hold'; round.elapsed = 0; }
        } else if (round.phase === 'hold' && round.elapsed >= round.hold) {
          history.push(round.current.map(r => ({ ...r })));
          if (history.length > config.historyLimit) history.shift();
          rebuildArchive();
          round.current = []; round.phase = 'rest'; round.elapsed = 0;
          stage.dataset.copies = String(++copied);
          sound.play();
        } else if (round.phase === 'rest' && round.elapsed >= round.rest) round = begin();
        stage.dataset.phase = round.phase;
        stage.dataset.history = String(history.length);
        stage.dataset.activeRects = String(round.current.length);
        context.clearRect(0, 0, width, height);
        context.drawImage(archive, 0, 0, width, height);
        paint(context, round.current);
      }
      frame = requestAnimationFrame(tick);
    };
    resize();
    stage.dataset.ready = 'true';
    const observer = new ResizeObserver(() => {
      const box = stage.getBoundingClientRect();
      if (box.width !== width || box.height !== height) resize();
    });
    observer.observe(stage);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); sound.dispose(); layout.replaceChildren(); delete stage.dataset.ready; };
  }, []);

  return <>
  <main ref={stageRef} className={styles.stage} aria-label="An evolving artwork of invisible text being selected and copied">
    <div ref={layoutRef} className={styles.layout} aria-hidden="true" />
    <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
  </main>
  <Credits />
  </>;
}
