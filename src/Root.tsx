import React from "react";
import { Composition } from "remotion";
import "./style.css";
import { StickmanDemo } from "./scenes/StickmanDemo";
import { FallingFrom30K } from "./scenes/Composition";
import { VIDEO_FPS, VIDEO_WIDTH, VIDEO_HEIGHT, DURATION_IN_SECONDS } from "./data/constants";

export const RemotionRoot: React.FC = () => {
    return (
        <>
            {/* ── Main Video ───────────────────────────────────────────── */}
            <Composition
                id="FallingFrom30K"
                component={FallingFrom30K}
                durationInFrames={DURATION_IN_SECONDS * VIDEO_FPS}
                fps={VIDEO_FPS}
                width={VIDEO_WIDTH}
                height={VIDEO_HEIGHT}
            />

            {/* ── Debug / Test ─────────────────────────────────────────── */}
            <Composition
                id="StickmanDemo"
                component={StickmanDemo}
                durationInFrames={VIDEO_FPS * 5}
                fps={VIDEO_FPS}
                width={VIDEO_WIDTH}
                height={VIDEO_HEIGHT}
            />
        </>
    );
};
