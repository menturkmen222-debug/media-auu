// ─── Master Script Types ────────────────────────────────────────────────────

export interface HudStats {
    hp: number;
    speed_mph: number;
    altitude_ft: number;
}

/** Stickman action state for the scene */
export type SceneAction =
    | "IDLE"
    | "KICKED"
    | "PANIC"
    | "PHYSICS_PRO"
    | "SPLAT"
    | "FALLING";

/** Camera angle for psychological pacing */
export type CameraAngle =
    | "WIDE"        // Full scene view
    | "CLOSEUP"     // Stickman face
    | "POV_DOWN"    // Looking at the ground (falling perspective)
    | "POV_UP"      // Looking up at the sky/plane
    | "SIDE";       // Side profile

export interface ImpactKeyword {
    /** The keyword to show (e.g. "30,000 FT") */
    text: string;
    /** Frame offset within this scene when it appears */
    atFrame: number;
    /** Color: "red" | "yellow" | "white" */
    color?: "red" | "yellow" | "white";
}

export interface ScriptScene {
    id: string;
    timestamp: string;
    startFrame: number;
    endFrame: number;
    dialogue_en: string;
    dialogue_uz: string;
    visual_instruction: string;
    image_type: "SVG" | "REAL";
    real_image_url?: string;
    hud_stats: HudStats;
    /** Stickman action override (auto-inferred if not set) */
    action?: SceneAction;
    /** Camera angle (auto-cycled if not set) */
    camera?: CameraAngle;
    /** Impact keywords to flash during this scene */
    keywords?: ImpactKeyword[];
    /** SFX marker (for TTS sync / sound design reference) */
    sfx?: string;
}

export type MasterScript = ScriptScene[];
