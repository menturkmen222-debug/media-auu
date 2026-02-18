/**
 * useAudioTimeline — Audio-driven video length
 *
 * Usage:
 *   1. Place your voiceover at `public/audio/voiceover.mp3`
 *   2. In your Composition, set `durationInFrames` to the audio length
 *   3. Use <Audio src={staticFile("audio/voiceover.mp3")} /> in your component
 *
 * This hook provides the audio metadata and sync helpers.
 * Since Remotion requires knowing duration at registration time,
 * we use `getAudioDurationInSeconds` in the Root/config.
 */

import { staticFile } from "remotion";

// ─── Config ─────────────────────────────────────────────────────────────────
export const VOICEOVER_PATH = "audio/voiceover.mp3";

/**
 * Get the static file path for the voiceover.
 * Use this with `<Audio src={getVoiceoverSrc()} />`.
 */
export function getVoiceoverSrc(): string {
    return staticFile(VOICEOVER_PATH);
}

/**
 * Calculate total frames from audio duration.
 * Use this when registering your composition:
 *
 * ```ts
 * import { getAudioDurationInSeconds } from "@remotion/media-utils";
 * const duration = await getAudioDurationInSeconds(staticFile("audio/voiceover.mp3"));
 * const totalFrames = audioSecondsToFrames(duration, 30);
 * ```
 */
export function audioSecondsToFrames(seconds: number, fps: number): number {
    return Math.ceil(seconds * fps);
}

/**
 * When an audio file is available, use `calculateProps` in your composition
 * to dynamically set the duration:
 *
 * ```tsx
 * <Composition
 *   id="FallingFrom30K"
 *   component={FallingFrom30K}
 *   fps={30}
 *   width={1920}
 *   height={1080}
 *   calculateMetadata={async () => {
 *     const duration = await getAudioDuration("audio/voiceover.mp3");
 *     return {
 *       durationInFrames: audioSecondsToFrames(duration, 30),
 *     };
 *   }}
 * />
 * ```
 */

/**
 * Default fallback duration when no audio file is present (12 minutes).
 * This is used in the static composition registration.
 */
export const FALLBACK_DURATION_FRAMES = 21600; // 12 min at 30fps

/**
 * Frame → timestamp string for debug display
 */
export function frameToTimestamp(frame: number, fps: number): string {
    const totalSeconds = Math.floor(frame / fps);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
