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
    {Array.from({ length: 72 }, (_, index) => {
      const x = Math.sin(index * 127.1) * 4.2;
      const y = Math.sin(index * 311.7) * 3.4;
      const z = -1.5 - ((index * 17) % 35) / 10;
      const size = 0.008 + (index % 4) * 0.004;
      return (
        <mesh key={index} position={[x, y, z]}>
          <sphereGeometry args={[size, 8, 8]} />
          <meshBasicMaterial color={index % 7 === 0 ? "#79e8ff" : "#d8eaff"} />
        </mesh>
      );
    })}
  </group>
);

const BlackHole: React.FC<{ frame: number }> = ({ frame }) => {
  const spin = frame * 0.012;
  return (
    <group rotation={[0.18, 0, -0.12]}>
      <mesh>
        <sphereGeometry args={[0.72, 64, 64]} />
        <meshBasicMaterial color="#010208" />
      </mesh>
      <mesh rotation={[0.12, 0, 0.04]}>
        <torusGeometry args={[1.12, 0.2, 20, 180]} />
        <meshStandardMaterial color="#ff9b45" emissive="#ff5a16" emissiveIntensity={2.1} metalness={0.28} roughness={0.32} />
      </mesh>
      <mesh rotation={[0.12, 0, 0.04]} scale={[1.22, 1, 1]}>
        <torusGeometry args={[1.12, 0.055, 16, 180]} />
        <meshBasicMaterial color="#ffe0a0" />
      </mesh>
      <mesh rotation={[0.12, 0, spin]}>
        <torusGeometry args={[1.48, 0.012, 8, 180]} />
        <meshBasicMaterial color="#5bbfff" transparent opacity={0.55} />
      </mesh>
      <pointLight position={[0, 0.35, 0.3]} color="#ff8b36" intensity={18} distance={5} />
      <pointLight position={[0, -0.3, -0.2]} color="#397dff" intensity={5} distance={4} />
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
      <mesh rotation={[0, 0, 0]}>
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
      <meshStandardMaterial color="#2b83a8" metalness={0.72} roughness={0.22} emissive="#0b344d" emissiveIntensity={0.8} wireframe={false} />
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
  const cameraZ = 5.15 - Math.min(1, resolvedFrame / 240) * 0.35;

  return (
    <ThreeCanvas
      width={600}
      height={610}
      camera={{ position: [0, 0, cameraZ], fov: 42 }}
      dpr={1}
      style={{ width: "100%", height: "100%", backgroundColor: "transparent" }}
    >
      <color attach="background" args={["#07111d"]} />
      <fog attach="fog" args={["#07111d", 5, 11]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 5, 6]} intensity={2.2} color="#d8f4ff" />
      <pointLight position={[-3, -2, 3]} intensity={18} color="#2d8dff" distance={9} />
      <pointLight position={[2, 2, -2]} intensity={12} color="#28d9c0" distance={8} />
      <StarField />
      {kind === "black-hole" ? <BlackHole frame={resolvedFrame} /> : null}
      {kind === "atom" ? <Atom frame={resolvedFrame} /> : null}
      {kind === "generic" ? <GenericScienceObject frame={resolvedFrame} /> : null}
    </ThreeCanvas>
  );
};
