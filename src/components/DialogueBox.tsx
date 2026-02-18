import React, { useMemo } from "react";
import { useCurrentFrame, interpolate } from "remotion";
import { wobbleLinePath } from "../hooks/useWobble";

export interface DialogueBoxProps {
    text: string;
    wobbleSeed?: number;
    durationInFrames?: number;
    charsPerFrame?: number;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
    text,
    wobbleSeed = 0,
    durationInFrames = 300,
    charsPerFrame = 1.2,
}) => {
    const frame = useCurrentFrame();

    // Typewriter reveal
    const visibleChars = Math.min(Math.floor(frame * charsPerFrame), text.length);
    const displayText = text.slice(0, visibleChars);
    const isTyping = visibleChars < text.length;

    // Wobbly top borders
    const topLine = useMemo(
        () => wobbleLinePath(10, 2, 790, 2, wobbleSeed + 8000, 1.5),
        [wobbleSeed]
    );
    const botLine = useMemo(
        () => wobbleLinePath(10, 2, 790, 2, wobbleSeed + 8001, 1.5),
        [wobbleSeed]
    );

    // Entrance
    const slideUp = interpolate(frame, [0, 10], [30, 0], { extrapolateRight: "clamp" });
    const fadeIn = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });

    if (!text || text === "...") return null;

    return (
        <div
            style={{
                position: "absolute",
                bottom: 30,
                left: "50%",
                transform: `translateX(-50%) translateY(${slideUp}px)`,
                opacity: fadeIn,
                width: "82%",
                maxWidth: "1500px",
                zIndex: 50,
            }}
        >
            {/* Top wobbly accent line */}
            <svg
                width="100%"
                height="5"
                viewBox="0 0 800 5"
                preserveAspectRatio="none"
                style={{ display: "block" }}
            >
                <path d={topLine} fill="none" stroke="#00FF41" strokeWidth="1.5" opacity="0.5" />
            </svg>

            {/* Text container */}
            <div
                style={{
                    background: "rgba(5, 5, 15, 0.88)",
                    backdropFilter: "blur(4px)",
                    padding: "18px 32px",
                    borderLeft: "3px solid rgba(0,255,65,0.3)",
                    borderRight: "3px solid rgba(0,255,65,0.3)",
                }}
            >
                <p
                    style={{
                        fontFamily: '"Courier New", "Consolas", monospace',
                        fontSize: "28px",
                        lineHeight: 1.5,
                        color: "#E8E8E8",
                        margin: 0,
                        textShadow: "0 1px 4px rgba(0,0,0,0.7)",
                        letterSpacing: "0.3px",
                        wordSpacing: "2px",
                    }}
                >
                    {displayText}
                    {isTyping && (
                        <span
                            style={{
                                display: "inline-block",
                                width: "2px",
                                height: "24px",
                                background: "#00FF41",
                                marginLeft: "2px",
                                verticalAlign: "text-bottom",
                                opacity: Math.sin(frame * 0.3) > 0 ? 1 : 0.2,
                                boxShadow: "0 0 6px #00FF41",
                            }}
                        />
                    )}
                </p>
            </div>

            {/* Bottom wobbly accent line */}
            <svg
                width="100%"
                height="5"
                viewBox="0 0 800 5"
                preserveAspectRatio="none"
                style={{ display: "block" }}
            >
                <path d={botLine} fill="none" stroke="#00FF41" strokeWidth="1" opacity="0.3" />
            </svg>
        </div>
    );
};

export default DialogueBox;
