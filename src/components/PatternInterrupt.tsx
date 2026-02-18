import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig, interpolate } from "remotion";

// ─── Config ─────────────────────────────────────────────────────────────────
const INTERRUPT_INTERVAL = 420; // ~14 seconds — slightly irregular for unpredictability
const INTERRUPT_DURATION = 18;  // ~0.6 seconds — punchy but visible

const POPUP_TEXTS = [
    "SKILL ISSUE",
    "GG NO RE",
    "EMOTIONAL DAMAGE",
    "BRUH MOMENT",
    "NOT GREAT, BOB",
    "F IN CHAT",
    "DOWN ASTRONOMICALLY",
    "SEND HELP PLS",
    "THIS IS FINE 🔥",
    "TASK FAILED SUCCESSFULLY",
    "COPE HARDER",
    "PAIN.",
    "WHY THO",
    "L + RATIO + NO PARACHUTE",
    "GRAVITY DIFF",
    "UNINSTALL LIFE",
    "CERTIFIED YEET",
    "NERF GRAVITY",
    "SPEEDRUN ANY%",
    "HP: YES",
];

type InterruptType = "SCREEN_SHAKE" | "TEXT_POPUP" | "GLITCH" | "ZOOM_PUNCH" | "FLASH";

const INTERRUPT_CYCLE: InterruptType[] = [
    "TEXT_POPUP",
    "SCREEN_SHAKE",
    "TEXT_POPUP",
    "GLITCH",
    "ZOOM_PUNCH",
    "TEXT_POPUP",
    "FLASH",
    "SCREEN_SHAKE",
    "TEXT_POPUP",
    "GLITCH",
];

// ─── Seeded random ──────────────────────────────────────────────────────────
function sRand(seed: number): number {
    let s = (seed | 0) + 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════
export const PatternInterrupt: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const frame = useCurrentFrame();

    const interruptIndex = Math.floor(frame / INTERRUPT_INTERVAL);
    const frameInCycle = frame % INTERRUPT_INTERVAL;
    const isActive = frameInCycle < INTERRUPT_DURATION && frame > INTERRUPT_INTERVAL * 0.5;
    const interruptType = INTERRUPT_CYCLE[interruptIndex % INTERRUPT_CYCLE.length];
    const progress = isActive ? frameInCycle / INTERRUPT_DURATION : 0;

    // ─── Content transform (shake / zoom) ────────────────────────────────
    const contentStyle = useMemo((): React.CSSProperties => {
        if (!isActive) return { width: "100%", height: "100%" };

        switch (interruptType) {
            case "SCREEN_SHAKE": {
                const x = (sRand(frame * 7) - 0.5) * 30;
                const y = (sRand(frame * 13) - 0.5) * 24;
                const rot = (sRand(frame * 19) - 0.5) * 3;
                return {
                    width: "100%",
                    height: "100%",
                    transform: `translate(${x}px, ${y}px) rotate(${rot}deg)`,
                };
            }
            case "ZOOM_PUNCH": {
                const scale = interpolate(progress, [0, 0.2, 0.5, 1], [1, 1.25, 1.08, 1], {
                    extrapolateRight: "clamp",
                });
                return {
                    width: "100%",
                    height: "100%",
                    transform: `scale(${scale})`,
                    transformOrigin: "center center",
                };
            }
            default:
                return { width: "100%", height: "100%" };
        }
    }, [isActive, interruptType, frame, progress]);

    const popupText = POPUP_TEXTS[interruptIndex % POPUP_TEXTS.length];
    const glitchOff = isActive ? (sRand(frame * 3) - 0.5) * 12 : 0;

    return (
        <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
            {/* Main content */}
            <div style={contentStyle}>
                <div
                    style={{
                        width: "100%",
                        height: "100%",
                        filter: isActive && interruptType === "GLITCH"
                            ? `drop-shadow(${glitchOff}px 0 0 rgba(255,0,0,0.7)) drop-shadow(${-glitchOff}px 0 0 rgba(0,255,255,0.7))`
                            : "none",
                    }}
                >
                    {children}
                </div>
            </div>

            {/* ═══ GLITCH SCANLINES ═══ */}
            {isActive && interruptType === "GLITCH" && (
                <>
                    <div
                        style={{
                            position: "absolute",
                            inset: 0,
                            background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.2) 2px, rgba(0,0,0,0.2) 4px)",
                            pointerEvents: "none",
                            opacity: interpolate(progress, [0, 0.4, 1], [0, 0.9, 0]),
                        }}
                    />
                    {/* Horizontal glitch bar */}
                    <div
                        style={{
                            position: "absolute",
                            left: 0,
                            width: "100%",
                            height: "8px",
                            top: `${sRand(frame * 43) * 100}%`,
                            background: `rgba(255,0,0,${0.2 + sRand(frame * 59) * 0.3})`,
                            pointerEvents: "none",
                        }}
                    />
                </>
            )}

            {/* ═══ TEXT POPUP ═══ */}
            {isActive && interruptType === "TEXT_POPUP" && (
                <div
                    style={{
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        transform: `translate(-50%, -50%) scale(${interpolate(
                            progress, [0, 0.1, 0.6, 1], [0, 1.4, 1, 0],
                            { extrapolateRight: "clamp" }
                        )}) rotate(${(sRand(interruptIndex * 99) - 0.5) * 15}deg)`,
                        fontFamily: '"Impact", "Arial Black", sans-serif',
                        fontSize: "80px",
                        fontWeight: 900,
                        color: "#FFFFFF",
                        textShadow: [
                            "0 0 20px rgba(255,0,0,0.8)",
                            "4px 4px 0 #FF0000",
                            "-2px -2px 0 #000",
                            "2px -2px 0 #000",
                            "-2px 2px 0 #000",
                        ].join(", "),
                        letterSpacing: "6px",
                        pointerEvents: "none",
                        whiteSpace: "nowrap",
                        zIndex: 200,
                    }}
                >
                    {popupText}
                </div>
            )}

            {/* ═══ WHITE FLASH ═══ */}
            {isActive && interruptType === "FLASH" && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        background: "#FFFFFF",
                        opacity: interpolate(progress, [0, 0.1, 0.4, 1], [0, 0.9, 0.2, 0]),
                        pointerEvents: "none",
                        zIndex: 200,
                    }}
                />
            )}
        </div>
    );
};

export default PatternInterrupt;
