"use client";

import { useEffect, useRef, useState } from "react";

const PENTATONIC_HZ = [587.33, 659.25, 783.99, 880.0, 987.77] as const;

interface AudioRig {
  ctx: AudioContext;
  masterGain: GainNode;
  noiseSource: AudioBufferSourceNode;
  freqLfo: OscillatorNode;
  gainLfo: OscillatorNode;
  chimeTimer: number | null;
}

function createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
  const sampleCount = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const output = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  for (let i = 0; i < sampleCount; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
    b6 = white * 0.115926;
  }

  return buffer;
}

function triggerChime(rig: AudioRig) {
  const { ctx, masterGain } = rig;
  if (ctx.state !== "running") return;

  const freq =
    PENTATONIC_HZ[Math.floor(Math.random() * PENTATONIC_HZ.length)] ?? 587.33;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const env = ctx.createGain();
  const overtoneGain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);

  overtone.type = "sine";
  overtone.frequency.setValueAtTime(freq * 2, now);
  overtoneGain.gain.setValueAtTime(0.18, now);

  env.gain.setValueAtTime(0.0001, now);
  env.gain.exponentialRampToValueAtTime(0.032, now + 0.09);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);

  osc.connect(env);
  overtone.connect(overtoneGain);
  overtoneGain.connect(env);
  env.connect(masterGain);

  osc.start(now);
  overtone.start(now);
  osc.stop(now + 5);
  overtone.stop(now + 5);
}

function stopChimes(rig: AudioRig) {
  if (rig.chimeTimer !== null) {
    window.clearTimeout(rig.chimeTimer);
    rig.chimeTimer = null;
  }
}

function scheduleNextChime(
  rig: AudioRig,
  shouldContinue: () => boolean,
) {
  stopChimes(rig);
  const delayMs = 7000 + Math.random() * 7000;
  rig.chimeTimer = window.setTimeout(() => {
    if (!shouldContinue()) return;
    triggerChime(rig);
    scheduleNextChime(rig, shouldContinue);
  }, delayMs);
}

function teardownRig(rig: AudioRig) {
  stopChimes(rig);
  try {
    rig.noiseSource.stop();
  } catch {
    // Already stopped
  }
  try {
    rig.freqLfo.stop();
  } catch {
    // Already stopped
  }
  try {
    rig.gainLfo.stop();
  } catch {
    // Already stopped
  }
  void rig.ctx.close();
}

export function AmbientSoundToggle() {
  const [isPlaying, setIsPlaying] = useState(false);
  const rigRef = useRef<AudioRig | null>(null);
  const isPlayingRef = useRef(false);

  useEffect(() => {
    return () => {
      isPlayingRef.current = false;
      const rig = rigRef.current;
      rigRef.current = null;
      if (rig) {
        teardownRig(rig);
      }
    };
  }, []);

  const ensureRig = (): AudioRig => {
    if (rigRef.current) return rigRef.current;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);

    // Filtered pink-noise highland breeze
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = createPinkNoiseBuffer(ctx, 4);
    noiseSource.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.setValueAtTime(360, ctx.currentTime);
    bandpass.Q.setValueAtTime(0.65, ctx.currentTime);

    const breezeGain = ctx.createGain();
    breezeGain.gain.setValueAtTime(0.42, ctx.currentTime);

    const freqLfo = ctx.createOscillator();
    const freqLfoDepth = ctx.createGain();
    freqLfo.type = "sine";
    freqLfo.frequency.setValueAtTime(0.09, ctx.currentTime);
    freqLfoDepth.gain.setValueAtTime(165, ctx.currentTime);
    freqLfo.connect(freqLfoDepth);
    freqLfoDepth.connect(bandpass.frequency);

    const gainLfo = ctx.createOscillator();
    const gainLfoDepth = ctx.createGain();
    gainLfo.type = "sine";
    gainLfo.frequency.setValueAtTime(0.06, ctx.currentTime);
    gainLfoDepth.gain.setValueAtTime(0.16, ctx.currentTime);
    gainLfo.connect(gainLfoDepth);
    gainLfoDepth.connect(breezeGain.gain);

    noiseSource.connect(bandpass);
    bandpass.connect(breezeGain);
    breezeGain.connect(masterGain);

    noiseSource.start();
    freqLfo.start();
    gainLfo.start();

    const rig: AudioRig = {
      ctx,
      masterGain,
      noiseSource,
      freqLfo,
      gainLfo,
      chimeTimer: null,
    };
    rigRef.current = rig;
    return rig;
  };

  const handleToggle = async () => {
    const next = !isPlayingRef.current;
    isPlayingRef.current = next;
    setIsPlaying(next);

    try {
      if (next) {
        const rig = ensureRig();
        if (rig.ctx.state === "suspended") {
          await rig.ctx.resume();
        }
        const now = rig.ctx.currentTime;
        rig.masterGain.gain.cancelScheduledValues(now);
        rig.masterGain.gain.setTargetAtTime(0.75, now, 0.45);
        scheduleNextChime(
          rig,
          () => isPlayingRef.current && rigRef.current === rig,
        );
      } else {
        const rig = rigRef.current;
        if (!rig) return;
        stopChimes(rig);
        const now = rig.ctx.currentTime;
        rig.masterGain.gain.cancelScheduledValues(now);
        rig.masterGain.gain.setTargetAtTime(0.0001, now, 0.28);
      }
    } catch {
      isPlayingRef.current = false;
      setIsPlaying(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isPlaying}
      aria-label={
        isPlaying ? "Tắt âm thanh núi rừng" : "Bật âm thanh núi rừng"
      }
      className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#F6F7F5]/30 bg-[#0F1C1A]/45 px-4 py-2 text-xs font-medium tracking-[0.01em] text-[#F6F7F5] backdrop-blur-md transition-colors duration-200 hover:border-[#F6F7F5]/55 hover:bg-[#0F1C1A]/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A7CEC2]"
    >
      <span
        aria-hidden="true"
        className="flex h-3 w-3 items-end justify-between gap-[2px]"
      >
        <span
          className="h-full w-[2px] origin-bottom rounded-full bg-[#BCE6D8]"
          style={
            isPlaying
              ? { animation: "soundBar 0.95s ease-in-out infinite alternate" }
              : { transform: "scaleY(0.35)", opacity: 0.7 }
          }
        />
        <span
          className="h-full w-[2px] origin-bottom rounded-full bg-[#F7EBD0]"
          style={
            isPlaying
              ? {
                  animation:
                    "soundBar 1.15s ease-in-out -0.35s infinite alternate",
                }
              : { transform: "scaleY(0.6)", opacity: 0.85 }
          }
        />
        <span
          className="h-full w-[2px] origin-bottom rounded-full bg-[#BCE6D8]"
          style={
            isPlaying
              ? {
                  animation:
                    "soundBar 0.85s ease-in-out -0.6s infinite alternate",
                }
              : { transform: "scaleY(0.35)", opacity: 0.7 }
          }
        />
      </span>
      <span className="whitespace-nowrap">
        {isPlaying ? "Đang phát tiếng gió" : "Âm thanh núi rừng"}
      </span>
    </button>
  );
}
