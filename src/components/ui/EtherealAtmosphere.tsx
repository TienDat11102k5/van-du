"use client";

import { useEffect, useRef } from "react";

interface EtherealAtmosphereProps {
  variant: "hero" | "forest";
}

interface Mote {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  baseAlpha: number;
  twinkleSpeed: number;
  vx: number;
  vy: number;
  spriteIndex: number;
}

const HERO_COLORS = ["#F7EBD0", "#BCE6D8", "#FFFFFF"] as const;
const FOREST_COLORS = ["#BCE6D8", "#F7EBD0", "#DDF3EA"] as const;
const SPRITE_SIZE = 32;

function createGlowSprite(hexColor: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = SPRITE_SIZE;
  sprite.height = SPRITE_SIZE;
  const sCtx = sprite.getContext("2d");
  if (sCtx) {
    const half = SPRITE_SIZE / 2;
    const grad = sCtx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, hexColor);
    grad.addColorStop(0.28, `${hexColor}99`);
    grad.addColorStop(0.62, `${hexColor}2E`);
    grad.addColorStop(1, `${hexColor}00`);
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  }
  return sprite;
}

function createMote(
  width: number,
  height: number,
  spriteCount: number,
  randomY = true,
): Mote {
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : height + Math.random() * 24,
    radius: 1.4 + Math.random() * 2.4,
    speedY: 10 + Math.random() * 18,
    swayAmp: 12 + Math.random() * 22,
    swayFreq: 0.35 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    baseAlpha: 0.24 + Math.random() * 0.42,
    twinkleSpeed: 0.6 + Math.random() * 1.1,
    vx: 0,
    vy: 0,
    spriteIndex: Math.floor(Math.random() * spriteCount),
  };
}

function CloudWaveTile({
  fillTop,
  fillBottom,
  idSuffix,
  pathD,
  topOpacity = 0.72,
  midOpacity = 0.26,
}: {
  fillTop: string;
  fillBottom: string;
  idSuffix: string;
  pathD: string;
  topOpacity?: number;
  midOpacity?: number;
}) {
  const gradId = `van-du-cloud-${idSuffix}`;
  return (
    <svg
      viewBox="0 0 1440 260"
      preserveAspectRatio="none"
      className="h-full w-1/2 shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillTop} stopOpacity="0" />
          <stop offset="28%" stopColor={fillTop} stopOpacity={topOpacity} />
          <stop offset="68%" stopColor={fillBottom} stopOpacity={midOpacity} />
          <stop offset="100%" stopColor={fillBottom} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={pathD} fill={`url(#${gradId})`} />
    </svg>
  );
}

const CLOUD_PATH_BACK =
  "M0,150 C140,86 240,180 390,124 C530,72 670,164 840,108 C990,58 1130,154 1280,118 C1360,98 1405,126 1440,150 L1440,260 L0,260 Z";

const CLOUD_PATH_MID =
  "M0,174 C110,128 245,98 370,148 C495,198 640,94 805,134 C960,172 1085,102 1220,138 C1320,164 1390,152 1440,174 L1440,260 L0,260 Z";

const CLOUD_PATH_FRONT =
  "M0,196 C155,146 310,214 485,172 C660,130 810,208 985,166 C1150,126 1300,176 1440,196 L1440,260 L0,260 Z";

const FOREST_MIST_PATH =
  "M0,160 C180,96 360,192 560,132 C760,72 950,182 1150,126 C1280,90 1375,132 1440,160 L1440,260 L0,260 Z";

export function EtherealAtmosphere({ variant }: EtherealAtmosphereProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasFrameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvasFrame = canvasFrameRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvasFrame || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const colors = variant === "hero" ? HERO_COLORS : FOREST_COLORS;
    const count = variant === "hero" ? 44 : 40;
    const sprites = colors.map(createGlowSprite);

    let width = canvasFrame.clientWidth || 1280;
    let height = canvasFrame.clientHeight || 720;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let isTabVisible = !document.hidden;
    let isInViewport = true;
    let disposed = false;

    const pointer = { x: -9999, y: -9999, active: false };
    const motes: Mote[] = [];

    const resize = () => {
      const rect = canvasFrame.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      // Lock DPR = 1 for soft ambient glow motes (4x less GPU fillrate on Retina)
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      if (motes.length === 0) {
        for (let i = 0; i < count; i++) {
          motes.push(createMote(width, height, sprites.length, true));
        }
      }
    };

    const drawMote = (mote: Mote, alpha: number) => {
      const sprite = sprites[mote.spriteIndex];
      if (!sprite) return;
      const glowRadius = mote.radius * (variant === "hero" ? 4.4 : 4.8);
      const size = glowRadius * 2;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.drawImage(sprite, mote.x - glowRadius, mote.y - glowRadius, size, size);
    };

    const renderStatic = () => {
      ctx.clearRect(0, 0, width, height);
      for (const mote of motes) {
        drawMote(mote, mote.baseAlpha * 0.45);
      }
      ctx.globalAlpha = 1;
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const step = (now: number) => {
      rafId = 0;
      if (disposed || !isTabVisible || !isInViewport || motionQuery.matches) {
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      for (const mote of motes) {
        const swayX =
          Math.sin(elapsed * mote.swayFreq + mote.phase) * mote.swayAmp * dt;
        mote.y -= mote.speedY * dt;
        mote.x += swayX;

        if (pointer.active) {
          const dx = mote.x - pointer.x;
          const dy = mote.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          const radius = 150;
          if (distSq > 4 && distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / radius) * 95 * dt;
            mote.vx += (dx / dist) * force;
            mote.vy += (dy / dist) * force;
          }
        }

        mote.vx *= 0.94;
        mote.vy *= 0.94;
        mote.x += mote.vx;
        mote.y += mote.vy;

        if (mote.y < -28) {
          Object.assign(mote, createMote(width, height, sprites.length, false));
        }
        if (mote.x < -30) mote.x = width + 24;
        if (mote.x > width + 30) mote.x = -24;

        const verticalFade = Math.min(
          1,
          Math.max(0, mote.y / (height * 0.14)),
          Math.max(0, (height - mote.y) / (height * 0.1)),
        );
        const twinkle =
          0.62 + 0.38 * Math.sin(elapsed * mote.twinkleSpeed + mote.phase);
        drawMote(mote, mote.baseAlpha * twinkle * verticalFade);
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(step);
    };

    const startLoop = () => {
      stopLoop();
      if (motionQuery.matches) {
        renderStatic();
        return;
      }
      if (!isTabVisible || !isInViewport || disposed) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(step);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isInViewport) return;
      const rect = canvasFrame.getBoundingClientRect();
      const inside =
        event.clientY >= rect.top - 40 &&
        event.clientY <= rect.bottom + 40 &&
        event.clientX >= rect.left - 40 &&
        event.clientX <= rect.right + 40;
      if (inside) {
        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isInViewport) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    const handleMotionChange = () => {
      startLoop();
    };

    resize();

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInViewport = entry.isIntersecting;
        if (isInViewport && isTabVisible) {
          startLoop();
        } else {
          stopLoop();
          pointer.active = false;
        }
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(container);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (motionQuery.matches) {
        renderStatic();
      }
    });
    resizeObserver.observe(canvasFrame);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionQuery.addEventListener("change", handleMotionChange);

    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, [variant]);

  if (variant === "forest") {
    return (
      <div
        ref={containerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-clip"
      >
        <div
          className="animate-mist-drift absolute -top-24 right-[8%] h-[36rem] w-[36rem] rounded-full mix-blend-screen"
          style={{
            background:
              "radial-gradient(circle, rgba(167,206,194,0.16) 0%, rgba(45,106,91,0.06) 45%, transparent 72%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-[-2rem] h-[42%] opacity-22 mix-blend-screen"
          aria-hidden="true"
        >
          <div className="animate-cloud-slow flex h-full w-[200%]">
            <CloudWaveTile
              fillTop="#A7CEC2"
              fillBottom="#2D6A5B"
              idSuffix="forest-a1"
              pathD={FOREST_MIST_PATH}
              topOpacity={0.55}
              midOpacity={0.18}
            />
            <CloudWaveTile
              fillTop="#A7CEC2"
              fillBottom="#2D6A5B"
              idSuffix="forest-a2"
              pathD={FOREST_MIST_PATH}
              topOpacity={0.55}
              midOpacity={0.18}
            />
          </div>
        </div>
        <div
          ref={canvasFrameRef}
          className="sticky top-0 h-[100svh] w-full"
        >
          <canvas
            ref={canvasRef}
            className="h-full w-full opacity-85 mix-blend-screen"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-clip"
    >
      {/* Volumetric dawn sunbeams (pure soft gradient edges, zero CSS blur filter) */}
      <div className="absolute inset-0 overflow-clip mix-blend-screen">
        <div
          className="animate-sunbeam absolute -top-[18%] left-[42%] h-[112%] w-[20vw] min-w-[170px] origin-top"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(247,235,208,0.18) 38%, rgba(247,235,208,0.34) 50%, rgba(247,235,208,0.18) 62%, transparent 100%)",
            maskImage:
              "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.6) 52%, transparent 88%)",
            WebkitMaskImage:
              "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.6) 52%, transparent 88%)",
            animationDelay: "0s",
          }}
        />
        <div
          className="animate-sunbeam absolute -top-[20%] left-[58%] h-[108%] w-[16vw] min-w-[140px] origin-top"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(220,231,227,0.14) 36%, rgba(255,244,218,0.28) 50%, rgba(220,231,227,0.14) 64%, transparent 100%)",
            maskImage:
              "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.55) 54%, transparent 88%)",
            WebkitMaskImage:
              "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.55) 54%, transparent 88%)",
            animationDelay: "-4s",
            animationDuration: "14s",
          }}
        />
        <div
          className="animate-sunbeam absolute -top-[16%] left-[70%] h-[96%] w-[22vw] min-w-[190px] origin-top"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(188,230,216,0.1) 35%, rgba(242,232,205,0.22) 50%, rgba(188,230,216,0.1) 65%, transparent 100%)",
            maskImage:
              "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.48) 50%, transparent 85%)",
            WebkitMaskImage:
              "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.48) 50%, transparent 85%)",
            animationDelay: "-7s",
            animationDuration: "16s",
          }}
        />
      </div>

      {/* Three seamless billowing cloud-sea ribbons (pure SVG gradients, zero blur filters) */}
      <div className="absolute inset-x-0 bottom-[14%] h-[34%] opacity-26">
        <div className="animate-cloud-slow flex h-full w-[200%]">
          <CloudWaveTile
            fillTop="#F2F1EC"
            fillBottom="#DCE7E3"
            idSuffix="hero-back-1"
            pathD={CLOUD_PATH_BACK}
            topOpacity={0.58}
            midOpacity={0.22}
          />
          <CloudWaveTile
            fillTop="#F2F1EC"
            fillBottom="#DCE7E3"
            idSuffix="hero-back-2"
            pathD={CLOUD_PATH_BACK}
            topOpacity={0.58}
            midOpacity={0.22}
          />
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-[4%] h-[30%] opacity-24">
        <div className="animate-cloud-mid flex h-full w-[200%]">
          <CloudWaveTile
            fillTop="#DCE7E3"
            fillBottom="#F2F1EC"
            idSuffix="hero-mid-1"
            pathD={CLOUD_PATH_MID}
            topOpacity={0.54}
            midOpacity={0.2}
          />
          <CloudWaveTile
            fillTop="#DCE7E3"
            fillBottom="#F2F1EC"
            idSuffix="hero-mid-2"
            pathD={CLOUD_PATH_MID}
            topOpacity={0.54}
            midOpacity={0.2}
          />
        </div>
      </div>

      <div className="absolute inset-x-0 -bottom-[4%] h-[24%] opacity-20">
        <div
          className="animate-cloud-slow flex h-full w-[200%]"
          style={{ animationDuration: "46s", animationDelay: "-12s" }}
        >
          <CloudWaveTile
            fillTop="#F7F5EE"
            fillBottom="#A7CEC2"
            idSuffix="hero-front-1"
            pathD={CLOUD_PATH_FRONT}
            topOpacity={0.48}
            midOpacity={0.16}
          />
          <CloudWaveTile
            fillTop="#F7F5EE"
            fillBottom="#A7CEC2"
            idSuffix="hero-front-2"
            pathD={CLOUD_PATH_FRONT}
            topOpacity={0.48}
            midOpacity={0.16}
          />
        </div>
      </div>

      {/* Interactive floating mountain-dew motes (viewport-sized DPR=1 canvas with sprite blits) */}
      <div ref={canvasFrameRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          className="h-full w-full opacity-90 mix-blend-screen"
        />
      </div>
    </div>
  );
}
