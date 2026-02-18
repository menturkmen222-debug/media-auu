/**
 * render-config.mjs
 *
 * Programmatic Remotion render optimized for GitHub Codespaces.
 *
 * Usage:
 *   node render-config.mjs
 *
 * Or use the CLI one-liner (see bottom of file).
 */

import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { enableTailwind } from "@remotion/tailwind";
import path from "path";
import os from "os";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Config ─────────────────────────────────────────────────────────────────
const COMPOSITION_ID = "FallingFrom30K";
const ENTRY_POINT = path.join(__dirname, "src", "index.ts");
const OUTPUT_PATH = path.join(__dirname, "out", "falling-from-30k.mp4");

// Auto-detect CPU cores. Codespaces typically has 2-4 cores.
// Use N-1 cores to leave headroom for the OS.
const CPU_CORES = os.cpus().length;
const CONCURRENCY = Math.max(1, CPU_CORES - 1);

console.log(`\n🎬 Remotion Render — GitHub Codespaces Config`);
console.log(`   CPU Cores detected: ${CPU_CORES}`);
console.log(`   Render concurrency: ${CONCURRENCY}`);
console.log(`   Composition: ${COMPOSITION_ID}`);
console.log(`   Output: ${OUTPUT_PATH}\n`);

async function main() {
    const startTime = Date.now();

    // Step 1: Bundle the project
    console.log("📦 Bundling project...");
    const bundleLocation = await bundle({
        entryPoint: ENTRY_POINT,
        webpackOverride: (config) => enableTailwind(config),
    });
    console.log(`   Bundle complete: ${bundleLocation}`);

    // Step 2: Select the composition
    console.log("🎯 Selecting composition...");
    const composition = await selectComposition({
        serveUrl: bundleLocation,
        id: COMPOSITION_ID,
    });
    console.log(`   Duration: ${composition.durationInFrames} frames (${composition.durationInFrames / composition.fps}s)`);
    console.log(`   Resolution: ${composition.width}x${composition.height} @ ${composition.fps}fps`);

    // Step 3: Render
    console.log(`\n🚀 Rendering with concurrency=${CONCURRENCY}...`);
    await renderMedia({
        composition,
        serveUrl: bundleLocation,
        codec: "h264",
        outputLocation: OUTPUT_PATH,
        concurrency: CONCURRENCY,

        // Quality settings
        crf: 18,                    // High quality (lower = better, 18 is "visually lossless")
        imageFormat: "jpeg",        // JPEG is ~2x faster than PNG for 21K frames
        jpegQuality: 90,

        // Progress callback
        onProgress: ({ progress }) => {
            const pct = (progress * 100).toFixed(1);
            const elapsed = ((Date.now() - startTime) / 1000).toFixed(0);
            process.stdout.write(`\r   Progress: ${pct}% | Elapsed: ${elapsed}s`);
        },
    });

    const totalTime = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n\n✅ Render complete!`);
    console.log(`   Output: ${OUTPUT_PATH}`);
    console.log(`   Total time: ${totalTime}s`);
}

main().catch((err) => {
    console.error("\n❌ Render failed:", err);
    process.exit(1);
});

/*
 * ─── CLI ONE-LINER (alternative to this script) ────────────────────────────
 *
 * For GitHub Codespaces, paste this into your terminal:
 *
 *   npx remotion render src/index.ts FallingFrom30K out/falling-from-30k.mp4 \
 *     --concurrency=2 \
 *     --codec=h264 \
 *     --crf=18 \
 *     --image-format=jpeg \
 *     --jpeg-quality=90 \
 *     --log=verbose
 *
 * For higher-end machines (8+ cores):
 *
 *   npx remotion render src/index.ts FallingFrom30K out/falling-from-30k.mp4 \
 *     --concurrency=6 \
 *     --codec=h264 \
 *     --crf=18 \
 *     --image-format=jpeg \
 *     --jpeg-quality=90
 *
 * For a quick 5-second test render (frames 0-150):
 *
 *   npx remotion render src/index.ts FallingFrom30K out/test.mp4 \
 *     --frames=0-150 \
 *     --concurrency=2 \
 *     --codec=h264
 *
 * ────────────────────────────────────────────────────────────────────────────
 */
