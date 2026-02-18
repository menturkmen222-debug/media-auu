import React from "react";
import { useCurrentFrame, interpolate, Img } from "remotion";

export interface RealImageProps {
    src: string;
    /** Ken Burns direction: 'in' = slow zoom in, 'out' = slow zoom out */
    kenBurns?: "in" | "out" | "pan-left" | "pan-right";
    /** Duration of this scene in frames (for animation timing) */
    durationInFrames?: number;
}

export const RealImage: React.FC<RealImageProps> = ({
    src,
    kenBurns = "in",
    durationInFrames = 300,
}) => {
    const frame = useCurrentFrame();
    const progress = Math.min(frame / Math.max(durationInFrames, 1), 1);

    // Ken Burns transforms
    let transform = "";
    switch (kenBurns) {
        case "in":
            transform = `scale(${interpolate(progress, [0, 1], [1, 1.12])})`;
            break;
        case "out":
            transform = `scale(${interpolate(progress, [0, 1], [1.12, 1])})`;
            break;
        case "pan-left":
            transform = `scale(1.1) translateX(${interpolate(progress, [0, 1], [3, -3])}%)`;
            break;
        case "pan-right":
            transform = `scale(1.1) translateX(${interpolate(progress, [0, 1], [-3, 3])}%)`;
            break;
    }

    return (
        <div
            style={{
                width: "100%",
                height: "100%",
                overflow: "hidden",
                position: "relative",
                backgroundColor: "#111111",
            }}
        >
            <Img
                src={src}
                style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    transform,
                    transformOrigin: "center center",
                }}
            />

            {/* MS Paint border overlay — rough inner frame */}
            <svg
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    pointerEvents: "none",
                }}
                viewBox="0 0 1920 1080"
                preserveAspectRatio="none"
            >
                <rect
                    x="8"
                    y="8"
                    width="1904"
                    height="1064"
                    fill="none"
                    stroke="#000000"
                    strokeWidth="3"
                    strokeDasharray="12 6"
                    opacity="0.3"
                />
            </svg>
        </div>
    );
};

export default RealImage;
