import React, { useMemo } from "react";
import { useCurrentFrame, interpolate, AbsoluteFill, Audio } from "remotion";
import { Stickman } from "../components/Stickman";
import { SkyBackground } from "../components/SkyBackground";
import { wobbleLinePath, wobbleEllipsePath } from "../hooks/useWobble";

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
// CRUDE MS PAINT PLANE — interior cross-section
// ═══════════════════════════════════════════════════════════════════════════
const PlaneInterior: React.FC<{ frame: number; wobbleSeed: number }> = ({ frame, wobbleSeed }) => {
    const s = wobbleSeed;

    // Plane body outline
    const fuselageTop = wobbleLinePath(100, 200, 1820, 200, s + 1, 4);
    const fuselageBot = wobbleLinePath(100, 800, 1820, 800, s + 2, 4);
    const wallLeft = wobbleLinePath(100, 200, 100, 800, s + 3, 3);
    const wallRight = wobbleLinePath(1820, 200, 1820, 800, s + 4, 3);

    // Window circles (badly drawn)
    const windows = [300, 550, 800, 1050, 1300, 1550].map((x, i) =>
        wobbleEllipsePath(x, 260, 30, 25, s + 10 + i, 3)
    );

    // Floor line
    const floor = wobbleLinePath(100, 700, 1820, 700, s + 20, 3);

    // Seat outlines
    const seatBack = (sx: number, i: number) => wobbleLinePath(sx, 500, sx, 690, s + 30 + i, 2.5);
    const seatBase = (sx: number, i: number) => wobbleLinePath(sx, 690, sx + 80, 690, s + 40 + i, 2.5);

    // Plane door (open!) on the right side
    const doorTop = wobbleLinePath(1650, 250, 1800, 250, s + 50, 3);
    const doorBot = wobbleLinePath(1650, 680, 1800, 680, s + 51, 3);
    const doorLeft = wobbleLinePath(1650, 250, 1650, 680, s + 52, 3);

    // Turbulence shake
    const shakeX = sRandBi(frame * 7) * 2;
    const shakeY = sRandBi(frame * 11) * 1.5;

    return (
        <svg
            width="1920"
            height="1080"
            viewBox="0 0 1920 1080"
            style={{ position: "absolute", top: 0, left: 0, transform: `translate(${shakeX}px, ${shakeY}px)` }}
        >
            {/* Sky visible through windows */}
            <rect width="1920" height="1080" fill="#C0C0C0" />

            {/* Fuselage walls */}
            <path d={fuselageTop} fill="none" stroke="#333" strokeWidth="4" />
            <path d={fuselageBot} fill="none" stroke="#333" strokeWidth="4" />
            <path d={wallLeft} fill="none" stroke="#333" strokeWidth="4" />
            <path d={wallRight} fill="none" stroke="#333" strokeWidth="4" />

            {/* Floor */}
            <path d={floor} fill="none" stroke="#666" strokeWidth="3" />

            {/* Fill interior */}
            <rect x="105" y="205" width="1710" height="490" fill="#E8E0D0" opacity="0.6" />
            <rect x="105" y="700" width="1710" height="95" fill="#8B7355" opacity="0.4" />

            {/* Windows — blue sky behind */}
            {windows.map((w, i) => (
                <g key={`win-${i}`}>
                    <path d={w} fill="#87CEEB" stroke="#555" strokeWidth="2" />
                </g>
            ))}

            {/* Seats */}
            {[400, 600, 800, 1000].map((sx, i) => (
                <g key={`seat-${i}`}>
                    <path d={seatBack(sx, i)} fill="none" stroke="#4A3728" strokeWidth="3" />
                    <path d={seatBase(sx, i)} fill="none" stroke="#4A3728" strokeWidth="3" />
                    <rect x={sx + 5} y={510} width={70} height={175} rx="3" fill="#6B4C3B" opacity="0.4" />
                </g>
            ))}

            {/* Open door — wind lines streaming out */}
            <path d={doorTop} fill="none" stroke="#FF4444" strokeWidth="3" />
            <path d={doorBot} fill="none" stroke="#FF4444" strokeWidth="3" />
            <path d={doorLeft} fill="none" stroke="#FF4444" strokeWidth="3" strokeDasharray="8 4" />

            {/* "EXIT" sign above door */}
            <rect x="1670" y="220" width="60" height="25" fill="#FF0000" rx="2" />
            <text x="1700" y="238" fill="#FFFFFF" textAnchor="middle" fontFamily='"Arial", sans-serif' fontSize="14" fontWeight="bold">
                EXIT
            </text>

            {/* Wind lines from open door */}
            {Array.from({ length: 6 }).map((_, i) => {
                const y = 300 + i * 60;
                const drift = ((frame * 3 + i * 40) % 200);
                return (
                    <line
                        key={`wind-${i}`}
                        x1={1650 - drift}
                        y1={y + sRandBi(i * 13) * 15}
                        x2={1650 - drift - 40 - sRand(i * 19) * 30}
                        y2={y + sRandBi(i * 17) * 10}
                        stroke="#87CEEB"
                        strokeWidth="2"
                        opacity={0.3 + sRand(i * 23) * 0.3}
                        strokeLinecap="round"
                    />
                );
            })}
        </svg>
    );
};

// ═══════════════════════════════════════════════════════════════════════════
// CAT STICKMAN — smug little creature
// ═══════════════════════════════════════════════════════════════════════════
const CatStickman: React.FC<{ x: number; y: number; seed: number; scale?: number }> = ({
    x, y, seed, scale = 1,
}) => {
    const body = wobbleEllipsePath(0, 0, 18, 14, seed + 100, 2.5);
    const head = wobbleEllipsePath(0, -22, 14, 12, seed + 200, 2.5);
    const earL = `M${-8 + sRandBi(seed) * 1.5},${-30} L${-14 + sRandBi(seed + 1) * 2},${-45} L${-2 + sRandBi(seed + 2) * 1.5},${-34}`;
    const earR = `M${8 + sRandBi(seed + 3) * 1.5},${-30} L${14 + sRandBi(seed + 4) * 2},${-45} L${2 + sRandBi(seed + 5) * 1.5},${-34}`;
    const tail = `M${16},${5} Q${30 + sRandBi(seed + 6) * 4},${-10 + sRandBi(seed + 7) * 5} ${25 + sRandBi(seed + 8) * 3},${-25}`;

    // Smug face
    const eyeL = wobbleEllipsePath(-5, -24, 2, 1.5, seed + 300, 1);
    const eyeR = wobbleEllipsePath(5, -24, 2, 1.5, seed + 400, 1);
    const mouth = `M${-4},${-18} Q${0},${-15} ${4},${-18}`; // smirk

    // Legs
    const legs = [
        wobbleLinePath(-10, 12, -14, 28, seed + 500, 2),
        wobbleLinePath(-3, 14, -5, 28, seed + 510, 2),
        wobbleLinePath(3, 14, 5, 28, seed + 520, 2),
        wobbleLinePath(10, 12, 14, 28, seed + 530, 2),
    ];

    return (
        <g transform={`translate(${x}, ${y}) scale(${scale})`}>
            <path d={tail} fill="none" stroke="#333" strokeWidth="2.5" strokeLinecap="round" />
            <path d={body} fill="#FFD700" stroke="#333" strokeWidth="2.5" />
            {legs.map((l, i) => (
                <path key={i} d={l} fill="none" stroke="#333" strokeWidth="2" strokeLinecap="round" />
            ))}
            <path d={head} fill="#FFD700" stroke="#333" strokeWidth="2.5" />
            <path d={earL} fill="#FFD700" stroke="#333" strokeWidth="2" />
            <path d={earR} fill="#FFD700" stroke="#333" strokeWidth="2" />
            <path d={eyeL} fill="#333" stroke="none" />
            <path d={eyeR} fill="#333" stroke="none" />
            <path d={mouth} fill="none" stroke="#333" strokeWidth="1.5" />
        </g>
    );
};

// ═══════════════════════════════════════════════════════════════════════════
// PLANE SCENE — First 45 seconds (1350 frames at 30fps)
// ═══════════════════════════════════════════════════════════════════════════
export const PlaneScene: React.FC = () => {
    const frame = useCurrentFrame();

    // ── Phase timings (in frames) ─────────────────────────────────────────
    const PHASE = {
        SITTING: { start: 0, end: 240 },         // 0-8s: peaceful plane interior
        ARGUMENT: { start: 240, end: 600 },       // 8-20s: friend confrontation
        KICK: { start: 600, end: 810 },           // 20-27s: THE KICK (SFX moment)
        FALLING_START: { start: 810, end: 1350 }, // 27-45s: falling away from plane
    };

    const isIn = (phase: { start: number; end: number }) =>
        frame >= phase.start && frame < phase.end;

    // ── Stickman positions ────────────────────────────────────────────────
    const heroX = isIn(PHASE.SITTING) || isIn(PHASE.ARGUMENT)
        ? 800  // In a seat
        : isIn(PHASE.KICK)
            ? interpolate(frame, [PHASE.KICK.start, PHASE.KICK.end], [800, 1750], { extrapolateRight: "clamp" })
            : 960; // Falling (center)

    const heroY = isIn(PHASE.SITTING) || isIn(PHASE.ARGUMENT)
        ? 530  // Seated
        : isIn(PHASE.KICK)
            ? interpolate(frame, [PHASE.KICK.start, PHASE.KICK.end], [530, 600], { extrapolateRight: "clamp" })
            : 380; // Falling

    // Hero action state
    const heroAction = isIn(PHASE.SITTING) ? "IDLE" as const
        : isIn(PHASE.ARGUMENT) ? "PANIC" as const
            : isIn(PHASE.KICK) ? "KICKED" as const
                : "FALLING" as const;

    // Friend stickman kick animation
    const friendLegAngle = isIn(PHASE.KICK)
        ? interpolate(frame, [PHASE.KICK.start, PHASE.KICK.start + 10, PHASE.KICK.start + 20], [15, 80, 15], { extrapolateRight: "clamp" })
        : 15;

    // Plane visibility (fades as hero falls away)
    const planeOpacity = isIn(PHASE.FALLING_START)
        ? interpolate(frame, [PHASE.FALLING_START.start, PHASE.FALLING_START.start + 300], [1, 0], { extrapolateRight: "clamp" })
        : 1;

    // Sky visibility (appears as plane fades)
    const skyOpacity = isIn(PHASE.FALLING_START)
        ? interpolate(frame, [PHASE.FALLING_START.start, PHASE.FALLING_START.start + 200], [0, 1], { extrapolateRight: "clamp" })
        : 0;

    // Impact keyword flash
    const showKeyword = (text: string, startF: number, duration: number = 30, color: string = "#FF0000") => {
        if (frame < startF || frame > startF + duration) return null;
        const localF = frame - startF;
        const scale = interpolate(localF, [0, 4, duration * 0.7, duration], [0, 1.3, 1, 0], { extrapolateRight: "clamp" });
        const rot = sRandBi(startF * 7) * 8;
        return (
            <div
                key={text}
                style={{
                    position: "absolute",
                    top: "35%",
                    left: "50%",
                    transform: `translate(-50%, -50%) scale(${scale}) rotate(${rot}deg)`,
                    fontFamily: '"Impact", "Arial Black", sans-serif',
                    fontSize: "96px",
                    fontWeight: 900,
                    color,
                    textShadow: `4px 4px 0 #000, -2px -2px 0 #000, 0 0 20px ${color}66`,
                    letterSpacing: "6px",
                    pointerEvents: "none",
                    whiteSpace: "nowrap",
                    zIndex: 150,
                }}
            >
                {text}
            </div>
        );
    };

    return (
        <AbsoluteFill style={{ background: "#0a0a0f" }}>
            {/* Sky background (visible when falling) */}
            {skyOpacity > 0 && (
                <div style={{ position: "absolute", inset: 0, opacity: skyOpacity }}>
                    <SkyBackground
                        altitude={interpolate(frame, [PHASE.FALLING_START.start, PHASE.FALLING_START.end], [30000, 29000], { extrapolateRight: "clamp" })}
                        speed={interpolate(frame, [PHASE.FALLING_START.start, PHASE.FALLING_START.end], [0, 80], { extrapolateRight: "clamp" })}
                        frame={frame}
                    />
                </div>
            )}

            {/* Plane interior (fades out) */}
            <div style={{ position: "absolute", inset: 0, opacity: planeOpacity }}>
                <PlaneInterior frame={frame} wobbleSeed={frame} />

                <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", top: 0, left: 0 }}>
                    {/* Friend stickman — standing near seat */}
                    {(isIn(PHASE.SITTING) || isIn(PHASE.ARGUMENT) || isIn(PHASE.KICK)) && (
                        <Stickman
                            x={1100}
                            y={480}
                            scale={2.2}
                            action={isIn(PHASE.KICK) ? "IDLE" : "IDLE"}
                            localFrame={frame}
                            noiseSeed={frame}
                            wobbleAmplitude={2}
                            strokeWidth={3}
                            expression="smug"
                            rightLegAngle={friendLegAngle}
                        />
                    )}

                    {/* Cat — sitting smugly on a seat */}
                    {(isIn(PHASE.SITTING) || isIn(PHASE.ARGUMENT) || isIn(PHASE.KICK)) && (
                        <CatStickman x={1200} y={650} seed={frame} scale={2} />
                    )}

                    {/* Hero stickman */}
                    {planeOpacity > 0.3 && (
                        <Stickman
                            x={heroX}
                            y={heroY}
                            scale={2.5}
                            action={heroAction}
                            localFrame={frame - (isIn(PHASE.KICK) ? PHASE.KICK.start : isIn(PHASE.ARGUMENT) ? PHASE.ARGUMENT.start : 0)}
                            noiseSeed={frame}
                            wobbleAmplitude={heroAction === "KICKED" ? 5 : 3}
                            strokeWidth={3.5}
                        />
                    )}
                </svg>
            </div>

            {/* Falling hero (after leaving plane) */}
            {isIn(PHASE.FALLING_START) && skyOpacity > 0.5 && (
                <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
                    <Stickman
                        x={960}
                        y={380}
                        scale={2.8}
                        action="FALLING"
                        localFrame={frame - PHASE.FALLING_START.start}
                        noiseSeed={frame}
                        wobbleAmplitude={3.5}
                        strokeWidth={3.5}
                    />
                </svg>
            )}

            {/* ═══ IMPACT KEYWORDS ═══ */}
            {showKeyword("30,000 FT", 30, 40, "#FF4444")}
            {showKeyword("FOR A CAT.", 180, 35, "#FFD700")}
            {showKeyword("KICKED OUT", PHASE.KICK.start + 5, 30, "#FF0000")}
            {showKeyword("NO PARACHUTE", PHASE.KICK.start + 80, 40, "#FF4444")}
            {showKeyword("SKILL ISSUE", PHASE.FALLING_START.start + 200, 35, "#FFD700")}

            {/* ═══ SFX MARKERS (visual indicators) ═══ */}
            {/* Kick SFX flash */}
            {frame >= PHASE.KICK.start && frame < PHASE.KICK.start + 4 && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        background: "#FFFFFF",
                        opacity: interpolate(frame - PHASE.KICK.start, [0, 4], [0.8, 0]),
                        pointerEvents: "none",
                    }}
                />
            )}

            {/* Scream text near stickman */}
            {frame >= PHASE.KICK.start + 5 && frame < PHASE.KICK.start + 40 && (
                <div
                    style={{
                        position: "absolute",
                        top: "30%",
                        right: "10%",
                        fontFamily: '"Comic Sans MS", cursive',
                        fontSize: "48px",
                        fontWeight: "bold",
                        color: "#FF0000",
                        transform: `rotate(${sRandBi(frame * 3) * 10}deg)`,
                        textShadow: "2px 2px 0 #000",
                    }}
                >
                    AAAAAHHH!!!
                </div>
            )}

            {/* Scene debug */}
            <div
                style={{
                    position: "absolute",
                    top: 8,
                    right: 8,
                    fontFamily: "monospace",
                    fontSize: "10px",
                    color: "rgba(255,255,255,0.2)",
                    zIndex: 300,
                }}
            >
                PLANE | f:{frame}/1350
            </div>
        </AbsoluteFill>
    );
};

export default PlaneScene;
