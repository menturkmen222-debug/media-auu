import React, { useMemo } from "react";
import {
    useCurrentFrame,
    useVideoConfig,
    AbsoluteFill,
    interpolate,
    Img,
} from "remotion";
import { Stickman } from "./Stickman";
import type { StickmanAction } from "./Stickman";
import { GamerHUD } from "./GamerHUD";
import { DialogueBox } from "./DialogueBox";
import { SkyBackground } from "./SkyBackground";
import { ImpactKeywordLayer } from "./ImpactKeyword";
import type { ImpactKeywordData } from "./ImpactKeyword";
import scriptData from "../data/master_script.json";
import type { ScriptScene, CameraAngle } from "../data/types";

const scenes = scriptData as ScriptScene[];

// ─── Seeded PRNG ────────────────────────────────────────────────────────────
function sRand(seed: number): number {
    let s = (seed | 0) + 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function sRandBi(seed: number): number { return sRand(seed) * 2 - 1; }

// ─── WPM-based frame calculation ────────────────────────────────────────────
function calcMinFrames(text: string): number {
    const words = text.trim().split(/\s+/).length;
    return Math.max(Math.ceil((words / 130) * 60 * 30), 90);
}

// ─── Binary search for active scene ─────────────────────────────────────────
function getActiveScene(frame: number): { scene: ScriptScene; index: number } {
    let lo = 0, hi = scenes.length - 1;
    while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (scenes[mid].startFrame <= frame) lo = mid; else hi = mid - 1;
    }
    return { scene: scenes[lo], index: lo };
}

// ─── Camera angles ──────────────────────────────────────────────────────────
const CAMERA_CYCLE: CameraAngle[] = ["CLOSEUP", "WIDE", "POV_DOWN", "SIDE", "POV_UP"];

function getCameraAngle(scene: ScriptScene, idx: number): CameraAngle {
    return scene.camera || CAMERA_CYCLE[idx % CAMERA_CYCLE.length];
}

function getCameraTransform(angle: CameraAngle, lf: number): React.CSSProperties {
    switch (angle) {
        case "CLOSEUP": return { transform: `scale(1.8) translateY(${-15 + Math.sin(lf * 0.03) * 3}%)`, transformOrigin: "50% 30%" };
        case "POV_DOWN": return { transform: `scale(1.3) translateY(${10 + Math.sin(lf * 0.05) * 2}%)`, transformOrigin: "50% 70%" };
        case "POV_UP": return { transform: "scale(1.2) translateY(-8%)", transformOrigin: "50% 20%" };
        case "SIDE": return { transform: `scale(1.15) translateX(${-8 + Math.sin(lf * 0.04) * 3}%)`, transformOrigin: "30% 50%" };
        default: return { transform: "scale(1)", transformOrigin: "50% 50%" };
    }
}

// ─── Infer stickman action ──────────────────────────────────────────────────
function inferAction(scene: ScriptScene): StickmanAction {
    if (scene.action) return scene.action;
    const { hp, speed_mph: spd, altitude_ft: alt } = scene.hud_stats;
    if (hp <= 3 && alt <= 0) return "SPLAT";
    if (scene.id.includes("betrayal") || scene.id.includes("kicked")) return "KICKED";
    if (scene.id.includes("terminal") || scene.id.includes("physics")) return "PHYSICS_PRO";
    if (hp <= 15 && spd > 0) return "PANIC";
    if (spd > 40 && alt > 0) return "FALLING";
    if (spd > 0) return "FALLING";
    return "IDLE";
}

// ─── Impact keywords from scene data ────────────────────────────────────────
function getSceneKeywords(scene: ScriptScene): ImpactKeywordData[] {
    if (!scene.keywords?.length) return [];
    return scene.keywords.map(kw => ({
        text: kw.text, atFrame: kw.atFrame, duration: 35, color: kw.color || "red",
    }));
}

// ═══════════════════════════════════════════════════════════════════════════
// CINEMATIC IMAGE — Ken Burns + shake + glitch transition overlay
// ═══════════════════════════════════════════════════════════════════════════
const KB_CYCLE: Array<"in" | "out" | "pan-left" | "pan-right"> = ["in", "out", "pan-left", "pan-right"];

const CinematicImage: React.FC<{
    src: string;
    kenBurns: "in" | "out" | "pan-left" | "pan-right";
    durationInFrames: number;
    localFrame: number;
}> = ({ src, kenBurns, durationInFrames, localFrame }) => {
    const progress = Math.min(localFrame / Math.max(durationInFrames, 1), 1);

    // Ken Burns base
    let baseTransform = "";
    switch (kenBurns) {
        case "in": baseTransform = `scale(${interpolate(progress, [0, 1], [1, 1.18])})`; break;
        case "out": baseTransform = `scale(${interpolate(progress, [0, 1], [1.18, 1])})`; break;
        case "pan-left": baseTransform = `scale(1.12) translateX(${interpolate(progress, [0, 1], [3, -3])}%)`; break;
        case "pan-right": baseTransform = `scale(1.12) translateX(${interpolate(progress, [0, 1], [-3, 3])}%)`; break;
    }

    // Subtle photo shake (feels alive)
    const shakeX = sRandBi(localFrame * 7) * 1.5;
    const shakeY = sRandBi(localFrame * 11) * 1;
    const transform = `${baseTransform} translate(${shakeX}px, ${shakeY}px)`;

    // Glitch transition: first 12 frames have scanlines + RGB split
    const isTransitioning = localFrame < 12;
    const transProgress = isTransitioning ? localFrame / 12 : 1;

    return (
        <div style={{ width: "100%", height: "100%", overflow: "hidden", position: "relative", background: "#0a0a0a" }}>
            {/* Image */}
            <Img
                src={src}
                style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    transform,
                    transformOrigin: "center center",
                    filter: isTransitioning
                        ? `saturate(${interpolate(transProgress, [0, 1], [0, 1])}) brightness(${interpolate(transProgress, [0, 1], [0.3, 1])})`
                        : "none",
                }}
            />

            {/* Glitch transition overlay — scanlines + color flash */}
            {isTransitioning && (
                <>
                    <div style={{
                        position: "absolute", inset: 0,
                        background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)",
                        opacity: interpolate(transProgress, [0, 0.5, 1], [0.8, 0.4, 0]),
                        pointerEvents: "none",
                    }} />
                    {/* RGB split flash */}
                    <div style={{
                        position: "absolute", inset: 0,
                        mixBlendMode: "screen",
                        background: `linear-gradient(90deg, rgba(255,0,0,${0.15 * (1 - transProgress)}) 0%, transparent 33%, rgba(0,255,0,${0.1 * (1 - transProgress)}) 66%, rgba(0,0,255,${0.15 * (1 - transProgress)}) 100%)`,
                        pointerEvents: "none",
                    }} />
                    {/* Horizontal glitch bars */}
                    {[0.2, 0.5, 0.8].map((t, i) => (
                        <div key={i} style={{
                            position: "absolute", left: 0, width: "100%",
                            height: `${3 + sRand(localFrame * (13 + i)) * 6}px`,
                            top: `${t * 100 + sRandBi(localFrame * (17 + i)) * 10}%`,
                            background: `rgba(255,255,255,${0.15 * (1 - transProgress)})`,
                            pointerEvents: "none",
                        }} />
                    ))}
                </>
            )}

            {/* Cinematic vignette */}
            <div style={{
                position: "absolute", inset: 0,
                background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.65) 100%)",
                pointerEvents: "none",
            }} />

            {/* Film grain */}
            <div style={{
                position: "absolute", inset: 0, opacity: 0.04, pointerEvents: "none",
                background: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
            }} />
        </div>
    );
};

// ═══════════════════════════════════════════════════════════════════════════
// MAIN SCENE RENDERER
// ═══════════════════════════════════════════════════════════════════════════
export const SceneRenderer: React.FC = () => {
    const frame = useCurrentFrame();

    const { scene, index: sceneIndex } = useMemo(() => getActiveScene(frame), [frame]);
    const localFrame = frame - scene.startFrame;
    const sceneDuration = scene.endFrame - scene.startFrame;

    const minFramesNeeded = calcMinFrames(scene.dialogue_en);
    const effectiveDuration = Math.max(sceneDuration, minFramesNeeded);
    const charsPerFrame = Math.max(0.8, scene.dialogue_en.length / (effectiveDuration * 0.7));

    const fadeIn = interpolate(localFrame, [0, 10], [0, 1], { extrapolateRight: "clamp" });
    const fadeOut = interpolate(localFrame, [sceneDuration - 8, sceneDuration], [1, 0], {
        extrapolateLeft: "clamp", extrapolateRight: "clamp",
    });

    const action = inferAction(scene);
    const cameraAngle = getCameraAngle(scene, sceneIndex);
    const cameraTransform = getCameraTransform(cameraAngle, localFrame);
    const keywords = useMemo(() => getSceneKeywords(scene), [scene]);

    // ── Motion blur at terminal velocity ──────────────────────────────────
    const speed = scene.hud_stats.speed_mph;
    const motionBlurAmount = speed >= 100 ? interpolate(speed, [100, 140], [0, 6], { extrapolateRight: "clamp" }) : 0;
    const motionBlurFilter = motionBlurAmount > 0
        ? `blur(${motionBlurAmount}px)`
        : "none";
    // Blur only the background, not the HUD/dialogue. We apply it to the sky layer.

    return (
        <AbsoluteFill style={{ background: "#0a0a0f" }}>
            <div style={{ position: "absolute", inset: 0, opacity: Math.min(fadeIn, fadeOut), overflow: "hidden" }}>
                {scene.image_type === "REAL" && scene.real_image_url ? (
                    <CinematicImage
                        src={scene.real_image_url}
                        kenBurns={KB_CYCLE[sceneIndex % KB_CYCLE.length]}
                        durationInFrames={sceneDuration}
                        localFrame={localFrame}
                    />
                ) : (
                    <AbsoluteFill style={{ ...cameraTransform }}>
                        {/* Sky with motion blur */}
                        <div style={{ position: "absolute", inset: 0, filter: motionBlurFilter }}>
                            <SkyBackground
                                altitude={scene.hud_stats.altitude_ft}
                                speed={speed}
                                frame={frame}
                            />
                        </div>

                        {/* Stickman (NOT blurred — stays sharp) */}
                        <svg
                            width="1920" height="1080" viewBox="0 0 1920 1080"
                            style={{ position: "absolute", top: 0, left: 0 }}
                        >
                            <Stickman
                                x={960 + Math.sin(localFrame * 0.05) * (speed / 120) * 40}
                                y={scene.hud_stats.altitude_ft > 1000 ? 380
                                    : scene.hud_stats.altitude_ft > 0 ? interpolate(scene.hud_stats.altitude_ft, [0, 1000], [650, 380])
                                        : 700}
                                scale={2.8}
                                action={action}
                                localFrame={localFrame}
                                wobbleAmplitude={2.5 + (speed / 120) * 2.5}
                                noiseSeed={frame}
                                strokeWidth={3.5}
                                strokeColor="#000000"
                            />
                        </svg>

                        {/* Terminal velocity radial motion lines overlay */}
                        {speed >= 110 && (
                            <div style={{
                                position: "absolute", inset: 0, pointerEvents: "none",
                                background: `radial-gradient(ellipse at 50% 35%, transparent 30%, rgba(255,255,255,${interpolate(speed, [110, 140], [0, 0.06], { extrapolateRight: "clamp" })}) 100%)`,
                            }} />
                        )}
                    </AbsoluteFill>
                )}
            </div>

            {/* Impact Keywords */}
            <ImpactKeywordLayer keywords={keywords} />

            {/* HUD — always on top, never blurred */}
            <GamerHUD
                hp={scene.hud_stats.hp}
                speed={speed}
                altitude={scene.hud_stats.altitude_ft}
                wobbleSeed={Math.floor(frame / 3)}
            />

            {/* Dialogue */}
            {scene.dialogue_en && scene.dialogue_en !== "..." && scene.dialogue_en !== "IMPACT." && (
                <DialogueBox
                    text={scene.dialogue_en}
                    wobbleSeed={sceneIndex}
                    durationInFrames={effectiveDuration}
                    charsPerFrame={charsPerFrame}
                />
            )}

            {/* Debug */}
            <div style={{
                position: "absolute", top: 8, right: 8, fontFamily: "monospace",
                fontSize: "10px", color: "rgba(255,255,255,0.15)", zIndex: 300,
            }}>
                {scene.id} | {action} | cam:{cameraAngle} | spd:{Math.round(speed)} | blur:{motionBlurAmount.toFixed(1)}
            </div>
        </AbsoluteFill>
    );
};

export default SceneRenderer;
