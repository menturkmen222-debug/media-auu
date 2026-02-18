import React from "react";
import { AbsoluteFill, Sequence, Audio, staticFile } from "remotion";
import { SceneRenderer } from "../components/SceneRenderer";
import { PatternInterrupt } from "../components/PatternInterrupt";
import { PlaneScene } from "./PlaneScene";
import { RevengeEnding } from "./RevengeEnding";
import { VOICEOVER_PATH } from "../hooks/useAudioTimeline";
import { TOTAL_FRAMES } from "../data/constants";

/**
 * FallingFrom30K — Master composition.
 * 21,600 frames = 12 minutes at 30fps.
 *
 * ┌────────────────────────────────────────────────────────────┐
 * │  ACT 1: PLANE SCENE           [0 → 1350]      45 seconds  │
 * │  ├─ SITTING (0-240)                                         │
 * │  ├─ ARGUMENT (240-600)                                      │
 * │  ├─ THE KICK (600-810) ← SFX + white flash                 │
 * │  └─ FALLING START (810-1350) ← plane fades, sky appears     │
 * │                                                              │
 * │  ACT 2: MAIN NARRATIVE        [1350 → 20700]  ~10.8 min    │
 * │  ├─ SceneRenderer (45 scenes from master_script.json)       │
 * │  ├─ PatternInterrupt (screen shakes, popups, glitches)      │
 * │  ├─ GamerHUD (unreliable — glitches when HP < 25)           │
 * │  ├─ ImpactKeywords (power word flashes)                     │
 * │  ├─ Camera angles (CLOSEUP/WIDE/POV_DOWN/SIDE/POV_UP)      │
 * │  └─ Motion blur background at terminal velocity             │
 * │                                                              │
 * │  ACT 3: REVENGE ENDING        [20700 → 21600]  30 seconds  │
 * │  ├─ IMPACT (white flash + shake)                            │
 * │  ├─ SILENCE (snow, dead stickman)                           │
 * │  ├─ AWAKENING (HP ticks up, eye opens)                      │
 * │  └─ CLIFFHANGER (3.5× zoom, red eye glow, "TO BE CONT..")  │
 * │                                                              │
 * │  AUDIO: voiceover.mp3 synced to full duration               │
 * └────────────────────────────────────────────────────────────┘
 */

const PLANE_SCENE_FRAMES = 1350;        // 45 seconds
const REVENGE_ENDING_FRAMES = 900;      // 30 seconds
const MAIN_NARRATIVE_FRAMES = TOTAL_FRAMES - PLANE_SCENE_FRAMES - REVENGE_ENDING_FRAMES;

export const FallingFrom30K: React.FC = () => {
    return (
        <AbsoluteFill style={{ backgroundColor: "#000000" }}>
            {/* ═══ AUDIO TRACK ═══════════════════════════════════════════ */}
            {/* Uncomment when voiceover.mp3 is placed in public/audio/    */}
            {/* <Audio src={staticFile(VOICEOVER_PATH)} volume={1} />      */}

            {/* ═══ ACT 1: THE BETRAYAL (0 → 45s) ═══════════════════════ */}
            <Sequence
                from={0}
                durationInFrames={PLANE_SCENE_FRAMES}
                name="Act1-PlaneScene-Betrayal"
            >
                <PlaneScene />
            </Sequence>

            {/* ═══ ACT 2: THE FALL (45s → ~11:25) ══════════════════════ */}
            <Sequence
                from={PLANE_SCENE_FRAMES}
                durationInFrames={MAIN_NARRATIVE_FRAMES}
                name="Act2-MainNarrative-TheFall"
            >
                <PatternInterrupt>
                    <SceneRenderer />
                </PatternInterrupt>
            </Sequence>

            {/* ═══ ACT 3: REVENGE ENDING (last 30s) ════════════════════ */}
            <Sequence
                from={TOTAL_FRAMES - REVENGE_ENDING_FRAMES}
                durationInFrames={REVENGE_ENDING_FRAMES}
                name="Act3-RevengeEnding-Cliffhanger"
            >
                <RevengeEnding />
            </Sequence>
        </AbsoluteFill>
    );
};

export default FallingFrom30K;
