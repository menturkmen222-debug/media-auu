import React from "react";
import { interpolate } from "remotion";

// ─── Seeded PRNG ────────────────────────────────────────────────────────────
function sRand(seed: number): number {
    let s = (seed | 0) + 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export interface SkyBackgroundProps {
    altitude: number;
    speed: number;
    frame: number;
}

/**
 * Multi-layer falling sky with:
 * - HSL gradient that shifts with altitude (dark space → bright ground)
 * - 3 parallax cloud layers at different speeds
 * - Ground approach at low altitude
 * - Speed lines when falling fast
 */
export const SkyBackground: React.FC<SkyBackgroundProps> = ({ altitude, speed, frame }) => {
    const altRatio = Math.min(altitude / 30000, 1);
    const wind = speed / 120;

    // Sky gradient via HSL — stratosphere is dark indigo, ground is warm blue
    const topH = Math.round(220 - altRatio * 30);
    const topS = Math.round(60 + altRatio * 30);
    const topL = Math.round(55 - altRatio * 35);
    const botH = Math.round(200 - altRatio * 10);
    const botS = Math.round(40 + altRatio * 20);
    const botL = Math.round(80 - altRatio * 20);

    // Parallax offsets
    const cs1 = frame * (0.8 + wind * 2);
    const cs2 = frame * (1.5 + wind * 3);
    const cs3 = frame * (3 + wind * 5);

    return (
        <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
            {/* Sky gradient */}
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    background: `linear-gradient(180deg, 
            hsl(${topH}, ${topS}%, ${topL}%) 0%, 
            hsl(${botH}, ${botS}%, ${botL}%) 70%,
            hsl(30, 20%, 75%) 100%)`,
                }}
            />

            {/* Atmospheric darkness at extreme altitude */}
            {altRatio > 0.7 && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        background: `radial-gradient(ellipse at 50% 20%, 
              rgba(10,5,40,${(altRatio - 0.7) * 1.5}) 0%, transparent 70%)`,
                    }}
                />
            )}

            {/* ─── Cloud Layer 1: High wispy ───────────────────────────── */}
            {altitude > 5000 && (
                <svg
                    style={{ position: "absolute", inset: 0 }}
                    viewBox="0 0 1920 1080"
                    preserveAspectRatio="none"
                >
                    <g opacity={0.25 + altRatio * 0.2}>
                        {[0, 480, 960, 1440].map((bx, i) => (
                            <ellipse
                                key={`h-${i}`}
                                cx={((bx + cs1 * 0.5) % 2200) - 140}
                                cy={200 + i * 80 + Math.sin(i * 2.1) * 60}
                                rx={180 + i * 30}
                                ry={20 + i * 5}
                                fill="white"
                            />
                        ))}
                    </g>
                </svg>
            )}

            {/* ─── Cloud Layer 2: Mid puffy (MS Paint style) ───────────── */}
            {altitude > 2000 && altitude < 25000 && (
                <svg
                    style={{ position: "absolute", inset: 0 }}
                    viewBox="0 0 1920 1080"
                    preserveAspectRatio="none"
                >
                    <g opacity={0.35}>
                        {[0, 600, 1200].map((bx, i) => {
                            const cx = ((bx + cs2) % 2400) - 240;
                            const cy = 350 + i * 120;
                            return (
                                <g key={`m-${i}`}>
                                    <ellipse cx={cx} cy={cy} rx={200} ry={45} fill="white" />
                                    <ellipse cx={cx - 80} cy={cy + 10} rx={120} ry={35} fill="white" />
                                    <ellipse cx={cx + 100} cy={cy + 5} rx={140} ry={40} fill="white" />
                                </g>
                            );
                        })}
                    </g>
                </svg>
            )}

            {/* ─── Cloud Layer 3: Low fast (rushing past) ──────────────── */}
            {altitude > 500 && altitude < 10000 && (
                <svg
                    style={{ position: "absolute", inset: 0 }}
                    viewBox="0 0 1920 1080"
                    preserveAspectRatio="none"
                >
                    <g opacity={interpolate(altitude, [500, 3000, 10000], [0.1, 0.5, 0.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>
                        {[0, 400, 800, 1200, 1600].map((bx, i) => (
                            <ellipse
                                key={`l-${i}`}
                                cx={((bx + cs3) % 2600) - 340}
                                cy={500 + i * 60 + Math.sin(i * 3.7) * 80}
                                rx={300 + sRand(i * 13) * 200}
                                ry={30 + sRand(i * 7) * 20}
                                fill="white"
                            />
                        ))}
                    </g>
                </svg>
            )}

            {/* ─── Ground Approach ─────────────────────────────────────── */}
            {altitude <= 3000 && (
                <div
                    style={{
                        position: "absolute",
                        bottom: 0,
                        left: 0,
                        width: "100%",
                        height: `${interpolate(altitude, [0, 3000], [50, 0], { extrapolateRight: "clamp" })}%`,
                        background: `linear-gradient(180deg, 
              rgba(90,138,60,0) 0%, 
              rgba(90,138,60,${interpolate(altitude, [0, 3000], [0.9, 0], { extrapolateRight: "clamp" })}) 30%,
              rgba(60,100,40,1) 100%)`,
                    }}
                />
            )}

            {/* ─── Speed Lines ─────────────────────────────────────────── */}
            {speed > 50 && (
                <SpeedLines speed={speed} frame={frame} />
            )}
        </div>
    );
};

// ═══════════════════════════════════════════════════════════════════════════
// SPEED LINES — white streaks that intensify with velocity
// ═══════════════════════════════════════════════════════════════════════════
const SpeedLines: React.FC<{ speed: number; frame: number }> = ({ speed, frame }) => {
    const intensity = Math.min((speed - 50) / 70, 1);
    const count = Math.floor(8 + intensity * 16);

    return (
        <svg style={{ position: "absolute", inset: 0, pointerEvents: "none" }} viewBox="0 0 1920 1080" preserveAspectRatio="none">
            {Array.from({ length: count }).map((_, i) => {
                const x = sRand(i * 31 + frame * 0.3) * 1920;
                const len = 80 + sRand(i * 17) * 200 * intensity;
                const y = ((sRand(i * 7) * 1080 + frame * (6 + intensity * 14)) % (1080 + len)) - len;
                return (
                    <line
                        key={i}
                        x1={x}
                        y1={y}
                        x2={x + (sRand(i * 23) - 0.5) * 8}
                        y2={y + len}
                        stroke="white"
                        strokeWidth={1 + sRand(i * 41) * 2}
                        opacity={0.08 + intensity * 0.18 * sRand(i * 53)}
                        strokeLinecap="round"
                    />
                );
            })}
        </svg>
    );
};

export default SkyBackground;
