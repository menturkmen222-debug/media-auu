import React from "react";
import { useCurrentFrame, interpolate } from "remotion";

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

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════
export interface ImpactKeywordData {
    text: string;
    /** Global frame when it appears */
    atFrame: number;
    /** How long it stays (in frames, default 30) */
    duration?: number;
    /** Color flavor */
    color?: "red" | "yellow" | "white";
}

interface ImpactKeywordProps {
    keyword: ImpactKeywordData;
}

// ═══════════════════════════════════════════════════════════════════════════
// COLORS
// ═══════════════════════════════════════════════════════════════════════════
const COLOR_MAP: Record<string, string> = {
    red: "#FF0040",
    yellow: "#FFD700",
    white: "#FFFFFF",
};

// ═══════════════════════════════════════════════════════════════════════════
// SINGLE KEYWORD — large, shaky, MS Paint style
// ═══════════════════════════════════════════════════════════════════════════
const ImpactKeyword: React.FC<ImpactKeywordProps> = ({ keyword }) => {
    const frame = useCurrentFrame();
    const { text, atFrame, duration = 30, color = "red" } = keyword;

    if (frame < atFrame || frame >= atFrame + duration) return null;

    const localF = frame - atFrame;
    const progress = localF / duration;
    const c = COLOR_MAP[color] || COLOR_MAP.red;

    // Scale: slam in → hold → fade out
    const scale = interpolate(
        localF,
        [0, 4, duration * 0.6, duration],
        [0, 1.4, 1, 0],
        { extrapolateRight: "clamp" }
    );

    // Shake
    const shakeX = sRandBi(localF * 13 + atFrame) * 8;
    const shakeY = sRandBi(localF * 19 + atFrame) * 6;
    const shakeRot = sRandBi(localF * 7 + atFrame) * 5;

    return (
        <div
            style={{
                position: "absolute",
                top: "38%",
                left: "50%",
                transform: `translate(calc(-50% + ${shakeX}px), calc(-50% + ${shakeY}px)) scale(${scale}) rotate(${shakeRot}deg)`,
                fontFamily: '"Impact", "Arial Black", sans-serif',
                fontSize: "110px",
                fontWeight: 900,
                color: c,
                textShadow: [
                    `5px 5px 0 #000`,
                    `-3px -3px 0 #000`,
                    `3px -3px 0 #000`,
                    `-3px 3px 0 #000`,
                    `0 0 30px ${c}55`,
                ].join(", "),
                letterSpacing: "8px",
                pointerEvents: "none",
                whiteSpace: "nowrap",
                zIndex: 200,
                WebkitTextStroke: "1px rgba(0,0,0,0.5)",
            }}
        >
            {text}
        </div>
    );
};

// ═══════════════════════════════════════════════════════════════════════════
// KEYWORD LAYER — renders all active keywords for current frame
// ═══════════════════════════════════════════════════════════════════════════
export const ImpactKeywordLayer: React.FC<{ keywords: ImpactKeywordData[] }> = ({ keywords }) => {
    return (
        <>
            {keywords.map((kw, i) => (
                <ImpactKeyword key={`${kw.text}-${i}`} keyword={kw} />
            ))}
        </>
    );
};

export default ImpactKeywordLayer;
