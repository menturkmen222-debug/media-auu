import { useMemo } from "react";

// ─── Seeded PRNG (Mulberry32) ───────────────────────────────────────────────
// Deterministic randomness so Remotion re-renders don't flicker.
function mulberry32(seed: number): () => number {
    return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// ─── Hash a string into a numeric seed ──────────────────────────────────────
function hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash |= 0;
    }
    return hash;
}

// ─── Parse an SVG path into tokens ──────────────────────────────────────────
interface PathToken {
    command: string;
    values: number[];
}

function parsePath(d: string): PathToken[] {
    const tokens: PathToken[] = [];
    // Match command letter followed by its numeric arguments
    const regex = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(d)) !== null) {
        const command = match[1];
        const rawValues = match[2].trim();
        const values =
            rawValues.length > 0
                ? rawValues
                    .replace(/,/g, " ")
                    .split(/\s+/)
                    .map(Number)
                    .filter((n) => !isNaN(n))
                : [];
        tokens.push({ command, values });
    }

    return tokens;
}

// ─── Rebuild path string from tokens ────────────────────────────────────────
function buildPath(tokens: PathToken[]): string {
    return tokens
        .map((t) => {
            if (t.values.length === 0) return t.command;
            return `${t.command} ${t.values.map((v) => Math.round(v * 100) / 100).join(" ")}`;
        })
        .join(" ");
}

// ─── Convert L (line-to) into C (cubic bezier) for wavy lines ───────────────
// This is the secret sauce — straight lines become wobbly curves.
function lineToWavyCurve(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    rng: () => number,
    amplitude: number
): PathToken {
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;

    // Perpendicular offset direction
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / len; // normal x
    const ny = dx / len;  // normal y

    // Two control points with random perpendicular offset
    const offset1 = (rng() - 0.5) * amplitude * 2;
    const offset2 = (rng() - 0.5) * amplitude * 2;

    const cp1x = x1 + dx * 0.33 + nx * offset1;
    const cp1y = y1 + dy * 0.33 + ny * offset1;
    const cp2x = x1 + dx * 0.66 + nx * offset2;
    const cp2y = y1 + dy * 0.66 + ny * offset2;

    // Jitter the endpoint slightly too
    const endJitterX = (rng() - 0.5) * amplitude * 0.5;
    const endJitterY = (rng() - 0.5) * amplitude * 0.5;

    return {
        command: "C",
        values: [
            cp1x, cp1y,
            cp2x, cp2y,
            x2 + endJitterX, y2 + endJitterY,
        ],
    };
}

// ─── Jitter all coordinate values in a token ────────────────────────────────
function jitterValues(
    values: number[],
    rng: () => number,
    amplitude: number
): number[] {
    return values.map((v) => v + (rng() - 0.5) * amplitude);
}

// ─── The Hook ───────────────────────────────────────────────────────────────
export interface UseWobbleOptions {
    /** How far coordinates can jitter in pixels. Default: 3 */
    amplitude?: number;
    /** Convert straight L commands into wavy C curves. Default: true */
    wavyLines?: boolean;
    /** Extra seed to vary the wobble across instances. Default: 0 */
    noiseSeed?: number;
}

/**
 * useWobble — Takes a clean SVG path and returns a hand-drawn wobbly version.
 *
 * CRITICAL: Uses seeded PRNG so the wobble is deterministic per render.
 * Same input + same seed = same output. No flickering in Remotion.
 *
 * @param path  - SVG path `d` attribute string (e.g. "M 0 0 L 100 50")
 * @param options - Wobble configuration
 * @returns Wobbled SVG path string
 */
export function useWobble(
    path: string,
    options: UseWobbleOptions = {}
): string {
    const { amplitude = 3, wavyLines = true, noiseSeed = 0 } = options;

    return useMemo(() => {
        if (!path || path.trim().length === 0) return path;

        const seed = hashString(path) + noiseSeed;
        const rng = mulberry32(seed);

        const tokens = parsePath(path);
        const result: PathToken[] = [];

        // Track cursor position for L → C conversion
        let cursorX = 0;
        let cursorY = 0;

        for (const token of tokens) {
            const { command, values } = token;

            switch (command) {
                case "M": {
                    // Move-to: jitter slightly but keep it recognizable
                    const jittered = jitterValues(values, rng, amplitude * 0.3);
                    cursorX = values[0];
                    cursorY = values[1];
                    result.push({ command: "M", values: jittered });
                    break;
                }

                case "L": {
                    if (wavyLines && values.length >= 2) {
                        // Convert straight line to wavy cubic bezier
                        const wavy = lineToWavyCurve(
                            cursorX,
                            cursorY,
                            values[0],
                            values[1],
                            rng,
                            amplitude
                        );
                        cursorX = values[0];
                        cursorY = values[1];
                        result.push(wavy);
                    } else {
                        const jittered = jitterValues(values, rng, amplitude);
                        cursorX = values[0];
                        cursorY = values[1];
                        result.push({ command: "L", values: jittered });
                    }
                    break;
                }

                case "C": {
                    // Cubic bezier: jitter all control points
                    const jittered = jitterValues(values, rng, amplitude);
                    if (values.length >= 6) {
                        cursorX = values[4];
                        cursorY = values[5];
                    }
                    result.push({ command: "C", values: jittered });
                    break;
                }

                case "Q": {
                    // Quadratic bezier: jitter control points
                    const jittered = jitterValues(values, rng, amplitude);
                    if (values.length >= 4) {
                        cursorX = values[2];
                        cursorY = values[3];
                    }
                    result.push({ command: "Q", values: jittered });
                    break;
                }

                case "Z":
                case "z": {
                    result.push({ command, values: [] });
                    break;
                }

                default: {
                    // For any other command (A, S, T, H, V, etc.), jitter values
                    const jittered = jitterValues(values, rng, amplitude);
                    result.push({ command, values: jittered });
                    break;
                }
            }
        }

        return buildPath(result);
    }, [path, amplitude, wavyLines, noiseSeed]);
}

// ─── Utility: Generate a wobbly circle/ellipse path ────────────────────────
// Draws an approximate circle using 4 cubic bezier segments with jitter.
export function wobbleEllipsePath(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    seed: number = 0,
    amplitude: number = 2
): string {
    const rng = mulberry32(seed);
    const jit = () => (rng() - 0.5) * amplitude;

    // Magic number for cubic bezier circle approximation
    const k = 0.5522847498;
    const kx = rx * k;
    const ky = ry * k;

    return [
        `M ${cx + jit()} ${cy - ry + jit()}`,
        `C ${cx + kx + jit()} ${cy - ry + jit()}, ${cx + rx + jit()} ${cy - ky + jit()}, ${cx + rx + jit()} ${cy + jit()}`,
        `C ${cx + rx + jit()} ${cy + ky + jit()}, ${cx + kx + jit()} ${cy + ry + jit()}, ${cx + jit()} ${cy + ry + jit()}`,
        `C ${cx - kx + jit()} ${cy + ry + jit()}, ${cx - rx + jit()} ${cy + ky + jit()}, ${cx - rx + jit()} ${cy + jit()}`,
        `C ${cx - rx + jit()} ${cy - ky + jit()}, ${cx - kx + jit()} ${cy - ry + jit()}, ${cx + jit()} ${cy - ry + jit()}`,
        "Z",
    ].join(" ");
}

// ─── Utility: Generate a wobbly line path ──────────────────────────────────
export function wobbleLinePath(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    seed: number = 0,
    amplitude: number = 3
): string {
    const rng = mulberry32(seed);
    const startJit = () => (rng() - 0.5) * amplitude * 0.3;

    // perpendicular normal
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    const offset1 = (rng() - 0.5) * amplitude * 2;
    const offset2 = (rng() - 0.5) * amplitude * 2;

    return [
        `M ${x1 + startJit()} ${y1 + startJit()}`,
        `C ${x1 + dx * 0.33 + nx * offset1} ${y1 + dy * 0.33 + ny * offset1},`,
        `${x1 + dx * 0.66 + nx * offset2} ${y1 + dy * 0.66 + ny * offset2},`,
        `${x2 + startJit()} ${y2 + startJit()}`,
    ].join(" ");
}
