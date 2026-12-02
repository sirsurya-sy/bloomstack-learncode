"use client";

import { useEffect, useRef, type RefObject } from "react";

import { BLOOM_SOURCE_COLOR } from "@/lib/m3/presets";

interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

interface FooterMouseTrailProps {
  containerRef: RefObject<HTMLElement | null>;
}

const TRAIL_LIFETIME_MS = 680;
const ENTER_SCALE_MS = 170;
const LEAVE_FADE_MS = 230;
const MAX_POINTS = 56;
const MIN_POINT_DISTANCE = 3;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeOutCubic(t: number): number {
  const inv = 1 - clamp01(t);
  return 1 - inv * inv * inv;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim();
  if (!/^#[0-9a-f]{6}$/i.test(clean)) return null;
  return [
    Number.parseInt(clean.slice(1, 3), 16),
    Number.parseInt(clean.slice(3, 5), 16),
    Number.parseInt(clean.slice(5, 7), 16),
  ];
}

function resolveBrushColor(): string {
  if (typeof document === "undefined") return BLOOM_SOURCE_COLOR;
  const styles = getComputedStyle(document.documentElement);
  const container = styles.getPropertyValue("--md-sys-color-primary-container").trim();
  const primary = styles.getPropertyValue("--md-sys-color-primary").trim();

  const rgbContainer = parseHexRgb(container);
  const rgbPrimary = parseHexRgb(primary);
  if (rgbContainer && rgbPrimary) {
    // Tonal blend keeps the brush vividly accented while preserving readable ink contrast on top.
    const ratio = 0.28;
    const r = Math.round(rgbContainer[0] * (1 - ratio) + rgbPrimary[0] * ratio);
    const g = Math.round(rgbContainer[1] * (1 - ratio) + rgbPrimary[1] * ratio);
    const b = Math.round(rgbContainer[2] * (1 - ratio) + rgbPrimary[2] * ratio);
    return `rgb(${r}, ${g}, ${b})`;
  }

  if (container) return container;
  const secondary = styles.getPropertyValue("--md-sys-color-secondary-container").trim();
  if (secondary) return secondary;
  return BLOOM_SOURCE_COLOR;
}

/**
 * Interactive chunky capsule cursor trail rendered on an offscreen-friendly
 * 2D canvas behind footer content, dynamically synced with Material You tokens.
 */
export function FooterMouseTrail({ containerRef }: FooterMouseTrailProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const finePointerQuery = window.matchMedia("(pointer: fine)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const darkSchemeQuery = window.matchMedia("(prefers-color-scheme: dark)");

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let brushColor = resolveBrushColor();

    let points: TrailPoint[] = [];
    let pointerPos: { x: number; y: number } | null = null;
    let pointerInside = false;
    let enterTimestamp = 0;
    let leaveTimestamp = 0;
    let rafId: number | null = null;

    const isAnimationEnabled = () =>
      finePointerQuery.matches && !reducedMotionQuery.matches;

    const clearCanvas = () => {
      ctx.clearRect(0, 0, width, height);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const drawFrame = (now: number) => {
      rafId = null;
      clearCanvas();

      if (!isAnimationEnabled() || !pointerPos || width <= 0 || height <= 0) {
        points = [];
        return;
      }

      let globalOpacity = 1;
      let scale = 1;

      if (pointerInside) {
        const enterProgress = clamp01((now - enterTimestamp) / ENTER_SCALE_MS);
        scale = 0.35 + 0.65 * easeOutCubic(enterProgress);
      } else {
        const leaveProgress = clamp01((now - leaveTimestamp) / LEAVE_FADE_MS);
        if (leaveProgress >= 1) {
          points = [];
          pointerPos = null;
          return;
        }
        const eased = easeOutCubic(leaveProgress);
        globalOpacity = 1 - eased;
        scale = 1 - 0.18 * eased;
      }

      const cutoff = now - TRAIL_LIFETIME_MS;
      const firstValidIdx = points.findIndex((pt) => pt.t >= cutoff);

      const renderPoints: Array<{ x: number; y: number }> = [];

      if (firstValidIdx === -1) {
        // Keep only the stationary circle anchored to the cursor when idle inside.
        points = [];
      } else {
        if (firstValidIdx > 0) {
          const prev = points[firstValidIdx - 1];
          const curr = points[firstValidIdx];
          const span = Math.max(1, curr.t - prev.t);
          const alpha = clamp01((cutoff - prev.t) / span);
          renderPoints.push({
            x: prev.x + (curr.x - prev.x) * alpha,
            y: prev.y + (curr.y - prev.y) * alpha,
          });
        }
        for (let i = firstValidIdx; i < points.length; i++) {
          renderPoints.push({ x: points[i].x, y: points[i].y });
        }
        points = points.slice(firstValidIdx);
      }

      const lastRendered = renderPoints[renderPoints.length - 1];
      if (
        !lastRendered ||
        Math.hypot(pointerPos.x - lastRendered.x, pointerPos.y - lastRendered.y) > 0.5
      ) {
        renderPoints.push({ x: pointerPos.x, y: pointerPos.y });
      }

      const baseDiameter = Math.max(68, Math.min(104, width * 0.1));
      const radius = (baseDiameter * scale) / 2;

      ctx.save();
      ctx.globalAlpha = globalOpacity;
      ctx.fillStyle = brushColor;
      ctx.strokeStyle = brushColor;

      if (renderPoints.length <= 1) {
        const pt = renderPoints[0] ?? pointerPos;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = radius * 2;
        ctx.beginPath();
        ctx.moveTo(renderPoints[0].x, renderPoints[0].y);

        for (let i = 1; i < renderPoints.length - 1; i++) {
          const curr = renderPoints[i];
          const next = renderPoints[i + 1];
          const midX = (curr.x + next.x) / 2;
          const midY = (curr.y + next.y) / 2;
          ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
        }

        const tailEnd = renderPoints[renderPoints.length - 1];
        ctx.lineTo(tailEnd.x, tailEnd.y);
        ctx.stroke();
      }

      ctx.restore();

      const stillEntering = pointerInside && now - enterTimestamp < ENTER_SCALE_MS;
      const hasDecayingTail = points.length > 0;
      if (!pointerInside || stillEntering || hasDecayingTail) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const scheduleFrame = () => {
      if (rafId === null && isAnimationEnabled()) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (pointerPos) {
        scheduleFrame();
      }
    };

    const syncThemeColor = () => {
      brushColor = resolveBrushColor();
      if (pointerPos) {
        scheduleFrame();
      }
    };

    const recordPoint = (clientX: number, clientY: number) => {
      if (!isAnimationEnabled()) return;
      const rect = container.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const now = performance.now();

      if (!pointerInside) {
        pointerInside = true;
        enterTimestamp = now;
      }

      pointerPos = { x, y };
      const prev = points[points.length - 1];
      if (
        !prev ||
        Math.hypot(x - prev.x, y - prev.y) >= MIN_POINT_DISTANCE
      ) {
        points.push({ x, y, t: now });
        if (points.length > MAX_POINTS) {
          points = points.slice(points.length - MAX_POINTS);
        }
      }

      scheduleFrame();
    };

    const handlePointerEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const now = performance.now();
      pointerInside = true;
      enterTimestamp = now;
      recordPoint(event.clientX, event.clientY);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      recordPoint(event.clientX, event.clientY);
    };

    const handlePointerLeave = () => {
      if (!pointerInside) return;
      pointerInside = false;
      leaveTimestamp = performance.now();
      scheduleFrame();
    };

    const handleMediaChange = () => {
      if (!isAnimationEnabled()) {
        stopLoop();
        points = [];
        pointerPos = null;
        pointerInside = false;
        clearCanvas();
      } else {
        syncThemeColor();
      }
    };

    syncCanvasSize();
    syncThemeColor();

    const resizeObserver = new ResizeObserver(syncCanvasSize);
    resizeObserver.observe(container);

    const themeObserver = new MutationObserver(syncThemeColor);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-source-color"],
    });
    themeObserver.observe(document.head, {
      childList: true,
      characterData: true,
      subtree: true,
    });

    container.addEventListener("pointerenter", handlePointerEnter);
    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerleave", handlePointerLeave);
    finePointerQuery.addEventListener("change", handleMediaChange);
    reducedMotionQuery.addEventListener("change", handleMediaChange);
    darkSchemeQuery.addEventListener("change", syncThemeColor);

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      container.removeEventListener("pointerenter", handlePointerEnter);
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      finePointerQuery.removeEventListener("change", handleMediaChange);
      reducedMotionQuery.removeEventListener("change", handleMediaChange);
      darkSchemeQuery.removeEventListener("change", syncThemeColor);
    };
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="footer-mouse-canvas"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
