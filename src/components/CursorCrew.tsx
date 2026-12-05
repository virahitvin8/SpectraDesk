import React, { useEffect } from 'react';

interface CursorCrewProps {
  enabled: boolean;
}

interface CrewMember {
  name: string;
  color: string;
  ink?: string;
}

type UnitKind = 'media' | 'control' | 'box' | 'heading' | 'text';

interface Unit {
  el: HTMLElement;
  kind: UnitKind;
  opacity: string;
  rect: DOMRect;
  text: string;
}

interface LineBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface TypingPlan {
  lines: LineBox[];
  offsets: [number, number][];
  steps: number[];
  chars: number;
}

interface DragBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FrameRef {
  node: HTMLDivElement;
  dim: HTMLSpanElement;
  caret?: HTMLSpanElement;
}

interface BuildTask {
  id: number;
  els: HTMLElement[];
  kind: UnitKind | 'group';
  opacities: string[];
  top: number;
  bottom: number;
  seen: boolean;
  boot: boolean;
  inView: boolean;
  base: number;
  dep: BuildTask | null;
  state: 'todo' | 'active' | 'done';
  anims: Animation[];
  buildDur: number;
  pinned?: boolean;
  drag?: DragBox;
  frame?: FrameRef;
  typing?: TypingPlan;
}

interface Agent {
  member: CrewMember;
  node: HTMLDivElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gx: number;
  gy: number;
  task: BuildTask | null;
  phase: 'idle' | 'travel' | 'select' | 'build';
  t0: number;
  idleSince: number;
  ox: number;
  oy: number;
}

const BLUE = '#2F5BFF';
const INK = '#141414';
const IDLE_FADE = 200;

const DEFAULT_CREW: CrewMember[] = [
  { name: 'Akshit', color: '#10A37F' },
  { name: 'Cleo', color: '#1C9BE6' },
  { name: 'Bruno', color: '#7C5CFF' },
  { name: 'Gael', color: '#F4B400', ink: INK },
  { name: 'Nora', color: '#F25C8A' },
  { name: 'Alma', color: '#E5539B' },
  { name: 'Elio', color: '#F2711C' },
  { name: 'Frida', color: '#4F46E5' },
];

const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace';
const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

const SHADOW_CSS = `
:host { all: initial }
.layer, .page { pointer-events: none; color: ${INK}; font: 500 11px/1.2 ${SANS};
  -webkit-font-smoothing: antialiased; --blue: ${BLUE} }
.layer { position: fixed; inset: 0; overflow: hidden }
.page { position: absolute; inset: 0 }
.cursor { position: absolute; left: 0; top: 0; will-change: transform; opacity: 0;
  transition: opacity .35s ease }
.cursor.on { opacity: 1 }
.cursor svg { display: block; overflow: visible; transform-origin: 2.6px 2.6px; transition: transform .14s ease }
.cursor.drag svg { transform: scale(.86) }
.cursor .ibeam { display: none; position: absolute; left: 0; top: 0 }
.cursor.type .arrow { visibility: hidden }
.cursor.type .ibeam { display: block }
.cursor .plus { display: none; position: absolute; left: 0; top: 0; transform-origin: 9.5px 9.5px }
.cursor.cross .arrow { visibility: hidden }
.cursor.cross .plus { display: block }
.cursor.cross b { left: 21.9px; top: 25.9px }
.caret { position: absolute; left: 0; top: 0; width: 2px; background: var(--blue) }
.cursor b { position: absolute; left: 15px; top: 19px; padding: 2px 5px 3px; border-radius: 3px;
  white-space: nowrap; font: 600 10.5px/1.1 ${SANS}; letter-spacing: .01em }
.frame { position: absolute; left: 0; top: 0; box-sizing: border-box; border: 1px solid var(--blue);
  transition: opacity .3s ease }
.frame.out { opacity: 0 }
.frame > i { position: absolute; width: 6px; height: 6px; box-sizing: border-box; background: #fff;
  border: 1px solid var(--blue) }
.frame > i:nth-of-type(1) { left: -3.5px; top: -3.5px }
.frame > i:nth-of-type(2) { right: -3.5px; top: -3.5px }
.frame > i:nth-of-type(3) { left: -3.5px; bottom: -3.5px }
.frame > i:nth-of-type(4) { right: -3.5px; bottom: -3.5px }
.frame > s { position: absolute; opacity: .75 }
.frame > s:nth-of-type(-n+2) { bottom: 100%; width: 1px; height: 200vh;
  background: repeating-linear-gradient(to top, var(--blue) 0 2px, transparent 2px 5px) }
.frame > s:nth-of-type(1) { left: -1px }
.frame > s:nth-of-type(2) { right: -1px }
.frame > s:nth-of-type(n+3) { right: 100%; width: 200vw; height: 1px;
  background: repeating-linear-gradient(to left, var(--blue) 0 2px, transparent 2px 5px) }
.frame > s:nth-of-type(3) { top: -1px }
.frame > s:nth-of-type(4) { bottom: -1px }
.dim { position: absolute; left: 50%; top: calc(100% + 6px); transform: translateX(-50%); white-space: nowrap;
  background: var(--blue); color: #fff; font: 500 9.5px/1 ${MONO}; padding: 3px 5px 3px; border-radius: 3px }
`;

const SKIP_TAGS = new Set(['script', 'style', 'noscript', 'template', 'link', 'meta', 'title', 'head', 'br', 'wbr', 'source', 'track', 'base', 'slot']);
const MEDIA_TAGS = new Set(['img', 'picture', 'video', 'canvas', 'svg', 'iframe', 'object', 'embed']);
const CONTROL_TAGS = new Set(['button', 'input', 'textarea', 'select', 'progress', 'meter', 'hr']);
const HEADING_RE = /^h[1-6]$/;
const MOVING_PROPS = ['transform', 'translate', 'left', 'right', 'marginLeft', 'marginTop', 'top', 'backgroundPosition'];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const words = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

function alpha(color: string): number {
  if (!color || color === 'transparent') return 0;
  const inner = color.match(/\(([^)]*)\)/);
  if (!inner) return 1;
  const parts = inner[1].split(/[\s,/]+/).filter(Boolean);
  if (!color.startsWith('rgba') && !color.includes('/')) return 1;
  const a = parts[parts.length - 1];
  return a.endsWith('%') ? parseFloat(a) / 100 : parseFloat(a);
}

function hasBox(cs: CSSStyleDeclaration): boolean {
  if (alpha(cs.backgroundColor) > 0.03 || cs.backgroundImage !== 'none') return true;
  if (cs.boxShadow !== 'none') return true;
  return (['Top', 'Right', 'Bottom', 'Left'] as const).some((side) => {
    const key = side.toLowerCase();
    return (
      parseFloat(cs.getPropertyValue(`border-${key}-width`)) > 0 &&
      cs.getPropertyValue(`border-${key}-style`) !== 'none' &&
      alpha(cs.getPropertyValue(`border-${key}-color`)) > 0.05
    );
  });
}

const ownText = (el: HTMLElement) =>
  Array.from(el.childNodes).some((node) => node.nodeType === 3 && /\S/.test(node.nodeValue ?? ''));

function onlyInline(el: HTMLElement): boolean {
  for (const child of Array.from(el.children) as HTMLElement[]) {
    if (SKIP_TAGS.has(child.localName)) continue;
    const display = getComputedStyle(child).display;
    if (display === 'none' || display === 'contents') continue;
    if (!display.startsWith('inline')) return false;
  }
  return true;
}

function movesByItself(el: HTMLElement): boolean {
  return el.getAnimations().some((a) => {
    const effect = a.effect as KeyframeEffect | null;
    if (!effect || effect.getTiming().iterations !== Infinity) return false;
    return effect.getKeyframes().some((k) => MOVING_PROPS.some((p) => p in k));
  });
}

function collect(root: HTMLElement, scope: 'scroll' | 'viewport'): Unit[] {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const units: Unit[] = [];

  const visit = (el: HTMLElement) => {
    const tag = el.localName;
    if (SKIP_TAGS.has(tag) || el.hasAttribute('data-build-crew-host')) return;
    const mark = el.getAttribute('data-build-crew');
    if (mark === 'ignore') return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none') return;
    if (cs.display === 'contents') {
      Array.from(el.children).forEach((c) => visit(c as HTMLElement));
      return;
    }
    if (cs.visibility !== 'visible' || Number(cs.opacity) === 0) return;

    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) {
      if (cs.overflow === 'visible') Array.from(el.children).forEach((c) => visit(c as HTMLElement));
      return;
    }
    if (rect.right <= 0 || rect.left >= vw) return;
    if (scope === 'viewport' && (rect.bottom <= 0 || rect.top >= vh)) return;

    const push = (kind: UnitKind) => units.push({ el, kind, opacity: cs.opacity, rect, text: words(el.textContent) });
    const small = rect.width * rect.height < 52 * 52;

    if (movesByItself(el)) { push('box'); return; }
    if (MEDIA_TAGS.has(tag)) { push(small ? 'control' : 'media'); return; }
    if (CONTROL_TAGS.has(tag) || el.getAttribute('role') === 'button') { push('control'); return; }
    if (mark === 'unit') { push('box'); return; }

    const box = hasBox(cs);
    const text = ownText(el);
    if (text && onlyInline(el)) {
      if (box && rect.height <= 64 && rect.width <= 440) { push('control'); return; }
      const big = HEADING_RE.test(tag) || parseFloat(cs.fontSize) >= 26;
      const short = words(el.textContent).length <= 160;
      push(big && short ? 'heading' : 'text');
      return;
    }
    if (box) {
      const backdrop = rect.width >= vw * 0.9 && rect.height >= vh * 0.75;
      if (/url\(/.test(cs.backgroundImage)) push('media');
      else if (!backdrop) push('box');
    } else if (text) {
      push('text');
    }
    Array.from(el.children).forEach((c) => visit(c as HTMLElement));
  };

  Array.from(root.children).forEach((c) => visit(c as HTMLElement));
  return units;
}

const dragTime = (w: number, h: number) => clamp(170 + Math.hypot(w, h) * 0.32, 220, 650);
const typeTime = (chars: number) => clamp(180 + chars * 11, 280, 1400);

function plan(units: Unit[]): BuildTask[] {
  const groupKey = (el: HTMLElement) => {
    const parent = el.parentElement;
    if (!parent) return null;
    return parent.childElementCount > 1 ? parent : parent.parentElement;
  };
  const smallText = (u: Unit) =>
    (u.kind === 'text' || u.kind === 'control') &&
    u.rect.height <= 44 &&
    u.rect.width <= 360 &&
    u.text.length <= 48 &&
    u.text.length > 0;

  const batches: Unit[][] = [];
  for (const unit of units) {
    const last = batches[batches.length - 1];
    const prev = last?.[last.length - 1];
    if (
      prev &&
      last &&
      smallText(prev) &&
      smallText(unit) &&
      last.length < 10 &&
      groupKey(prev.el) === groupKey(unit.el) &&
      Math.abs(unit.rect.top - prev.rect.top) <= 64 &&
      !prev.el.contains(unit.el)
    ) {
      last.push(unit);
    } else {
      batches.push([unit]);
    }
  }

  const tasks: BuildTask[] = batches.map((batch, id) => {
    const els = batch.map((u) => u.el);
    const kind = batch.length > 1 ? 'group' : batch[0].kind;
    const left = Math.min(...batch.map((u) => u.rect.left));
    const top = Math.min(...batch.map((u) => u.rect.top));
    const right = Math.max(...batch.map((u) => u.rect.right));
    const bottom = Math.max(...batch.map((u) => u.rect.bottom));
    return {
      id,
      els,
      kind,
      opacities: batch.map((u) => u.opacity),
      top: top + window.scrollY,
      bottom: bottom + window.scrollY,
      seen: true,
      boot: true,
      inView: true,
      base: dragTime(Math.min(right - left, 1200), Math.min(bottom - top, 800)),
      dep: null,
      state: 'todo',
      anims: [],
      buildDur: 0,
    };
  });

  const owner = new Map<HTMLElement, BuildTask>();
  tasks.forEach((task) => task.els.forEach((el) => owner.set(el, task)));
  for (const task of tasks) {
    for (let p = task.els[0].parentElement; p; p = p.parentElement) {
      const found = owner.get(p);
      if (found && found !== task) {
        task.dep = found;
        break;
      }
    }
  }
  return tasks.sort((a, b) => Math.round(a.top / 24) - Math.round(b.top / 24) || a.id - b.id);
}

const dragEase = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function dragFrames(el: DOMRect, right0: number, bottom0: number, w: number, h: number): Keyframe[] {
  const frames: Keyframe[] = [];
  for (let i = 0; i <= 16; i++) {
    const e = i / 16;
    const r = clamp((el.right - (right0 + w * e)) / Math.max(1, el.width), 0, 1) * 100;
    const b = clamp((el.bottom - (bottom0 + h * e)) / Math.max(1, el.height), 0, 1) * 100;
    frames.push({ clipPath: `inset(0% ${r.toFixed(3)}% ${b.toFixed(3)}% 0%)`, offset: e });
  }
  return frames;
}

function linesOf(el: HTMLElement): LineBox[] {
  const base = el.getBoundingClientRect();
  const range = el.ownerDocument.createRange();
  range.selectNodeContents(el);
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0.5 && r.height > 0.5);
  rects.sort((a, b) => a.top - b.top || a.left - b.left);
  const lines: LineBox[] = [];
  for (const r of rects) {
    const mid = (r.top + r.bottom) / 2;
    const line = lines.find((l) => mid > l.top && mid < l.bottom);
    if (line) {
      line.left = Math.min(line.left, r.left);
      line.right = Math.max(line.right, r.right);
      line.top = Math.min(line.top, r.top);
      line.bottom = Math.max(line.bottom, r.bottom);
    } else {
      lines.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    }
  }
  return lines
    .map((l) => ({
      left: l.left - base.left,
      top: l.top - base.top,
      right: l.right - base.left,
      bottom: l.bottom - base.top,
    }))
    .sort((a, b) => a.top - b.top);
}

function typingOf(lines: LineBox[], chars: number): TypingPlan {
  const widths = lines.map((l) => Math.max(1, l.right - l.left));
  const sum = widths.reduce((a, b) => a + b, 0);
  let acc = 0;
  const offsets: [number, number][] = widths.map((w) => {
    const o: [number, number] = [acc / sum, (acc + w) / sum];
    acc += w;
    return o;
  });
  const steps = widths.map((w) => Math.max(1, Math.round((chars * w) / sum)));
  return { lines, offsets, steps, chars };
}

const poly = (points: [number, number][], width: number, height: number) =>
  `polygon(${points.map(([x, y]) => `${((x / width) * 100).toFixed(3)}% ${((y / height) * 100).toFixed(3)}%`).join(', ')})`;

function typingFrames(tp: TypingPlan, width: number, height: number): Keyframe[] {
  const pad = 32;
  const L = -pad;
  const R = width + pad;
  const centre = (l: LineBox) => (l.top + l.bottom) / 2;
  const cut = (i: number) => (centre(tp.lines[i - 1]) + centre(tp.lines[i])) / 2;
  const frames: Keyframe[] = [];
  tp.lines.forEach((line, i) => {
    const top = i === 0 ? -pad : cut(i);
    const bottom = i === tp.lines.length - 1 ? height + pad : cut(i + 1);
    const shape = (x: number) => poly([[L, -pad], [R, -pad], [R, top], [x, top], [x, bottom], [L, bottom]], width, height);
    frames.push({ clipPath: shape(line.left), offset: tp.offsets[i][0], easing: `steps(${tp.steps[i]}, end)` });
    frames.push({ clipPath: shape(line.right + 2), offset: tp.offsets[i][1] });
  });
  frames.push({ clipPath: poly([[L, -pad], [R, -pad], [R, height + pad], [R, height + pad], [R, height + pad], [L, height + pad]], width, height), offset: 1 });
  return frames;
}

function caretAt(tp: TypingPlan, p: number) {
  const last = tp.lines.length - 1;
  for (let i = 0; i <= last; i++) {
    const [a, b] = tp.offsets[i];
    if (p > b && i < last) continue;
    const local = b > a ? clamp((p - a) / (b - a), 0, 1) : 1;
    const q = Math.floor(local * tp.steps[i]) / tp.steps[i];
    const line = tp.lines[i];
    const h = line.bottom - line.top;
    return { x: line.left + (line.right - line.left) * q, top: line.top + h * 0.12, bottom: line.bottom - h * 0.08 };
  }
  return { x: 0, top: 0, bottom: 0 };
}

const IBEAM = (fill: string) =>
  `<svg class="ibeam" width="14" height="22" viewBox="0 0 14 22" aria-hidden="true"><path d="M3.5 2.5h7M7 2.5v17M3.5 19.5h7" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/><path d="M3.5 2.5h7M7 2.5v17M3.5 19.5h7" fill="none" stroke="${fill}" stroke-width="2" stroke-linecap="round"/></svg>`;
const IBEAM_X = 7;
const IBEAM_Y = 11;

const CROSS = (fill: string) =>
  `<svg class="plus" width="19" height="19" viewBox="0 0 19 19" aria-hidden="true"><path d="M9.5 2.5v14M2.5 9.5h14" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/><path d="M9.5 2.5v14M2.5 9.5h14" fill="none" stroke="${fill}" stroke-width="2.2" stroke-linecap="round"/></svg>`;
const CROSS_C = 9.5;

const CURSOR_SVG = (fill: string) =>
  `<svg class="arrow" width="21" height="21" viewBox="0 0 21 21" aria-hidden="true"><path d="M3.7 2.5 18.9 8.4c1 .4.9 1.8-.1 2.1l-6.6 1.8-1.8 6.6c-.3 1-1.7 1.1-2.1.1L2.5 3.7c-.4-.8.4-1.6 1.2-1.2" fill="${fill}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const TIP = 2.6;

export const CursorCrew: React.FC<CursorCrewProps> = ({ enabled }) => {
  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.innerWidth <= 720) return;

    const root = document.querySelector('.shell') as HTMLElement | null;
    if (!root) return;

    const scope: 'scroll' | 'viewport' = 'scroll';
    const duration = 3800;
    const speed = 1.1;
    const textMode = 'type';
    const names = true;
    const keepCursors = true;
    const stayAfterBuild = false;
    const guides = true;
    const crosshair = true;
    const delay = 120;

    const units = collect(root, scope);
    if (!units.length) return;
    const tasks = plan(units);

    const w0 = window.innerWidth;
    const h0 = window.innerHeight;
    tasks.forEach((t) => {
      t.inView = t.els.some((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > 0 && r.top < h0 && r.right > 0 && r.left < w0;
      });
      t.seen = t.boot = t.inView;
    });

    const holds = new Map<HTMLElement, Animation>();
    tasks.forEach((task) =>
      task.els.forEach((el) =>
        holds.set(el, el.animate({ opacity: [0, 0] }, { duration: 1, fill: 'forwards' })),
      ),
    );
    const release = (el: HTMLElement) => {
      holds.get(el)?.cancel();
      holds.delete(el);
    };

    const host = document.createElement('div');
    host.setAttribute('data-build-crew-host', '');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText =
      'position:absolute;left:0;top:0;width:100%;height:0;overflow:hidden;overflow:clip;z-index:2147483647;pointer-events:none;overflow-anchor:none;';
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>${SHADOW_CSS}</style><div class="page"></div><div class="layer"></div>`;
    const pageLayer = shadow.querySelector('.page') as HTMLDivElement;
    const stage = shadow.querySelector('.layer') as HTMLDivElement;
    document.body.appendChild(host);

    let hostHeight = 0;
    let origin = { left: 0, top: 0 };
    const measure = () => {
      const box = host.getBoundingClientRect();
      origin = { left: box.left, top: box.top };
      const pageHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
      const height = pageHeight - (box.top + window.scrollY);
      if (Math.abs(height - hostHeight) > 1) {
        hostHeight = height;
        host.style.height = `${Math.max(0, height)}px`;
      }
    };
    measure();

    const first = tasks.filter((t) => t.boot);
    const count = Math.min(DEFAULT_CREW.length, Math.max(first.length, 6));
    const members = DEFAULT_CREW.slice(0, count);
    const estimate = first.reduce((sum, t) => sum + 260 + 80 + t.base, 0) / members.length;
    const loadRate = clamp(estimate / Math.max(1000, duration), 1, 6) * Math.max(0.1, speed);
    const scrollRate = Math.max(loadRate, 1.7 * Math.max(0.1, speed));
    let rate = loadRate;

    const vw = () => window.innerWidth;
    const vh = () => window.innerHeight;

    const agents: Agent[] = members.map((member) => {
      const node = document.createElement('div');
      node.className = 'cursor';
      node.innerHTML = `${CURSOR_SVG(member.color)}${IBEAM(member.color)}${crosshair ? CROSS(member.color) : ''}${names ? '<b></b>' : ''}`;
      const tag = node.querySelector('b');
      if (tag) {
        tag.textContent = member.name;
        tag.style.background = member.color;
        tag.style.color = member.ink ?? '#fff';
      }
      stage.appendChild(node);
      const x = vw() * (0.1 + Math.random() * 0.8);
      const y = vh() * (0.12 + Math.random() * 0.62);
      node.style.transform = `translate3d(${x - TIP}px, ${y - TIP}px, 0)`;
      if (keepCursors) {
        node.classList.add('on');
        node.animate({ opacity: [0, 1] }, { duration: 350, delay, easing: 'ease', fill: 'backwards' });
      }
      return { member, node, x, y, vx: 0, vy: 0, gx: x, gy: y, task: null, phase: 'idle', t0: 0, idleSince: 0, ox: 0, oy: 0 };
    });

    const closing: { node: HTMLDivElement; at: number }[] = [];

    const rectOf = (task: BuildTask): DOMRect => {
      if (task.els.length === 1) return task.els[0].getBoundingClientRect();
      let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
      for (const el of task.els) {
        const rc = el.getBoundingClientRect();
        l = Math.min(l, rc.left);
        t = Math.min(t, rc.top);
        r = Math.max(r, rc.right);
        b = Math.max(b, rc.bottom);
      }
      return new DOMRect(l, t, r - l, b - t);
    };

    const dragOf = (r: DOMRect): DragBox => {
      const x0 = clamp(r.left, 6, vw() - 6);
      const y0 = clamp(r.top, 6, vh() - 6);
      const x1 = clamp(r.left + r.width, x0 + 6, vw() - 6);
      const y1 = clamp(r.top + r.height, y0 + 6, vh() - 6);
      return { x: x0 - r.left, y: y0 - r.top, w: x1 - x0, h: y1 - y0 };
    };

    const pinnedToScreen = (el: HTMLElement) => {
      for (let e: HTMLElement | null = el; e && e !== document.body; e = e.parentElement) {
        const pos = getComputedStyle(e).position;
        if (pos === 'fixed' || pos === 'sticky') return true;
      }
      return false;
    };

    const place = (task: BuildTask, r: DOMRect, e: number) => {
      const f = task.frame;
      const d = task.drag;
      if (!f || !d) return;
      const dx = task.pinned ? 0 : origin.left;
      const dy = task.pinned ? 0 : origin.top;
      f.node.style.transform = `translate3d(${r.left + d.x - dx - 0.5}px, ${r.top + d.y - dy - 0.5}px, 0)`;
      f.node.style.width = `${Math.max(1, d.w * e) + 1}px`;
      f.node.style.height = `${Math.max(1, d.h * e) + 1}px`;
      f.dim.textContent = `${Math.round(d.w * e)} \u00D7 ${Math.round(d.h * e)}`;
    };

    const openFrame = (task: BuildTask, r: DOMRect) => {
      const node = document.createElement('div');
      node.className = 'frame';
      node.innerHTML = `${guides ? '<s></s><s></s><s></s><s></s>' : ''}<i></i><i></i><i></i><i></i><span class="dim"></span>`;
      task.pinned = task.els.some(pinnedToScreen);
      (task.pinned ? stage : pageLayer).appendChild(node);
      task.drag = task.typing ? { x: 0, y: 0, w: r.width, h: r.height } : dragOf(r);
      let caret: HTMLSpanElement | undefined;
      if (task.typing) {
        caret = document.createElement('span');
        caret.className = 'caret';
        node.appendChild(caret);
      }
      task.frame = { node, dim: node.querySelector('.dim') as HTMLSpanElement, caret };
      place(task, r, task.typing ? 1 : 0);
    };

    const prepare = (task: BuildTask) => {
      task.typing = undefined;
      if (textMode !== 'type' || (task.kind !== 'heading' && task.kind !== 'text') || task.els.length !== 1) return;
      const el = task.els[0];
      if (getComputedStyle(el).display === 'inline') return;
      const chars = words(el.textContent).length;
      const lines = chars ? linesOf(el) : [];
      if (lines.length) task.typing = typingOf(lines, chars);
    };

    const put = (agent: Agent) => {
      const task = agent.task;
      const anchored = !!task && !task.pinned && (agent.phase === 'select' || agent.phase === 'build');
      const layer = anchored ? pageLayer : stage;
      if (agent.node.parentNode !== layer) layer.appendChild(agent.node);
      const dx = anchored ? origin.left : 0;
      const dy = anchored ? origin.top : 0;
      const look = agent.node.classList;
      const hx = look.contains('type') ? IBEAM_X : look.contains('cross') ? CROSS_C : TIP;
      const hy = look.contains('type') ? IBEAM_Y : look.contains('cross') ? CROSS_C : TIP;
      agent.node.style.transform = `translate3d(${agent.x - dx - hx}px, ${agent.y - dy - hy}px, 0)`;
    };

    const closeFrame = (task: BuildTask, now: number) => {
      if (!task.frame) return;
      task.frame.node.classList.add('out');
      closing.push({ node: task.frame.node, at: now + 320 });
      task.frame = undefined;
    };

    const owner = new Map<HTMLElement, BuildTask>();
    const visibleSet = new Set<HTMLElement>();
    tasks.forEach((t) => t.els.forEach((el) => owner.set(el, t)));
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        const task = owner.get(el);
        if (!task) continue;
        if (entry.isIntersecting) visibleSet.add(el);
        else visibleSet.delete(el);
        task.inView = task.els.some((e) => visibleSet.has(e));
        if (task.inView) task.seen = true;
      }
    }, { root: document });
    owner.forEach((_, el) => io.observe(el));

    const settle = (task: BuildTask) => {
      task.state = 'done';
      task.els.forEach((el) => io.unobserve(el));
    };

    const startBuild = (task: BuildTask, r: DOMRect) => {
      if (task.typing) {
        const el = task.els[0];
        task.buildDur = typeTime(task.typing.chars) / rate;
        if (el.isConnected) {
          const own = el.getBoundingClientRect();
          const anim = el.animate(typingFrames(task.typing, own.width, own.height), { duration: 1000, fill: 'both' });
          anim.pause();
          anim.currentTime = 0;
          task.anims.push(anim);
          release(el);
        }
        return;
      }
      const d = task.drag ?? dragOf(r);
      task.drag = d;
      task.buildDur = dragTime(d.w, d.h) / rate;
      const right0 = r.left + d.x;
      const bottom0 = r.top + d.y;
      task.els.forEach((el) => {
        if (!el.isConnected) return;
        const anim = el.animate(dragFrames(el.getBoundingClientRect(), right0, bottom0, d.w, d.h), { duration: 1000, fill: 'both' });
        anim.pause();
        anim.currentTime = 0;
        task.anims.push(anim);
        release(el);
      });
    };

    const scrub = (task: BuildTask, e: number) => {
      for (const anim of task.anims) anim.currentTime = e * 1000;
    };

    const finishBuild = (task: BuildTask, now: number) => {
      task.anims.forEach((a) => a.cancel());
      task.anims = [];
      task.els.forEach(release);
      settle(task);
      closeFrame(task, now);
    };

    const revealNow = (task: BuildTask, fade = true) => {
      task.anims.forEach((a) => a.cancel());
      task.anims = [];
      if (task.state !== 'done') {
        task.els.forEach((el, i) => {
          if (fade && holds.has(el)) el.animate([{ opacity: 0 }, { opacity: task.opacities[i] }], { duration: 320, easing: 'ease-out' });
          release(el);
        });
        settle(task);
      }
      if (task.frame) closeFrame(task, performance.now());
    };

    const available = (): BuildTask | undefined => {
      for (const t of tasks) {
        if (t.state !== 'todo' || !t.seen || !t.inView) continue;
        let pick = t;
        for (let d = t.dep; d; d = d.dep) if (d.state !== 'done') pick = d;
        if (pick.state === 'todo') return pick;
      }
      return undefined;
    };

    const anchor = (task: BuildTask, r: DOMRect) => {
      if (task.typing) {
        const line = task.typing.lines[0];
        return { x: r.left + line.left, y: r.top + (line.top + line.bottom) / 2 };
      }
      const d = task.drag ?? dragOf(r);
      return { x: r.left + d.x, y: r.top + d.y };
    };

    const hold = (a: Agent) => {
      a.gx = a.x;
      a.gy = a.y;
      a.vx = a.vy = 0;
    };

    const start = performance.now() + delay;
    let last = performance.now();
    let raf = 0;
    let state: 'run' | 'ending' | 'gone' = 'run';
    let endAt = 0;
    let booting = true;
    let strandedAt = 0;

    const cleanup = () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('keydown', onKey);
      host.remove();
    };

    const finish = () => {
      if (state === 'gone') return;
      state = 'gone';
      cleanup();
    };

    const skip = () => {
      if (state !== 'run') return;
      tasks.forEach((task) => revealNow(task));
      agents.forEach((a) => {
        a.task = null;
        a.phase = 'idle';
        a.node.classList.remove('drag', 'type', 'cross');
        a.node.classList.remove('on');
        hold(a);
      });
      state = 'ending';
      endAt = performance.now() - 200;
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') skip();
    };
    window.addEventListener('keydown', onKey);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (now < start) return;

      if (booting && first.every((t) => t.state === 'done')) {
        booting = false;
        rate = scrollRate;
      }

      if (state === 'run') {
        const waiting = agents.filter((a) => !a.task).sort((a, b) => a.idleSince - b.idleSince);
        for (const agent of waiting) {
          const task = available();
          if (!task) break;
          if (!task.els.some((el) => el.isConnected)) { settle(task); continue; }
          task.state = 'active';
          prepare(task);
          agent.task = task;
          agent.phase = 'travel';
          agent.t0 = now;
          agent.node.classList.add('on');
        }
      }

      const travelMax = 700 / Math.sqrt(rate);
      const selectTime = 80 / rate;
      const omega = 2 * Math.PI * 2.8 * Math.sqrt(Math.min(rate, 3));

      measure();
      const rects = new Map<BuildTask, DOMRect>();
      for (const agent of agents) if (agent.task) rects.set(agent.task, rectOf(agent.task));

      const W = vw();
      const H = vh();

      for (const agent of agents) {
        const task = agent.task;
        let tx = agent.gx;
        let ty = agent.gy;

        if (task) {
          const r = rects.get(task)!;
          const a = anchor(task, r);
          tx = a.x;
          ty = a.y;

          if (agent.phase === 'travel') {
            if (Math.hypot(a.x - agent.x, a.y - agent.y) < 4 || now - agent.t0 > travelMax) {
              agent.phase = 'select';
              agent.t0 = now;
              openFrame(task, r);
              agent.node.classList.add(task.typing ? 'type' : 'drag');
              if (crosshair && !task.typing) agent.node.classList.add('cross');
            }
          } else if (agent.phase === 'select') {
            agent.x = agent.gx = tx = a.x;
            agent.y = agent.gy = ty = a.y;
            agent.vx = agent.vy = 0;
            place(task, r, task.typing ? 1 : 0);
            if (now - agent.t0 >= selectTime) {
              startBuild(task, r);
              agent.phase = 'build';
              agent.t0 = now;
              agent.ox = agent.x - a.x;
              agent.oy = agent.y - a.y;
            }
          } else if (agent.phase === 'build') {
            const p = clamp((now - agent.t0) / task.buildDur, 0, 1);
            const settleIn = 1 - Math.min(1, p * 5);
            let cx: number;
            let cy: number;
            if (task.typing) {
              scrub(task, p);
              place(task, r, 1);
              const c = caretAt(task.typing, p);
              if (task.frame?.caret) {
                task.frame.caret.style.transform = `translate3d(${c.x}px, ${c.top}px, 0)`;
                task.frame.caret.style.height = `${c.bottom - c.top}px`;
              }
              cx = a.x;
              cy = a.y;
            } else {
              const e = dragEase(p);
              const d = task.drag!;
              scrub(task, e);
              place(task, r, e);
              cx = r.left + d.x + d.w * e + agent.ox * settleIn;
              cy = r.top + d.y + d.h * e + agent.oy * settleIn;
            }
            if (dt > 0) {
              agent.vx = (cx - agent.x) / dt;
              agent.vy = (cy - agent.y) / dt;
            }
            agent.x = agent.gx = tx = cx;
            agent.y = agent.gy = ty = cy;
            if (p >= 1) {
              finishBuild(task, now);
              agent.task = null;
              agent.phase = 'idle';
              agent.idleSince = now;
              agent.node.classList.remove('drag', 'type', 'cross');
              agent.gx = tx = agent.x + agent.vx * 0.06;
              agent.gy = ty = agent.y + agent.vy * 0.06;
            } else {
              put(agent);
              continue;
            }
          }
        } else if (!keepCursors && now - agent.idleSince > IDLE_FADE && agent.node.classList.contains('on')) {
          agent.node.classList.remove('on');
          hold(agent);
        }

        if (!agent.task && !agent.node.classList.contains('on')) continue;
        tx = clamp(tx, -40, W + 40);
        ty = clamp(ty, -40, H + 40);
        const ease = 1 - Math.exp(-dt / 0.05);
        agent.gx += (tx - agent.gx) * ease;
        agent.gy += (ty - agent.gy) * ease;
        const k = omega * omega;
        const c = 2 * omega;
        const n = Math.ceil(dt / (1 / 240));
        const h = dt / n;
        for (let s = 0; s < n; s++) {
          agent.vx += (k * (agent.gx - agent.x) - c * agent.vx) * h;
          agent.vy += (k * (agent.gy - agent.y) - c * agent.vy) * h;
          agent.x += agent.vx * h;
          agent.y += agent.vy * h;
        }
        put(agent);
      }

      while (closing.length && closing[0].at <= now) closing.shift()?.node.remove();

      if (state === 'run' && agents.every((a) => !a.task)) {
        if (!available()) {
          if (!strandedAt) strandedAt = now;
          else if (now - strandedAt > 600) {
            strandedAt = 0;
            let below = false;
            for (const t of tasks) {
              if (t.state !== 'todo') continue;
              const r = rectOf(t);
              if (r.top >= H) below = true;
            }
            if (!below) tasks.forEach((t) => { if (t.state === 'todo') revealNow(t, false); });
          }
        } else {
          strandedAt = 0;
        }
      }

      if (state === 'run' && tasks.every((t) => t.state === 'done')) {
        state = 'ending';
        endAt = now;
        agents.forEach((a) => {
          a.node.classList.remove('drag', 'type', 'cross');
          if (!stayAfterBuild) a.node.classList.remove('on');
        });
      }
      if (state === 'ending' && now - endAt > 600) finish();
    };

    raf = requestAnimationFrame(tick);

    return () => {
      tasks.forEach((t) => {
        t.anims.forEach((a) => a.cancel());
        t.els.forEach(release);
      });
      holds.forEach((h) => h.cancel());
      holds.clear();
      cleanup();
    };
  }, [enabled]);

  return null;
};
