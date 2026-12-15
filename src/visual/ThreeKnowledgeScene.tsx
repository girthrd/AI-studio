import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame } from "remotion";

export type ThreeSceneKind = "black-hole" | "atom" | "generic";

type Props = {
  kind: ThreeSceneKind;
  frame: number;
};

const StarField: React.FC = () => (
  <group>
    {Array.from({ length: 110 }, (_, index) => {
      const x = Math.sin(index * 127.1) * 5.2;
      const y = Math.sin(index * 311.7) * 4.1;
      const z = -1.5 - ((index * 17) % 42) / 10;
      const size = 0.007 + (index % 4) * 0.003;
      return (
        <mesh key={index} position={[x, y, z]}>
          <sphereGeometry args={[size, 8, 8]} />
          <meshBasicMaterial
            color={index % 9 === 0 ? "#8bdfff" : "#d8eaff"}
            transparent
            opacity={0.55 + (index % 4) * 0.1}
          />
        </mesh>
      );
    })}
  </group>
);

const BlackHole: React.FC<{ frame: number }> = ({ frame }) => {
  const spin = frame * 0.014;
  const pulse = 0.82 + Math.sin(frame * 0.045) * 0.12;

  return (
    <group rotation={[1.08 + Math.sin(frame * 0.012) * 0.035, frame * 0.0015, -0.13]} scale={1.16}>
      {/* Relativistic jet: two narrow polar outflows */}
      <mesh position={[0, 0, 1.42]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.13, 1.15, 32, 1, true]} />
        <meshBasicMaterial color="#56bfff" transparent opacity={0.23} side={2} />
      </mesh>
      <mesh position={[0, 0, -1.42]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.13, 1.15, 32, 1, true]} />
        <meshBasicMaterial color="#56bfff" transparent opacity={0.18} side={2} />
      </mesh>
      <mesh position={[0, 0, 1.62]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.075, 1.05, 16]} />
        <meshBasicMaterial color="#a6e8ff" transparent opacity={0.72} />
      </mesh>
      <mesh position={[0, 0, -1.62]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.075, 1.05, 16]} />
        <meshBasicMaterial color="#a6e8ff" transparent opacity={0.58} />
      </mesh>

      {/* Layered accretion disk */}
      <mesh rotation={[0, 0, spin * 0.12]}>
        <torusGeometry args={[1.28, 0.22, 24, 220]} />
        <meshStandardMaterial
          color="#a83c19"
          emissive="#ff3d0a"
          emissiveIntensity={1.45 * pulse}
          metalness={0.12}
          roughness={0.38}
          transparent
          opacity={0.78}
        />
      </mesh>
      <mesh rotation={[0, 0, -spin * 0.08]} scale={[1.13, 0.86, 1]}>
        <torusGeometry args={[1.13, 0.105, 20, 220]} />
        <meshStandardMaterial
          color="#ff9b43"
          emissive="#ff6a1a"
          emissiveIntensity={2.2 * pulse}
          metalness={0.18}
          roughness={0.26}
        />
      </mesh>
      <mesh rotation={[0, 0, spin * 0.16]} scale={[1.2, 0.78, 1]}>
        <torusGeometry args={[1.04, 0.035, 16, 220]} />
        <meshBasicMaterial color="#fff0bd" />
      </mesh>
      <mesh rotation={[0, 0, -spin * 0.1]}>
        <torusGeometry args={[1.62, 0.018, 10, 220]} />
        <meshBasicMaterial color="#e77a43" transparent opacity={0.48} />
      </mesh>

      {/* Photon ring and gravitational-lensing halo */}
      <mesh rotation={[0.12, 0, spin * 0.025]}>
        <torusGeometry args={[0.83, 0.026, 12, 220]} />
        <meshBasicMaterial color="#fff0d0" transparent opacity={0.96} />
      </mesh>
      <mesh rotation={[0.12, 0, -spin * 0.02]} scale={[1.04, 1.04, 1]}>
        <torusGeometry args={[0.91, 0.012, 8, 220]} />
        <meshBasicMaterial color="#ff9d53" transparent opacity={0.68} />
      </mesh>
      <mesh rotation={[0.15, 0, 0.2]} scale={[1.55, 1.55, 1]}>
        <torusGeometry args={[0.9, 0.009, 8, 220]} />
        <meshBasicMaterial color="#6ebdff" transparent opacity={0.24} />
      </mesh>

      {/* Event horizon */}
      <mesh>
        <sphereGeometry args={[0.72, 96, 96]} />
        <meshBasicMaterial color="#000106" />
      </mesh>
      <mesh scale={[0.745, 0.745, 0.745]}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color="#080b16" transparent opacity={0.22} />
      </mesh>

      {/* Hot plasma knots orbiting through the disk */}
      {Array.from({ length: 68 }, (_, index) => {
        const angle = spin * (0.72 + (index % 5) * 0.08) + index * 2.399;
        const radius = 1.02 + (index % 7) * 0.075;
        const z = Math.sin(angle * 2.1 + index) * 0.035;
        const size = 0.018 + (index % 4) * 0.008;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * radius, Math.sin(angle) * radius, z]}
          >
            <sphereGeometry args={[size, 10, 10]} />
            <meshBasicMaterial
              color={index % 5 === 0 ? "#fff0bf" : index % 2 ? "#ffb05c" : "#ff6235"}
              transparent
              opacity={0.72 + (index % 3) * 0.09}
            />
          </mesh>
        );
      })}

      <pointLight position={[0.2, 0.25, 0.2]} color="#ff8b36" intensity={23} distance={5} />
      <pointLight position={[-1.3, 0.5, 0.5]} color="#3e9dff" intensity={9} distance={5} />
      <pointLight position={[0, -1.4, -0.4]} color="#ff5c2e" intensity={7} distance={4} />
    </group>
  );
};

const Atom: React.FC<{ frame: number }> = ({ frame }) => {
  const orbitA = frame * 0.035;
  const orbitB = frame * 0.027 + 1.4;
  const orbitC = frame * 0.031 + 2.8;
  return (
    <group rotation={[0.2, frame * 0.004, -0.12]}>
      <mesh>
        <sphereGeometry args={[0.28, 32, 32]} />
        <meshStandardMaterial color="#ffbd68" emissive="#ff7b27" emissiveIntensity={0.8} metalness={0.25} roughness={0.3} />
      </mesh>
      {Array.from({ length: 5 }, (_, index) => {
        const angle = index * 2.4;
        return (
          <mesh key={index} position={[Math.cos(angle) * 0.2, Math.sin(angle) * 0.18, Math.sin(angle * 2) * 0.16]}>
            <sphereGeometry args={[0.105, 20, 20]} />
            <meshStandardMaterial color={index % 2 ? "#ff6c65" : "#ffd166"} emissive="#e95a36" emissiveIntensity={0.3} />
          </mesh>
        );
      })}
      <mesh>
        <torusGeometry args={[1.12, 0.012, 8, 128]} />
        <meshBasicMaterial color="#4ecbff" transparent opacity={0.8} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0.55, 0]}>
        <torusGeometry args={[1.12, 0.012, 8, 128]} />
        <meshBasicMaterial color="#6d9dff" transparent opacity={0.8} />
      </mesh>
      <mesh rotation={[0.8, 0, 1.1]}>
        <torusGeometry args={[1.12, 0.012, 8, 128]} />
        <meshBasicMaterial color="#56e0bf" transparent opacity={0.8} />
      </mesh>
      <mesh position={[Math.cos(orbitA) * 1.12, Math.sin(orbitA) * 1.12, 0]}>
        <sphereGeometry args={[0.09, 24, 24]} />
        <meshStandardMaterial color="#6ceaff" emissive="#20bfff" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[Math.cos(orbitB) * 1.12, 0, Math.sin(orbitB) * 1.12]}>
        <sphereGeometry args={[0.09, 24, 24]} />
        <meshStandardMaterial color="#8ba7ff" emissive="#4a6dff" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[0, Math.cos(orbitC) * 1.12, Math.sin(orbitC) * 1.12]}>
        <sphereGeometry args={[0.09, 24, 24]} />
        <meshStandardMaterial color="#70f0d0" emissive="#27d5aa" emissiveIntensity={1.3} />
      </mesh>
    </group>
  );
};

const GenericScienceObject: React.FC<{ frame: number }> = ({ frame }) => (
  <group rotation={[frame * 0.006, frame * 0.012, frame * 0.004]}>
    <mesh>
      <icosahedronGeometry args={[0.78, 2]} />
      <meshStandardMaterial color="#2b83a8" metalness={0.72} roughness={0.22} emissive="#0b344d" emissiveIntensity={0.8} />
    </mesh>
    <mesh rotation={[0.8, 0.3, 0.2]}>
      <torusGeometry args={[1.18, 0.018, 12, 160]} />
      <meshBasicMaterial color="#5ee7ff" />
    </mesh>
    <mesh rotation={[0.2, 1.1, 0.7]}>
      <torusGeometry args={[1.42, 0.012, 10, 160]} />
      <meshBasicMaterial color="#8b9cff" transparent opacity={0.75} />
    </mesh>
    {[0, 1, 2, 3].map((index) => {
      const angle = frame * 0.018 + index * Math.PI / 2;
      return (
        <mesh key={index} position={[Math.cos(angle) * 1.2, Math.sin(angle * 1.3) * 0.28, Math.sin(angle) * 1.2]}>
          <sphereGeometry args={[0.085, 20, 20]} />
          <meshStandardMaterial color="#a4f5ff" emissive="#43cfff" emissiveIntensity={1.4} />
        </mesh>
      );
    })}
  </group>
);

export const ThreeKnowledgeScene: React.FC<Props> = ({ kind, frame }) => {
  const currentFrame = useCurrentFrame();
  const resolvedFrame = Number.isFinite(frame) ? frame : currentFrame;
  const cameraZ = kind === "black-hole"
    ? 5.05 - Math.min(1, resolvedFrame / 300) * 0.28
    : 5.15 - Math.min(1, resolvedFrame / 240) * 0.35;
  const cameraY = kind === "black-hole" ? 0.38 : 0;

  return (
    <ThreeCanvas
      width={600}
      height={610}
      camera={{ position: [0, cameraY, cameraZ], fov: kind === "black-hole" ? 44 : 42 }}
      dpr={1}
      style={{ width: "100%", height: "100%", backgroundColor: "transparent" }}
    >
      <color attach="background" args={["#030711"]} />
      <fog attach="fog" args={["#030711", 5, 12]} />
      <ambientLight intensity={0.42} />
      <directionalLight position={[4, 5, 6]} intensity={1.8} color="#d8f4ff" />
      <pointLight position={[-3, -2, 3]} intensity={14} color="#2d8dff" distance={9} />
      <pointLight position={[2, 2, -2]} intensity={10} color="#28d9c0" distance={8} />
      <StarField />
      {kind === "black-hole" ? <BlackHole frame={resolvedFrame} /> : null}
      {kind === "atom" ? <Atom frame={resolvedFrame} /> : null}
      {kind === "generic" ? <GenericScienceObject frame={resolvedFrame} /> : null}
    </ThreeCanvas>
  );
};
