import React from "react";
import {
    AbsoluteFill,
    useCurrentFrame,
    useVideoConfig,
    interpolate,
    spring,
} from "remotion";
import { Stickman } from "../components/Stickman";

/**
 * StickmanDemo — Test scene showing the Stickman with animated limbs.
 * This proves the wobble aesthetic and animation pipeline work.
 */
export const StickmanDemo: React.FC = () => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    // ── Arm wave animation ──────────────────────────────────────────────
    const armWave = interpolate(
        frame,
        [0, fps * 0.5, fps * 1, fps * 1.5, fps * 2],
        [20, -60, 20, -80, 20],
        { extrapolateRight: "clamp" }
    );

    // ── Leg walk cycle ──────────────────────────────────────────────────
    const legCycle = Math.sin(frame * 0.15) * 25;

    // ── Head tilting back and forth (scared) ─────────────────────────────
    const headTilt = Math.sin(frame * 0.1) * 12;

    // ── Body bend (wind resistance) ─────────────────────────────────────
    const bodyBend = interpolate(frame, [0, fps * 2.5], [0, 8], {
        extrapolateRight: "clamp",
    });

    // ── Expression changes over time ────────────────────────────────────
    const expression =
        frame < fps * 1
            ? "neutral"
            : frame < fps * 3
                ? "scared"
                : "screaming";

    // ── Entrance spring ─────────────────────────────────────────────────
    const entrance = spring({
        frame,
        fps,
        config: { damping: 12, stiffness: 80 },
    });

    return (
        <AbsoluteFill className="bg-white flex items-center justify-center">
            {/* MS Paint canvas border feel */}
            <div
                className="relative"
                style={{
                    width: 1920,
                    height: 1080,
                    background: "#FFFFFF",
                    border: "3px solid #808080",
                    boxShadow: "inset 1px 1px 0 #DFDFDF, inset -1px -1px 0 #808080",
                }}
            >
                <svg
                    width="1920"
                    height="1080"
                    viewBox="0 0 1920 1080"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    {/* Ground line — wobbly */}
                    <path
                        d="M 0 900 L 1920 900"
                        stroke="#808080"
                        strokeWidth="2"
                        strokeDasharray="8 4"
                        fill="none"
                        opacity={0.4}
                    />

                    {/* The Stickman */}
                    <Stickman
                        x={960}
                        y={interpolate(entrance, [0, 1], [-200, 680])}
                        scale={entrance * 2.5}
                        headTilt={headTilt}
                        leftArmAngle={armWave}
                        rightArmAngle={-armWave * 0.7}
                        leftLegAngle={legCycle}
                        rightLegAngle={-legCycle}
                        bodyBend={bodyBend}
                        wobbleAmplitude={3.5}
                        noiseSeed={frame}
                        strokeColor="#000000"
                        strokeWidth={3.5}
                        expression={expression as any}
                    />
                </svg>

                {/* MS Paint title bar feel */}
                <div
                    className="absolute top-2 left-2 font-comic text-xs"
                    style={{
                        color: "#808080",
                        fontFamily: '"Comic Sans MS", "Comic Neue", cursive',
                        letterSpacing: "0.5px",
                    }}
                >
                    untitled - Paint
                </div>
            </div>
        </AbsoluteFill>
    );
};
