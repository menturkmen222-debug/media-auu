import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { wobbleLinePath } from "../hooks/useWobble";

// ─── Types ──────────────────────────────────────────────────────────────────
export interface GamerHUDProps {
    hp: number;
    speed: number;
    altitude: number;
    statusOverride?: string;
    wobbleSeed?: number;
    visible?: boolean;
}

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

// ─── Glitch text options ────────────────────────────────────────────────────
const GLITCH_HP_TEXTS = ["ERR0R", "NaN", "RIP", "???", "0xDEAD", "NULL", "💀", "-∞"];
const GLITCH_STATUS = ["⚠ MALFUNCTION", "☠ FATAL ERROR", "⚡ CORRUPTED", "🔥 OVERLOAD"];

// ─── Status Logic ───────────────────────────────────────────────────────────
function getStatus(hp: number, altitude: number, speed: number, override?: string): string {
    if (override) return override;
    if (hp <= 0) return "☠ DEAD";
    if (hp <= 3) return "⚠ CRITICAL";
    if (hp <= 15) return "⚠ DANGER";
    if (altitude > 20000) return "🫁 HYPOXIA";
    if (altitude > 15000) return "🫁 LOW O₂";
    if (speed >= 120) return "⚡ TERMINAL V";
    if (hp <= 40) return "💥 DAMAGED";
    if (altitude <= 0 && hp > 0) return "✓ ALIVE";
    return "● STABLE";
}

function getHPColor(hp: number): string {
    if (hp > 60) return "#00FF41";
    if (hp > 30) return "#FFD700";
    if (hp > 10) return "#FF6B00";
    return "#FF0040";
}

function getStatusColor(status: string): string {
    if (status.includes("STABLE")) return "#00FF41";
    if (status.includes("HYPOXIA") || status.includes("O₂")) return "#FF8C00";
    if (status.includes("TERMINAL")) return "#FF4444";
    if (status.includes("DAMAGED")) return "#FFD700";
    if (status.includes("DANGER") || status.includes("CRITICAL")) return "#FF0040";
    if (status.includes("DEAD") || status.includes("FATAL")) return "#660000";
    if (status.includes("ALIVE")) return "#00FF41";
    if (status.includes("ERROR") || status.includes("CORRUPTED") || status.includes("MALFUNCTION")) return "#FF00FF";
    return "#AAAAAA";
}

// ─── Wobbly rect ────────────────────────────────────────────────────────────
function wobbleRect(x: number, y: number, w: number, h: number, seed: number, amp: number): string {
    return [
        wobbleLinePath(x, y, x + w, y, seed, amp),
        wobbleLinePath(x + w, y, x + w, y + h, seed + 1, amp),
        wobbleLinePath(x + w, y + h, x, y + h, seed + 2, amp),
        wobbleLinePath(x, y + h, x, y, seed + 3, amp),
    ].join(" ");
}

const FONT: React.CSSProperties = {
    fontFamily: '"Courier New", "Consolas", "Monaco", monospace',
    fontWeight: "bold",
    letterSpacing: "1.5px",
};

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENT — "Unreliable" Gamer HUD
// ═══════════════════════════════════════════════════════════════════════════
export const GamerHUD: React.FC<GamerHUDProps> = ({
    hp, speed, altitude, statusOverride, wobbleSeed = 0, visible = true,
}) => {
    const frame = useCurrentFrame();

    // ── Glitch state: HUD becomes unreliable when HP < 25 ────────────────
    const isGlitching = hp <= 25 && hp > 0;
    const isHeavyGlitch = hp <= 10 && hp > 0;
    const glitchFrame = Math.floor(frame / 3); // glitch changes every 3 frames

    // Should this frame show a glitch burst? (~20% of frames when glitching)
    const glitchBurst = isGlitching && sRand(glitchFrame * 7) < (isHeavyGlitch ? 0.4 : 0.15);

    // Pick a random glitch text
    const glitchHPText = GLITCH_HP_TEXTS[Math.floor(sRand(glitchFrame * 13) * GLITCH_HP_TEXTS.length)];
    const glitchStatusText = GLITCH_STATUS[Math.floor(sRand(glitchFrame * 19) * GLITCH_STATUS.length)];

    // Glitch visual offsets
    const gX = isGlitching ? sRandBi(frame * 11) * (isHeavyGlitch ? 6 : 2) : 0;
    const gY = isGlitching ? sRandBi(frame * 17) * (isHeavyGlitch ? 4 : 1) : 0;

    const status = glitchBurst ? glitchStatusText : getStatus(hp, altitude, speed, statusOverride);
    const hpColor = glitchBurst ? "#FF00FF" : getHPColor(hp);
    const statusColor = getStatusColor(status);
    const hpPct = Math.max(0, Math.min(100, hp));

    // Display HP text — sometimes glitched
    const hpDisplay = glitchBurst ? glitchHPText : String(Math.round(hp));

    const hpBorder = useMemo(
        () => wobbleRect(0, 0, 340, 52, wobbleSeed + 5000, isGlitching ? 3.5 : 1.8),
        [wobbleSeed, isGlitching]
    );
    const hpFillW = glitchBurst
        ? 280 * sRand(glitchFrame * 31) // Random bar width during glitch
        : Math.max(2, (280 * hpPct) / 100);
    const hpFill = useMemo(
        () => wobbleRect(50, 10, hpFillW, 16, wobbleSeed + 5100, isGlitching ? 2.5 : 1),
        [wobbleSeed, hpFillW, isGlitching]
    );

    if (!visible) return null;

    // RGB split filter for heavy glitch
    const rgbSplitFilter = isHeavyGlitch
        ? `drop-shadow(${sRandBi(frame * 3) * 4}px 0 0 rgba(255,0,0,0.6)) drop-shadow(${sRandBi(frame * 5) * 4}px 0 0 rgba(0,255,255,0.6))`
        : "none";

    return (
        <div
            style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                zIndex: 100,
                transform: `translate(${gX}px, ${gY}px)`,
                filter: rgbSplitFilter,
            }}
        >
            {/* ════ TOP-LEFT: HP PANEL ════════════════════════════════════ */}
            <div style={{ position: "absolute", top: 20, left: 20 }}>
                <svg width="360" height="62" viewBox="-5 -5 350 62">
                    <path d={hpBorder} fill="rgba(5,5,15,0.85)" stroke={glitchBurst ? "#FF00FF" : "#1a1a2e"} strokeWidth={glitchBurst ? 3 : 2} />
                    <path d={hpBorder} fill="none" stroke={hpColor} strokeWidth="0.5" opacity="0.3" />

                    <text x="12" y="24" fill={hpColor} style={{ ...FONT, fontSize: "16px", textShadow: `0 0 8px ${hpColor}` }}>
                        {glitchBurst ? "??" : "HP"}
                    </text>

                    <rect x="50" y="10" width="280" height="16" rx="2" fill="rgba(255,255,255,0.06)" stroke="#222" strokeWidth="0.5" />

                    {hpPct > 0 && (
                        <path
                            d={hpFill}
                            fill={glitchBurst ? "#FF00FF" : hpColor}
                            stroke="none"
                            opacity={glitchBurst ? 0.6 + sRand(frame * 23) * 0.4 : 0.85}
                        />
                    )}

                    {/* HP number — glitched text */}
                    <text x="268" y="24" fill="#FFFFFF" textAnchor="middle" style={{ ...FONT, fontSize: "13px" }}>
                        {hpDisplay}
                    </text>
                    {!glitchBurst && <text x="290" y="24" fill="#555" style={{ ...FONT, fontSize: "11px" }}>/100</text>}

                    {/* Status line */}
                    <text x="12" y="46" fill={statusColor} style={{ ...FONT, fontSize: "11px", textShadow: `0 0 6px ${statusColor}66` }}>
                        {status}
                    </text>

                    {/* Glitch scanline across HP bar */}
                    {isGlitching && sRand(frame * 29) < 0.3 && (
                        <rect
                            x="0"
                            y={sRand(frame * 37) * 50}
                            width="340"
                            height="3"
                            fill={`rgba(255,0,255,${0.1 + sRand(frame * 41) * 0.3})`}
                        />
                    )}
                </svg>
            </div>

            {/* ════ TOP-RIGHT: SPEED ═════════════════════════════════════ */}
            <div style={{ position: "absolute", top: 20, right: 20 }}>
                <div
                    style={{
                        background: "rgba(5,5,15,0.85)",
                        border: `1px solid ${speed >= 120 ? "#FF444466" : "#1a1a2e"}`,
                        borderRadius: "2px",
                        padding: "8px 18px",
                        minWidth: "160px",
                    }}
                >
                    <div style={{ ...FONT, fontSize: "10px", color: "#555", letterSpacing: "3px", marginBottom: "2px" }}>
                        {glitchBurst ? "V̸E̷L̶O̵C̶I̴T̵Y̷" : "VELOCITY"}
                    </div>
                    <div style={{
                        ...FONT,
                        fontSize: "28px",
                        color: speed >= 120 ? "#FF4444" : speed >= 80 ? "#FFD700" : "#00FF41",
                        textShadow: speed >= 120 ? "0 0 12px #FF444466" : "0 0 8px #00FF4133",
                        lineHeight: 1,
                    }}>
                        {glitchBurst ? "???" : Math.round(speed)}
                        <span style={{ fontSize: "12px", color: "#555", marginLeft: "4px" }}>MPH</span>
                    </div>
                    {speed >= 120 && !glitchBurst && (
                        <div style={{ ...FONT, fontSize: "9px", color: "#FF4444", marginTop: "2px", letterSpacing: "2px" }}>
                            TERMINAL VELOCITY
                        </div>
                    )}
                    {speed >= 120 && glitchBurst && (
                        <div style={{ ...FONT, fontSize: "9px", color: "#FF00FF", marginTop: "2px", letterSpacing: "2px" }}>
                            SPEED_OVERFLOW
                        </div>
                    )}
                </div>
            </div>

            {/* ════ BOTTOM-LEFT: ALTITUDE ════════════════════════════════ */}
            <div style={{ position: "absolute", bottom: 100, left: 20 }}>
                <div
                    style={{
                        background: "rgba(5,5,15,0.85)",
                        border: `1px solid ${altitude <= 1000 && altitude > 0 ? "#FF004066" : "#1a1a2e"}`,
                        borderRadius: "2px",
                        padding: "8px 18px",
                        minWidth: "200px",
                    }}
                >
                    <div style={{ ...FONT, fontSize: "10px", color: "#555", letterSpacing: "3px", marginBottom: "2px" }}>
                        {glitchBurst ? "A̷L̸T̶" : "ALTITUDE"}
                    </div>
                    <div style={{
                        ...FONT,
                        fontSize: "28px",
                        color: altitude <= 0 ? "#00FF41" : altitude <= 1000 ? "#FF0040" : altitude <= 5000 ? "#FFD700" : "#00BFFF",
                        textShadow: altitude <= 1000 && altitude > 0 ? "0 0 10px #FF004044" : "0 0 8px #00BFFF33",
                        lineHeight: 1,
                    }}>
                        {glitchBurst && altitude > 0 ? `${Math.round(altitude + sRandBi(frame * 43) * 500)}` : altitude > 0 ? altitude.toLocaleString() : "GND"}
                        <span style={{ fontSize: "12px", color: "#555", marginLeft: "4px" }}>
                            {altitude > 0 ? "FT" : ""}
                        </span>
                    </div>
                </div>
            </div>

            {/* ════ BOTTOM-RIGHT: VERTICAL ALTIMETER ═════════════════════ */}
            <div style={{ position: "absolute", bottom: 100, right: 24 }}>
                <svg width="40" height="180" viewBox="0 0 40 180">
                    <rect x="13" y="4" width="14" height="172" rx="3" fill="rgba(5,5,15,0.8)" stroke="#1a1a2e" strokeWidth="1" />

                    {(() => {
                        const ratio = Math.min(altitude, 30000) / 30000;
                        const fillH = 168 * ratio;
                        return (
                            <rect
                                x="15"
                                y={6 + 168 - fillH}
                                width="10"
                                height={fillH}
                                rx="2"
                                fill={glitchBurst ? "#FF00FF" : "#00BFFF"}
                                opacity={glitchBurst ? 0.4 + sRand(frame * 47) * 0.4 : 0.6}
                            />
                        );
                    })()}

                    {[
                        { t: 1, label: "30K" },
                        { t: 0.67, label: "20K" },
                        { t: 0.33, label: "10K" },
                        { t: 0, label: "0" },
                    ].map(({ t, label }, i) => (
                        <g key={i}>
                            <line x1="8" y1={6 + 168 * (1 - t)} x2="13" y2={6 + 168 * (1 - t)} stroke="#444" strokeWidth="1" />
                            <text x="4" y={10 + 168 * (1 - t)} fill="#444" textAnchor="end" style={{ fontSize: "6px", fontFamily: "monospace" }}>
                                {label}
                            </text>
                        </g>
                    ))}

                    {(() => {
                        const ratio = Math.min(altitude, 30000) / 30000;
                        const y = 6 + 168 * (1 - ratio);
                        return (
                            <polygon
                                points={`30,${y} 38,${y - 4} 38,${y + 4}`}
                                fill={altitude <= 1000 ? "#FF0040" : glitchBurst ? "#FF00FF" : "#00BFFF"}
                            />
                        );
                    })()}
                </svg>
            </div>

            {/* ════ CRITICAL RED OVERLAY ═════════════════════════════════ */}
            {hp <= 20 && hp > 0 && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        pointerEvents: "none",
                        boxShadow: `inset 0 0 ${hp <= 5 ? 120 : 60}px rgba(255,0,0,${hp <= 5 ? 0.35 : 0.12})`,
                        border: hp <= 5 ? "3px solid rgba(255,0,0,0.4)" : "none",
                    }}
                />
            )}

            {/* ════ HEAVY GLITCH: FULL SCREEN NOISE BARS ════════════════ */}
            {isHeavyGlitch && sRand(frame * 53) < 0.25 && (
                <>
                    <div
                        style={{
                            position: "absolute",
                            left: 0,
                            width: "100%",
                            height: `${4 + sRand(frame * 59) * 8}px`,
                            top: `${sRand(frame * 61) * 100}%`,
                            background: `rgba(255,0,255,${0.08 + sRand(frame * 67) * 0.15})`,
                            pointerEvents: "none",
                        }}
                    />
                    <div
                        style={{
                            position: "absolute",
                            left: 0,
                            width: "100%",
                            height: "2px",
                            top: `${sRand(frame * 71) * 100}%`,
                            background: `rgba(0,255,255,${0.1 + sRand(frame * 73) * 0.15})`,
                            pointerEvents: "none",
                        }}
                    />
                </>
            )}
        </div>
    );
};

export default GamerHUD;
