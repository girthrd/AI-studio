import React from "react";

type CameraMove =
  | "dolly-in"
  | "dolly-out"
  | "orbit"
  | "macro"
  | "tracking"
  | "pan-left"
  | "pan-right"
  | "static";

type Props = {
  frame: number;
  durationFrames: number;
  cameraMove: CameraMove;
  intensity?: number;
  focusX?: number;
  focusY?: number;
  children: React.ReactNode;
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const smooth = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

const dust = Array.from({ length: 34 }, (_, index) => ({
  x: (index * 67 + 13) % 100,
  y: (index * 43 + 19) % 100,
  size: 1 + (index % 3),
  depth: 0.25 + (index % 5) * 0.13,
  phase: index * 1.7,
}));

/**
 * A deterministic 2.5D camera stage for Remotion.
 * All movement is derived from the current frame, so renders remain reproducible.
 */
export const CinematicStage: React.FC<Props> = ({
  frame,
  durationFrames,
  cameraMove,
  intensity = 0.55,
  focusX = 0.5,
  focusY = 0.5,
  children,
}) => {
  const progress = smooth(frame / Math.max(1, durationFrames - 1));
  const power = clamp(intensity, 0, 1);
  const focusOrigin = `${clamp(focusX, 0, 1) * 100}% ${clamp(focusY, 0, 1) * 100}%`;

  let scale = 1;
  let x = 0;
  let y = 0;
  let rotateX = 0;
  let rotateY = 0;

  switch (cameraMove) {
    case "dolly-in":
      scale = 1 + 0.13 * power * progress;
      y = -8 * power * progress;
      break;
    case "dolly-out":
      scale = 1.12 - 0.12 * power * progress;
      y = 8 * power * progress;
      break;
    case "macro":
      scale = 1.08 + 0.2 * power * progress;
      rotateX = -1.5 * power;
      break;
    case "orbit":
      rotateY = Math.sin(progress * Math.PI * 2) * 7 * power;
      rotateX = Math.cos(progress * Math.PI * 2) * 2.5 * power;
      x = Math.sin(progress * Math.PI * 2) * 14 * power;
      scale = 1.04 + 0.025 * power;
      break;
    case "tracking":
      x = (0.5 - progress) * 30 * power;
      y = Math.sin(progress * Math.PI * 2) * 7 * power;
      scale = 1.07;
      break;
    case "pan-left":
      x = -34 * power * progress;
      break;
    case "pan-right":
      x = 34 * power * progress;
      break;
    case "static":
      break;
  }

  const parallaxX = Math.sin(frame / 48) * 9;
  const parallaxY = Math.cos(frame / 61) * 7;

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        isolation: "isolate",
        perspective: "1400px",
        perspectiveOrigin: focusOrigin,
        background:
          "radial-gradient(ellipse at 50% 44%, #173b55 0%, #0a1a2a 52%, #050c16 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "-18%",
          transform: `translate3d(${-x * 0.22 + parallaxX}px, ${-y * 0.22 + parallaxY}px, -180px) scale(1.18)`,
          background:
            "radial-gradient(ellipse at 25% 28%, rgba(42,164,220,.22), transparent 36%), radial-gradient(ellipse at 78% 72%, rgba(62,112,255,.18), transparent 38%), radial-gradient(ellipse at 72% 18%, rgba(47,224,198,.12), transparent 28%)",
          filter: "blur(18px)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.16,
          backgroundImage:
            "linear-gradient(rgba(129,190,220,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(129,190,220,.18) 1px, transparent 1px)",
          backgroundSize: "54px 54px",
          maskImage: "radial-gradient(ellipse at center, black 8%, transparent 78%)",
          transform: `translate3d(${-x * 0.35}px, ${-y * 0.35}px, -90px)`,
          pointerEvents: "none",
        }}
      />

      {dust.map((particle, index) => {
        const drift = frame * (0.12 + particle.depth * 0.12);
        const px = (particle.x + drift * 0.08) % 100;
        const py = (particle.y + Math.sin(frame / 32 + particle.phase) * 1.8) % 100;
        return (
          <div
            key={index}
            style={{
              position: "absolute",
              left: `${px}%`,
              top: `${py}%`,
              width: particle.size,
              height: particle.size,
              borderRadius: "50%",
              background: index % 4 === 0 ? "#9cf4ff" : "#d5eaff",
              opacity: 0.16 + particle.depth * 0.28,
              boxShadow: "0 0 9px rgba(112,220,255,.65)",
              transform: `translateZ(${particle.depth * 90}px)`,
              pointerEvents: "none",
            }}
          />
        );
      })}

      <div
        style={{
          position: "absolute",
          inset: "5%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transformStyle: "preserve-3d",
          transform: `translate3d(${x}px, ${y}px, 0) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scale})`,
          transformOrigin: focusOrigin,
          willChange: "transform",
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: "translateZ(48px)",
            filter: "drop-shadow(0 22px 32px rgba(0,0,0,.28))",
          }}
        >
          {children}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse at center, transparent 48%, rgba(1,7,14,.48) 100%), linear-gradient(180deg, rgba(4,13,24,.12), transparent 24%, transparent 72%, rgba(2,8,16,.25))",
          boxShadow: "inset 0 0 90px rgba(0,0,0,.2)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "8%",
          right: "8%",
          bottom: "3%",
          height: 1,
          background:
            "linear-gradient(90deg, transparent, rgba(100,220,255,.38), transparent)",
          boxShadow: "0 0 18px rgba(70,190,255,.28)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
