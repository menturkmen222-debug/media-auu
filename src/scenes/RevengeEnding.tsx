import React from "react";
import {
    useCurrentFrame,
    AbsoluteFill,
    interpolate,
} from "remotion";
import { Stickman } from "../components/Stickman";
import { SkyBackground } from "../components/SkyBackground";
import { GamerHUD } from "../components/GamerHUD";
import { ImpactKeywordLayer } from "../components/ImpactKeyword";
import type { ImpactKeywordData } from "../components/ImpactKeyword";

// ─── Seeded PRNG ────────────────────────────────────────────────────────────
function sRand(seed: number): number {
    let s = (seed | 0) + 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function sRandBi(seed: number): number {
    return sRand(seed) * 2 - 1;
}

/**
 * RevengeEnding — Last 30 seconds (900 frames at 30fps)
 *
 * Phases:
 *   IMPACT (0-90):      SPLAT + screen shake + white flash
 *   SILENCE (90-300):   Snow. Broken body. heartbeat.
 *   AWAKENING (300-600): Eye opens. HP ticks up from 1.
 *   CLIFFHANGER (600-900): Dramatic zoom on face. "I'm coming for you."
 */

const TOTAL = 900; // 30 seconds

export const RevengeEnding: React.FC = () => {
    const frame = useCurrentFrame();

    const isImpact = frame < 90;
    const isSilence = frame >= 90 && frame < 300;
    const isAwakening = frame >= 300 && frame < 600;
    const isCliffhanger = frame >= 600;

    // ── Impact shake ──────────────────────────────────────────────────────
    const shakeIntensity = isImpact
        ? interpolate(frame, [0, 10, 90], [40, 25, 0], { extrapolateRight: "clamp" })
        : 0;
    const shakeX = sRandBi(frame * 7) * shakeIntensity;
    const shakeY = sRandBi(frame * 11) * shakeIntensity;
    const shakeRot = sRandBi(frame * 13) * shakeIntensity * 0.15;

    // ── HP recovery ───────────────────────────────────────────────────────
    const hp = isImpact ? 3
        : isSilence ? interpolate(frame, [90, 300], [3, 1], { extrapolateRight: "clamp" })
            : isAwakening ? interpolate(frame, [300, 600], [1, 8], { extrapolateRight: "clamp" })
                : 8;

    // ── Dramatic zoom for cliffhanger ─────────────────────────────────────
    const zoomScale = isCliffhanger
        ? interpolate(frame, [600, 850], [1, 3.5], { extrapolateRight: "clamp" })
        : 1;

    // ── Snow overlay intensity ────────────────────────────────────────────
    const snowAlpha = isImpact ? 0 : interpolate(frame, [90, 150], [0, 1], { extrapolateRight: "clamp" });

    // ── Black fade at end ─────────────────────────────────────────────────
    const finalFade = interpolate(frame, [850, TOTAL], [0, 1], {
        extrapolateLeft: "clamp", extrapolateRight: "clamp",
    });

    // ── Keywords ──────────────────────────────────────────────────────────
    const keywords: ImpactKeywordData[] = [
        { text: "IMPACT", atFrame: 5, duration: 25, color: "red" },
        { text: "HP: 3", atFrame: 40, duration: 20, color: "red" },
        { text: "...", atFrame: 200, duration: 40, color: "white" },
        { text: "I'M ALIVE", atFrame: 350, duration: 35, color: "yellow" },
        { text: "REVENGE", atFrame: 700, duration: 50, color: "red" },
    ];

    return (
        <AbsoluteFill style={{ background: "#050510", transform: `translate(${shakeX}px, ${shakeY}px) rotate(${shakeRot}deg)` }}>
            {/* ── Impact white flash ──────────────────────────────────────── */}
            {isImpact && frame < 8 && (
                <div style={{
                    position: "absolute", inset: 0, background: "#FFFFFF",
                    opacity: interpolate(frame, [0, 8], [1, 0]),
                    zIndex: 200, pointerEvents: "none",
                }} />
            )}

            {/* ── Ground / snow ───────────────────────────────────────────── */}
            <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
                {/* Dark snowy ground */}
                <div style={{
                    position: "absolute", bottom: 0, width: "100%", height: "60%",
                    background: "linear-gradient(180deg, #1a1a2e 0%, #0d0d1a 50%, #080812 100%)",
                }} />
                {/* Snow/ground line */}
                <div style={{
                    position: "absolute", bottom: "40%", left: 0, width: "100%", height: "4px",
                    background: "rgba(200,210,230,0.15)",
                }} />
                {/* Snow particles */}
                {snowAlpha > 0 && (
                    <svg width="1920" height="1080" viewBox="0 0 1920 1080"
                        style={{ position: "absolute", inset: 0, opacity: snowAlpha * 0.6 }}>
                        {Array.from({ length: 40 }).map((_, i) => {
                            const x = (sRand(i * 3) * 1920 + frame * (0.3 + sRand(i * 7) * 0.5)) % 1920;
                            const y = (sRand(i * 5) * 1080 + frame * (0.8 + sRand(i * 11) * 0.4)) % 1080;
                            return (
                                <circle key={i} cx={x} cy={y}
                                    r={1 + sRand(i * 13) * 2}
                                    fill="rgba(200,210,230,0.5)"
                                />
                            );
                        })}
                    </svg>
                )}
            </div>

            {/* ── Stickman on the ground ──────────────────────────────────── */}
            <div style={{
                position: "absolute", inset: 0,
                transform: isCliffhanger
                    ? `scale(${zoomScale}) translate(0, ${interpolate(zoomScale, [1, 3.5], [0, -25])}%)`
                    : "none",
                transformOrigin: "50% 40%",
            }}>
                <svg width="1920" height="1080" viewBox="0 0 1920 1080"
                    style={{ position: "absolute", inset: 0 }}>
                    <Stickman
                        x={960}
                        y={700}
                        scale={2.8}
                        action={isAwakening || isCliffhanger ? "IDLE" : "SPLAT"}
                        localFrame={frame}
                        noiseSeed={frame}
                        wobbleAmplitude={isCliffhanger ? 1.5 : 3}
                        strokeWidth={3.5}
                        expression={isCliffhanger ? "smug" : isSilence || isImpact ? "dead" : "neutral"}
                    />
                </svg>

                {/* "Broken but alive" — eye glow in cliffhanger */}
                {isCliffhanger && frame > 650 && (
                    <div style={{
                        position: "absolute",
                        top: "34%",
                        left: "50%",
                        width: "8px",
                        height: "4px",
                        background: "#FF0040",
                        borderRadius: "50%",
                        boxShadow: `0 0 ${8 + Math.sin(frame * 0.1) * 4}px rgba(255,0,64,0.8), 0 0 30px rgba(255,0,64,0.3)`,
                        transform: "translate(-50%, -50%)",
                        opacity: interpolate(frame, [650, 700], [0, 1], { extrapolateRight: "clamp" }),
                    }} />
                )}
            </div>

            {/* Impact keywords */}
            <ImpactKeywordLayer keywords={keywords} />

            {/* HUD — glitchy at these HP levels */}
            <GamerHUD
                hp={hp}
                speed={0}
                altitude={0}
                wobbleSeed={Math.floor(frame / 3)}
                statusOverride={hp <= 3 ? "☠ CRITICAL" : hp <= 5 ? "⚠ RECOVERING" : "✓ ALIVE"}
            />

            {/* ── Revenge text at climax ──────────────────────────────────── */}
            {isCliffhanger && frame > 750 && (
                <div style={{
                    position: "absolute",
                    bottom: "12%",
                    width: "100%",
                    textAlign: "center",
                    fontFamily: '"Courier New", monospace',
                    fontSize: "24px",
                    fontWeight: "bold",
                    color: "#FF0040",
                    letterSpacing: "6px",
                    textShadow: "0 0 15px rgba(255,0,64,0.5)",
                    opacity: interpolate(frame, [750, 780, 850, TOTAL], [0, 1, 1, 0], {
                        extrapolateLeft: "clamp", extrapolateRight: "clamp",
                    }),
                }}>
                    TO BE CONTINUED...
                </div>
            )}

            {/* ── Final black fade ────────────────────────────────────────── */}
            {finalFade > 0 && (
                <div style={{
                    position: "absolute", inset: 0,
                    background: "#000000",
                    opacity: finalFade,
                    zIndex: 250,
                    pointerEvents: "none",
                }} />
            )}

            {/* Debug */}
            <div style={{
                position: "absolute", top: 8, right: 8, fontFamily: "monospace",
                fontSize: "10px", color: "rgba(255,255,255,0.15)", zIndex: 300,
            }}>
                ENDING | f:{frame}/{TOTAL} | hp:{hp.toFixed(1)} | zoom:{zoomScale.toFixed(1)}x
            </div>
        </AbsoluteFill>
    );
};

export default RevengeEnding;
