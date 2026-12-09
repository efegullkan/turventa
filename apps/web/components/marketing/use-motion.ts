"use client";

import { useEffect, useRef, useState } from "react";

/** True when the visitor asked their OS for less motion. Timer-driven
 * animations (auto-playing tabs, rolling lists, typing) check this and show
 * their finished state instead of looping. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** Becomes true (and stays true) once the element has scrolled into view. */
export function useInView<T extends HTMLElement>(threshold = 0.25) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView };
}

/** Like useInView but tracks whether the element is currently visible, so
 * loops can pause while off-screen. */
export function useIsVisible<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold });
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

/** Tweens a number toward `target` (ease-out) — used for counters that tick
 * up when a value changes or first appears. */
export function useAnimatedNumber(target: number, duration = 900, start = true): number {
  const [value, setValue] = useState(0);
  const valueRef = useRef(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!start) return;
    if (reduced) {
      valueRef.current = target;
      setValue(target);
      return;
    }
    const from = valueRef.current;
    const startedAt = performance.now();
    let frame = 0;

    function tick(now: number) {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (target - from) * eased;
      valueRef.current = next;
      setValue(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, start, reduced]);

  return value;
}

/** Types `text` out one character at a time once `start` is true. */
export function useTypewriter(text: string, start: boolean, speed = 55): string {
  const [length, setLength] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!start) return;
    if (reduced) {
      setLength(text.length);
      return;
    }
    setLength(0);
    const timer = setInterval(() => {
      setLength((current) => {
        if (current >= text.length) {
          clearInterval(timer);
          return current;
        }
        return current + 1;
      });
    }, speed);
    return () => clearInterval(timer);
  }, [text, start, speed, reduced]);

  return text.slice(0, length);
}

/** Cycles an index 0..count-1 every `interval` ms while `active`. */
export function useCycle(count: number, interval: number, active: boolean): [number, (index: number) => void] {
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!active || reduced || count <= 1) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % count), interval);
    return () => clearInterval(timer);
  }, [count, interval, active, reduced, index]);

  return [index, setIndex];
}

/** Steps a counter up at the given millisecond offsets (from mount), so a
 * small scripted sequence — "row arrives, then gets approved, then the badge
 * flips" — can drive a mock UI. Jumps straight to the last stage when the
 * visitor prefers reduced motion. */
export function useStages(offsets: number[]): number {
  const [stage, setStage] = useState(0);
  const reduced = useReducedMotion();
  const key = offsets.join(",");

  useEffect(() => {
    if (reduced) {
      setStage(offsets.length);
      return;
    }
    setStage(0);
    const timers = offsets.map((offset, index) => setTimeout(() => setStage(index + 1), offset));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduced]);

  return stage;
}
