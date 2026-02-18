import React, { useMemo } from "react";
import { wobbleEllipsePath, wobbleLinePath } from "../hooks/useWobble";

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════
export type StickmanExpression = "neutral" | "scared" | "screaming" | "dead" | "smug";
export type StickmanAction = "IDLE" | "KICKED" | "PANIC" | "PHYSICS_PRO" | "SPLAT" | "FALLING";

export interface StickmanProps {
    x: number;
    y: number;
    scale?: number;
    headTilt?: number;
    leftArmAngle?: number;
    rightArmAngle?: number;
    leftLegAngle?: number;
    rightLegAngle?: number;
    bodyBend?: number;
    wobbleAmplitude?: number;
    /** Changes every frame → stickman "vibrates" like a nervous hand is drawing it */
    noiseSeed?: number;
    strokeColor?: string;
    strokeWidth?: number;
    expression?: StickmanExpression;
    /** Action state: overrides limb angles + expression */
    action?: StickmanAction;
    /** Local frame within current scene (for action animations) */
    localFrame?: number;
    opacity?: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// SEEDED PRNG — deterministic per frame, no flickering
// ═══════════════════════════════════════════════════════════════════════════
function sRand(seed: number): number {
    let s = (seed | 0) + 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Returns value in [-1, 1] */
function sRandBi(seed: number): number {
    return sRand(seed) * 2 - 1;
}

// ═══════════════════════════════════════════════════════════════════════════
// ANATOMY — proportions in local SVG units
// ═══════════════════════════════════════════════════════════════════════════
const HEAD_RX = 22;
const HEAD_RY = 25;
const HEAD_CY = -30;

const BODY_LEN = 70;
const SHOULDER_Y = 5;
const ARM_LEN = 55;
const HIP_Y = BODY_LEN;
const LEG_LEN = 65;

// ═══════════════════════════════════════════════════════════════════════════
// ACTION STATE → POSE OVERRIDES
// ═══════════════════════════════════════════════════════════════════════════
function getActionPose(action: StickmanAction, localFrame: number, seed: number) {
    const f = localFrame;

    switch (action) {
        case "KICKED":
            // Flung backward — arms and legs flailing wildly, body arched
            return {
                bodyBend: -25 + Math.sin(f * 0.3) * 15,
                headTilt: 20 + Math.sin(f * 0.4) * 25,
                leftArmAngle: -120 + Math.sin(f * 0.8) * 60,
                rightArmAngle: 100 + Math.sin(f * 0.7 + 1.5) * 50,
                leftLegAngle: 40 + Math.sin(f * 0.6) * 40,
                rightLegAngle: -35 + Math.sin(f * 0.5 + 2) * 45,
                expression: "screaming" as StickmanExpression,
                extraWobble: 4,
            };

        case "PANIC":
            // Violent shaking — limbs juddering, eyes darting
            return {
                bodyBend: sRandBi(f * 13) * 8,
                headTilt: sRandBi(f * 17) * 20,
                leftArmAngle: -70 + sRandBi(f * 23) * 50,
                rightArmAngle: 70 + sRandBi(f * 29) * 50,
                leftLegAngle: 15 + sRandBi(f * 37) * 20,
                rightLegAngle: -15 + sRandBi(f * 43) * 20,
                expression: "scared" as StickmanExpression,
                extraWobble: 5,
            };

        case "PHYSICS_PRO":
            // Pencil dive or X-position — arms tight, body straight
            return {
                bodyBend: 0,
                headTilt: Math.sin(f * 0.05) * 3,
                leftArmAngle: 5 + Math.sin(f * 0.1) * 3,       // Arms tucked
                rightArmAngle: -5 + Math.sin(f * 0.1 + 1) * 3,
                leftLegAngle: 3,
                rightLegAngle: -3,
                expression: "smug" as StickmanExpression,
                extraWobble: 1.5,
            };

        case "SPLAT":
            // Flat on ground — body bent 90°, limbs splayed, everything distorted
            return {
                bodyBend: 85 + sRandBi(seed * 3) * 5,
                headTilt: 70 + sRandBi(seed * 5) * 10,
                leftArmAngle: -160 + sRandBi(seed * 7) * 15,
                rightArmAngle: 160 + sRandBi(seed * 11) * 15,
                leftLegAngle: -80 + sRandBi(seed * 13) * 10,
                rightLegAngle: 80 + sRandBi(seed * 17) * 10,
                expression: "dead" as StickmanExpression,
                extraWobble: 6,
            };

        case "FALLING":
            // Standard free-fall — flailing but rhythmic
            return {
                bodyBend: Math.sin(f * 0.08) * 8,
                headTilt: Math.sin(f * 0.25) * 12,
                leftArmAngle: Math.sin(f * 0.2) * 50 + 30,
                rightArmAngle: Math.sin(f * 0.2 + Math.PI) * 50 - 30,
                leftLegAngle: Math.sin(f * 0.15) * 25 + 10,
                rightLegAngle: Math.sin(f * 0.15 + Math.PI) * 25 - 10,
                expression: "scared" as StickmanExpression,
                extraWobble: 3,
            };

        case "IDLE":
        default:
            return {
                bodyBend: 0,
                headTilt: 0,
                leftArmAngle: 20,
                rightArmAngle: -20,
                leftLegAngle: 15,
                rightLegAngle: -15,
                expression: "neutral" as StickmanExpression,
                extraWobble: 0,
            };
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// FACE RENDERING
// ═══════════════════════════════════════════════════════════════════════════
function getEyePaths(
    expression: StickmanExpression,
    seed: number,
    amp: number,
    localFrame: number
) {
    const ey = HEAD_CY - 3;

    switch (expression) {
        case "screaming": {
            // Wide open — large wobbly circles
            const eyeShake = sRandBi(localFrame * 41) * 3;
            return {
                left: wobbleEllipsePath(-8 + eyeShake, ey, 4, 5, seed + 200, amp * 0.5),
                right: wobbleEllipsePath(8 - eyeShake, ey, 4, 5, seed + 300, amp * 0.5),
                fillLeft: "#FFFFFF",
                fillRight: "#FFFFFF",
                pupilLeft: wobbleEllipsePath(-8 + eyeShake, ey + 1, 2, 2.5, seed + 210, amp * 0.3),
                pupilRight: wobbleEllipsePath(8 - eyeShake, ey + 1, 2, 2.5, seed + 310, amp * 0.3),
            };
        }
        case "scared": {
            // Dart around — pupils move rapidly
            const dartX = sRandBi(localFrame * 67) * 2;
            const dartY = sRandBi(localFrame * 71) * 1.5;
            return {
                left: wobbleEllipsePath(-8, ey, 3.5, 4, seed + 200, amp * 0.4),
                right: wobbleEllipsePath(8, ey, 3.5, 4, seed + 300, amp * 0.4),
                fillLeft: "#FFFFFF",
                fillRight: "#FFFFFF",
                pupilLeft: wobbleEllipsePath(-8 + dartX, ey + dartY, 1.8, 2, seed + 210, amp * 0.2),
                pupilRight: wobbleEllipsePath(8 + dartX, ey + dartY, 1.8, 2, seed + 310, amp * 0.2),
            };
        }
        case "dead": {
            // X eyes
            const lx = -8, rx = 8;
            return {
                left: `M${lx - 3},${ey - 3}L${lx + 3},${ey + 3}M${lx + 3},${ey - 3}L${lx - 3},${ey + 3}`,
                right: `M${rx - 3},${ey - 3}L${rx + 3},${ey + 3}M${rx + 3},${ey - 3}L${rx - 3},${ey + 3}`,
                fillLeft: "none",
                fillRight: "none",
                pupilLeft: "",
                pupilRight: "",
            };
        }
        case "smug": {
            // Half-closed confident look
            return {
                left: wobbleEllipsePath(-8, ey + 1, 3, 2, seed + 200, amp * 0.3),
                right: wobbleEllipsePath(8, ey + 1, 3, 2, seed + 300, amp * 0.3),
                fillLeft: "#000000",
                fillRight: "#000000",
                pupilLeft: "",
                pupilRight: "",
            };
        }
        case "neutral":
        default:
            return {
                left: wobbleEllipsePath(-8, ey, 2.5, 2.5, seed + 200, amp * 0.3),
                right: wobbleEllipsePath(8, ey, 2.5, 2.5, seed + 300, amp * 0.3),
                fillLeft: "#000000",
                fillRight: "#000000",
                pupilLeft: "",
                pupilRight: "",
            };
    }
}

function getMouthPath(expression: StickmanExpression, seed: number, amp: number): string {
    const cx = 0;
    const cy = HEAD_CY + 12;

    switch (expression) {
        case "screaming":
            return wobbleEllipsePath(cx, cy + 2, 9, 12, seed + 900, amp * 0.6);
        case "scared":
            return wobbleEllipsePath(cx, cy, 5, 7, seed + 900, amp * 0.4);
        case "dead":
            // Wavy dead line
            return wobbleLinePath(cx - 8, cy + 2, cx + 8, cy + 2, seed + 900, amp * 0.8);
        case "smug":
            // Slight smirk — curved line going up on one side
            return `M${cx - 6},${cy} Q${cx},${cy - 4} ${cx + 7},${cy - 2}`;
        case "neutral":
        default:
            return wobbleLinePath(cx - 7, cy, cx + 7, cy, seed + 900, amp * 0.3);
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// ACCESSORY DETAILS — action lines, sweat drops, etc.
// ═══════════════════════════════════════════════════════════════════════════
function getAccessories(
    action: StickmanAction,
    seed: number,
    localFrame: number,
    strokeColor: string,
    strokeWidth: number
): React.ReactNode[] {
    const extras: React.ReactNode[] = [];

    // Sweat drops when scared/panicking
    if (action === "PANIC" || action === "FALLING") {
        const dropCount = action === "PANIC" ? 4 : 2;
        for (let i = 0; i < dropCount; i++) {
            const dx = sRandBi(seed + i * 100) * 40;
            const startY = -50 + sRandBi(seed + i * 200) * 20;
            const drift = ((localFrame * (2 + i)) % 80) - 10;
            extras.push(
                <path
                    key={`sweat-${i}`}
                    d={`M${dx},${startY + drift} Q${dx + 2},${startY + drift + 6} ${dx},${startY + drift + 10}`}
                    fill="none"
                    stroke="#4FC3F7"
                    strokeWidth={strokeWidth * 0.5}
                    strokeLinecap="round"
                    opacity={0.6}
                />
            );
        }
    }

    // Impact lines for KICKED
    if (action === "KICKED") {
        for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2 + sRand(seed + i * 70) * 0.5;
            const r1 = 60 + sRand(seed + i * 90) * 20;
            const r2 = r1 + 15 + sRand(seed + i * 110) * 15;
            extras.push(
                <line
                    key={`impact-${i}`}
                    x1={Math.cos(angle) * r1}
                    y1={20 + Math.sin(angle) * r1}
                    x2={Math.cos(angle) * r2}
                    y2={20 + Math.sin(angle) * r2}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth * 0.7}
                    strokeLinecap="round"
                    opacity={0.5}
                />
            );
        }
    }

    // SPLAT effect — impact star and bone fragments
    if (action === "SPLAT") {
        // Star burst from body center
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const r = 30 + sRand(seed + i * 50) * 40;
            extras.push(
                <line
                    key={`splat-${i}`}
                    x1={0}
                    y1={HIP_Y * 0.5}
                    x2={Math.cos(angle) * r}
                    y2={HIP_Y * 0.5 + Math.sin(angle) * r}
                    stroke="#FF0000"
                    strokeWidth={strokeWidth * 0.6}
                    strokeLinecap="round"
                    opacity={0.4}
                    strokeDasharray="4 3"
                />
            );
        }

        // "Crack" text near impact
        extras.push(
            <text
                key="crack"
                x={-35 + sRandBi(seed * 99) * 10}
                y={HIP_Y + 30}
                fill="#FF0000"
                fontFamily='"Comic Sans MS", "Comic Neue", cursive'
                fontSize="16"
                fontWeight="bold"
                opacity={0.7}
                transform={`rotate(${sRandBi(seed * 77) * 15}, -35, ${HIP_Y + 30})`}
            >
                *CRACK*
            </text>
        );
    }

    return extras;
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN STICKMAN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════
export const Stickman: React.FC<StickmanProps> = ({
    x, y,
    scale = 1,
    headTilt: propHeadTilt = 0,
    leftArmAngle: propLeftArm = 20,
    rightArmAngle: propRightArm = -20,
    leftLegAngle: propLeftLeg = 15,
    rightLegAngle: propRightLeg = -15,
    bodyBend: propBodyBend = 0,
    wobbleAmplitude = 3,
    noiseSeed = 42,
    strokeColor = "#000000",
    strokeWidth = 3.5,
    expression: propExpression = "neutral",
    action = "IDLE",
    localFrame = 0,
    opacity = 1,
}) => {
    // If an action state is set, override pose props
    const actionPose = getActionPose(action, localFrame, noiseSeed);
    const isActionDriven = action !== "IDLE";

    const headTilt = isActionDriven ? actionPose.headTilt : propHeadTilt;
    const leftArmAngle = isActionDriven ? actionPose.leftArmAngle : propLeftArm;
    const rightArmAngle = isActionDriven ? actionPose.rightArmAngle : propRightArm;
    const leftLegAngle = isActionDriven ? actionPose.leftLegAngle : propLeftLeg;
    const rightLegAngle = isActionDriven ? actionPose.rightLegAngle : propRightLeg;
    const bodyBend = isActionDriven ? actionPose.bodyBend : propBodyBend;
    const expression = isActionDriven ? actionPose.expression : propExpression;
    const totalWobble = wobbleAmplitude + (isActionDriven ? actionPose.extraWobble : 0);

    // ── Generate ALL paths every frame (deterministic via seed) ────────────
    // noiseSeed should be the global frame → paths change every frame = nervous hand
    const paths = useMemo(() => {
        const amp = totalWobble;
        const s = noiseSeed;

        return {
            head: wobbleEllipsePath(0, HEAD_CY, HEAD_RX, HEAD_RY, s + 100, amp),
            body: wobbleLinePath(0, 0, 0, BODY_LEN, s + 400, amp),
            leftArm: wobbleLinePath(0, SHOULDER_Y, -ARM_LEN * 0.7, SHOULDER_Y + ARM_LEN * 0.7, s + 500, amp),
            rightArm: wobbleLinePath(0, SHOULDER_Y, ARM_LEN * 0.7, SHOULDER_Y + ARM_LEN * 0.7, s + 600, amp),
            leftLeg: wobbleLinePath(0, HIP_Y, -LEG_LEN * 0.4, HIP_Y + LEG_LEN, s + 700, amp),
            rightLeg: wobbleLinePath(0, HIP_Y, LEG_LEN * 0.4, HIP_Y + LEG_LEN, s + 800, amp),
            mouth: getMouthPath(expression, s, amp),
            ...getEyePaths(expression, s, amp, localFrame),
        };
    }, [totalWobble, noiseSeed, expression, localFrame]);

    const stroke: React.CSSProperties = {
        fill: "none",
        stroke: strokeColor,
        strokeWidth,
        strokeLinecap: "round",
        strokeLinejoin: "round",
    };

    const accessories = useMemo(
        () => getAccessories(action, noiseSeed, localFrame, strokeColor, strokeWidth),
        [action, noiseSeed, localFrame, strokeColor, strokeWidth]
    );

    return (
        <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={opacity}>
            {/* Action accessories (behind body) */}
            {accessories}

            {/* Body hierarchy */}
            <g transform={`rotate(${bodyBend}, 0, 0)`}>
                {/* Torso */}
                <path d={paths.body} style={stroke} />

                {/* Head */}
                <g transform={`rotate(${headTilt}, 0, 0)`}>
                    {/* Head shape */}
                    <path d={paths.head} style={{ ...stroke, fill: "#FFFFFF" }} />

                    {/* Eyes */}
                    <path d={paths.left} fill={paths.fillLeft} stroke={expression === "dead" ? strokeColor : "none"} strokeWidth={strokeWidth * 0.7} strokeLinecap="round" />
                    <path d={paths.right} fill={paths.fillRight} stroke={expression === "dead" ? strokeColor : "none"} strokeWidth={strokeWidth * 0.7} strokeLinecap="round" />

                    {/* Pupils (for scared/screaming) */}
                    {paths.pupilLeft && <path d={paths.pupilLeft} fill="#000000" stroke="none" />}
                    {paths.pupilRight && <path d={paths.pupilRight} fill="#000000" stroke="none" />}

                    {/* Mouth */}
                    <path
                        d={paths.mouth}
                        style={
                            expression === "screaming" || expression === "scared"
                                ? { ...stroke, fill: "#330000", strokeWidth: strokeWidth * 0.6 }
                                : expression === "dead"
                                    ? { ...stroke, strokeWidth: strokeWidth * 0.5, strokeDasharray: "3 2" }
                                    : { ...stroke, strokeWidth: strokeWidth * 0.7 }
                        }
                    />

                    {/* Eyebrows for expressiveness */}
                    {expression === "scared" && (
                        <>
                            <path d={wobbleLinePath(-12, HEAD_CY - 12, -4, HEAD_CY - 15, noiseSeed + 950, totalWobble * 0.4)} style={{ ...stroke, strokeWidth: strokeWidth * 0.6 }} />
                            <path d={wobbleLinePath(4, HEAD_CY - 15, 12, HEAD_CY - 12, noiseSeed + 960, totalWobble * 0.4)} style={{ ...stroke, strokeWidth: strokeWidth * 0.6 }} />
                        </>
                    )}
                    {expression === "screaming" && (
                        <>
                            <path d={wobbleLinePath(-13, HEAD_CY - 14, -3, HEAD_CY - 18, noiseSeed + 950, totalWobble * 0.5)} style={{ ...stroke, strokeWidth: strokeWidth * 0.7 }} />
                            <path d={wobbleLinePath(3, HEAD_CY - 18, 13, HEAD_CY - 14, noiseSeed + 960, totalWobble * 0.5)} style={{ ...stroke, strokeWidth: strokeWidth * 0.7 }} />
                        </>
                    )}
                    {expression === "smug" && (
                        <>
                            <path d={wobbleLinePath(-11, HEAD_CY - 10, -5, HEAD_CY - 11, noiseSeed + 950, totalWobble * 0.3)} style={{ ...stroke, strokeWidth: strokeWidth * 0.5 }} />
                            <path d={wobbleLinePath(5, HEAD_CY - 11, 11, HEAD_CY - 10, noiseSeed + 960, totalWobble * 0.3)} style={{ ...stroke, strokeWidth: strokeWidth * 0.5 }} />
                        </>
                    )}
                </g>

                {/* Left Arm */}
                <g transform={`rotate(${leftArmAngle}, 0, ${SHOULDER_Y})`}>
                    <path d={paths.leftArm} style={stroke} />
                </g>

                {/* Right Arm */}
                <g transform={`rotate(${rightArmAngle}, 0, ${SHOULDER_Y})`}>
                    <path d={paths.rightArm} style={stroke} />
                </g>

                {/* Left Leg */}
                <g transform={`rotate(${leftLegAngle}, 0, ${HIP_Y})`}>
                    <path d={paths.leftLeg} style={stroke} />
                </g>

                {/* Right Leg */}
                <g transform={`rotate(${rightLegAngle}, 0, ${HIP_Y})`}>
                    <path d={paths.rightLeg} style={stroke} />
                </g>
            </g>
        </g>
    );
};

export default Stickman;
