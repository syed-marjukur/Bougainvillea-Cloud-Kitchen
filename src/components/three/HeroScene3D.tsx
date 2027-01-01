'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

interface HeroScene3DProps {
  paused?: boolean;
  onContextLost?: () => void;
}

const PETAL_COUNT = 32;
const STEAM_COUNT = 12;

interface PetalSeed {
  angle: number;
  radius: number;
  yBase: number;
  yAmp: number;
  speed: number;
  rotSpeedX: number;
  rotSpeedY: number;
  rotSpeedZ: number;
  phase: number;
  scale: number;
  color: string;
}

interface SteamSeed {
  xOffset: number;
  zOffset: number;
  speed: number;
  phase: number;
  baseScale: number;
}

function mulberry32(seed: number) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function createMetalRoughnessTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#525252';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  for (let r = 6; r < size; r += 2) {
    const shade = 68 + Math.round(Math.sin(r * 0.45) * 18);
    ctx.beginPath();
    ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    ctx.lineWidth = 1;
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  gradient.addColorStop(0, 'rgba(10, 59, 44, 0.34)');
  gradient.addColorStop(0.55, 'rgba(10, 59, 44, 0.14)');
  gradient.addColorStop(1, 'rgba(10, 59, 44, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createCurvedPetalGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.14);
  shape.bezierCurveTo(0.14, -0.1, 0.16, 0.08, 0, 0.17);
  shape.bezierCurveTo(-0.16, 0.08, -0.14, -0.1, 0, -0.14);

  const geo = new THREE.ShapeGeometry(shape, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Gentle papery bougainvillea cup + tip curl
    const z = x * x * 1.45 - Math.max(0, y) * y * 0.55;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createThaliProfile(): THREE.Vector2[] {
  return [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.52, 0.0),
    new THREE.Vector2(1.78, 0.08),
    new THREE.Vector2(1.92, 0.24),
    new THREE.Vector2(2.04, 0.27),
    new THREE.Vector2(2.02, 0.31),
    new THREE.Vector2(1.84, 0.26),
    new THREE.Vector2(1.54, 0.08),
    new THREE.Vector2(0.0, 0.08),
  ];
}

function createHandiProfile(): THREE.Vector2[] {
  return [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.68, 0.14),
    new THREE.Vector2(0.84, 0.38),
    new THREE.Vector2(0.86, 0.62),
    new THREE.Vector2(0.72, 0.86),
    new THREE.Vector2(0.56, 0.96),
    new THREE.Vector2(0.64, 1.06),
    new THREE.Vector2(0.56, 1.08),
    new THREE.Vector2(0.49, 0.95),
  ];
}

function createLidProfile(): THREE.Vector2[] {
  return [
    new THREE.Vector2(0.0, 0.22),
    new THREE.Vector2(0.24, 0.19),
    new THREE.Vector2(0.48, 0.11),
    new THREE.Vector2(0.62, 0.02),
    new THREE.Vector2(0.58, -0.02),
    new THREE.Vector2(0.0, 0.04),
  ];
}

function createKatoriProfile(): THREE.Vector2[] {
  return [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.32, 0.12),
    new THREE.Vector2(0.37, 0.32),
    new THREE.Vector2(0.41, 0.34),
    new THREE.Vector2(0.35, 0.34),
    new THREE.Vector2(0.29, 0.14),
    new THREE.Vector2(0.0, 0.05),
  ];
}

function CulinaryDiorama() {
  const worldRef = useRef<THREE.Group>(null);
  const handiRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const petalsRef = useRef<THREE.InstancedMesh>(null);
  const steamRef = useRef<THREE.InstancedMesh>(null);

  const shadowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const thaliMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const inlayMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const petalGeo = useMemo(() => createCurvedPetalGeometry(), []);

  useEffect(() => {
    const metalRoughness = createMetalRoughnessTexture();
    const shadow = createContactShadowTexture();

    const thaliMat = thaliMatRef.current;
    const inlayMat = inlayMatRef.current;
    const shadowMat = shadowMatRef.current;

    if (metalRoughness) {
      if (thaliMat) {
        thaliMat.roughnessMap = metalRoughness;
        thaliMat.needsUpdate = true;
      }
      if (inlayMat) {
        inlayMat.roughnessMap = metalRoughness;
        inlayMat.needsUpdate = true;
      }
    }
    if (shadow && shadowMat) {
      shadowMat.map = shadow;
      shadowMat.opacity = 0.95;
      shadowMat.needsUpdate = true;
    }

    return () => {
      if (thaliMat) thaliMat.roughnessMap = null;
      if (inlayMat) inlayMat.roughnessMap = null;
      if (shadowMat) shadowMat.map = null;
      metalRoughness?.dispose();
      shadow?.dispose();
    };
  }, []);

  const profiles = useMemo(
    () => ({
      thali: createThaliProfile(),
      handi: createHandiProfile(),
      lid: createLidProfile(),
      katori: createKatoriProfile(),
    }),
    []
  );

  const petalSeeds = useMemo<PetalSeed[]>(() => {
    const rand = mulberry32(202607);
    const palette = ['#DE1F7B', '#E01B77', '#F7B2C4', '#DE1F7B', '#E01B77', '#F6D251'];
    return Array.from({ length: PETAL_COUNT }, (_, idx) => ({
      angle: (idx / PETAL_COUNT) * Math.PI * 2 + rand() * 0.45,
      radius: 1.95 + rand() * 1.45,
      yBase: -0.55 + rand() * 2.15,
      yAmp: 0.22 + rand() * 0.34,
      speed: 0.14 + rand() * 0.18,
      rotSpeedX: 0.45 + rand() * 0.75,
      rotSpeedY: 0.35 + rand() * 0.85,
      rotSpeedZ: 0.25 + rand() * 0.55,
      phase: rand() * Math.PI * 2,
      scale: 0.75 + rand() * 0.65,
      color: palette[idx % palette.length],
    }));
  }, []);

  const steamSeeds = useMemo<SteamSeed[]>(() => {
    const rand = mulberry32(9931);
    return Array.from({ length: STEAM_COUNT }, (_, idx) => ({
      xOffset: (rand() - 0.5) * 0.34,
      zOffset: (rand() - 0.5) * 0.34,
      speed: 0.24 + rand() * 0.14,
      phase: idx / STEAM_COUNT,
      baseScale: 0.13 + rand() * 0.08,
    }));
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const pointerSmooth = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const mesh = petalsRef.current;
    if (!mesh || !petalGeo) return;
    const color = new THREE.Color();
    petalSeeds.forEach((seed, index) => {
      color.set(seed.color);
      mesh.setColorAt(index, color);
    });
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [petalSeeds, petalGeo]);

  useFrame((state, delta) => {
    const clampedDelta = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    // Smooth damped pointer parallax
    const targetX = THREE.MathUtils.clamp(state.pointer.x, -1, 1);
    const targetY = THREE.MathUtils.clamp(state.pointer.y, -1, 1);
    pointerSmooth.current.x = THREE.MathUtils.lerp(
      pointerSmooth.current.x,
      targetX,
      Math.min(1, clampedDelta * 4)
    );
    pointerSmooth.current.y = THREE.MathUtils.lerp(
      pointerSmooth.current.y,
      targetY,
      Math.min(1, clampedDelta * 4)
    );

    if (worldRef.current) {
      worldRef.current.rotation.y =
        pointerSmooth.current.x * 0.22 + Math.sin(t * 0.32) * 0.08;
      worldRef.current.rotation.x =
        0.16 - pointerSmooth.current.y * 0.1 + Math.cos(t * 0.26) * 0.025;
      worldRef.current.position.y = Math.sin(t * 0.85) * 0.09 - 0.12;
    }

    if (handiRef.current) {
      handiRef.current.rotation.y = t * 0.06;
    }

    if (lidRef.current) {
      lidRef.current.position.y = 1.24 + Math.sin(t * 1.4) * 0.055;
      lidRef.current.rotation.z = -0.24 + Math.sin(t * 0.9) * 0.03;
    }

    // Update 32 gently drifting 3D bougainvillea petals
    const petals = petalsRef.current;
    if (petals) {
      for (let i = 0; i < PETAL_COUNT; i++) {
        const s = petalSeeds[i];
        const a = s.angle + t * s.speed;
        const r = s.radius + Math.sin(t * 0.6 + s.phase) * 0.18;
        dummy.position.set(
          Math.cos(a) * r,
          s.yBase + Math.sin(t * 0.78 + s.phase) * s.yAmp,
          Math.sin(a) * r * 0.78
        );
        dummy.rotation.set(
          t * s.rotSpeedX + s.phase,
          t * s.rotSpeedY + s.phase * 0.7,
          t * s.rotSpeedZ
        );
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;
    }

    // Update rising translucent steam/aroma spheres
    const steam = steamRef.current;
    if (steam) {
      for (let i = 0; i < STEAM_COUNT; i++) {
        const s = steamSeeds[i];
        const life = (t * s.speed + s.phase) % 1;
        const curl = Math.sin(life * Math.PI * 2 + s.phase * 10) * 0.16;
        const scale = s.baseScale * (0.65 + life * 1.45) * Math.sin(life * Math.PI);
        dummy.position.set(
          s.xOffset + curl,
          1.12 + life * 1.45,
          s.zOffset + Math.cos(life * Math.PI * 2 + s.phase * 8) * 0.09
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(Math.max(0.001, scale));
        dummy.updateMatrix();
        steam.setMatrixAt(i, dummy.matrix);
      }
      steam.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={worldRef}>
      {/* Contact shadow oval disc */}
      <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.4, 5.4]} />
        <meshBasicMaterial
          ref={shadowMatRef}
          transparent
          depthWrite={false}
          opacity={0}
        />
      </mesh>

      {/* Elevated Brass/Steel Thali Platter */}
      <mesh position={[0, 0, 0]}>
        <latheGeometry args={[profiles.thali, 28]} />
        <meshStandardMaterial
          ref={thaliMatRef}
          color="#DFB459"
          metalness={0.82}
          roughness={0.28}
        />
      </mesh>

      {/* Brushed inner steel base inlay for crisp thali sheen */}
      <mesh position={[0, 0.088, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.56, 28]} />
        <meshStandardMaterial
          ref={inlayMatRef}
          color="#D6D8D2"
          metalness={0.78}
          roughness={0.32}
        />
      </mesh>

      {/* Central Biryani Handi Pot */}
      <group ref={handiRef} position={[0, 0.09, -0.08]}>
        {/* Copper-brass rounded body */}
        <mesh>
          <latheGeometry args={[profiles.handi, 24]} />
          <meshStandardMaterial
            color="#A94C25"
            metalness={0.42}
            roughness={0.42}
          />
        </mesh>

        {/* Deep forest-green decorative handi band */}
        <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.845, 0.036, 8, 28]} />
          <meshStandardMaterial color="#0A3B2C" roughness={0.6} metalness={0.1} />
        </mesh>

        {/* Golden brass rim collar */}
        <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.6, 0.038, 8, 24]} />
          <meshStandardMaterial color="#F2CC63" metalness={0.88} roughness={0.24} />
        </mesh>

        {/* Saffron-tinted biryani rice dome hint */}
        <mesh position={[0, 0.94, 0]} scale={[1, 0.42, 1]}>
          <sphereGeometry args={[0.52, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#F5CD58" roughness={0.88} metalness={0.0} />
        </mesh>

        {/* Tiny green cilantro garnish dots */}
        <mesh position={[-0.16, 1.13, 0.14]}>
          <sphereGeometry args={[0.048, 8, 6]} />
          <meshStandardMaterial color="#2E7D32" roughness={0.7} />
        </mesh>
        <mesh position={[0.14, 1.14, 0.08]}>
          <sphereGeometry args={[0.042, 8, 6]} />
          <meshStandardMaterial color="#14533D" roughness={0.7} />
        </mesh>
        <mesh position={[0.02, 1.16, -0.1]}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshStandardMaterial color="#2E7D32" roughness={0.7} />
        </mesh>
        <mesh position={[0.2, 1.11, -0.08]}>
          <sphereGeometry args={[0.032, 8, 6]} />
          <meshStandardMaterial color="#DE1F7B" roughness={0.55} />
        </mesh>

        {/* Tilted cream-brass handi lid floating ajar */}
        <group ref={lidRef} position={[0.16, 1.24, -0.02]} rotation={[0.08, 0.1, -0.24]}>
          <mesh>
            <latheGeometry args={[profiles.lid, 22]} />
            <meshStandardMaterial
              color="#F3DF9F"
              metalness={0.62}
              roughness={0.28}
            />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <sphereGeometry args={[0.095, 12, 8]} />
            <meshStandardMaterial color="#DFB459" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>

        {/* Rising translucent steam / aroma spheres */}
        <instancedMesh ref={steamRef} args={[undefined, undefined, STEAM_COUNT]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial
            color="#FFFDF7"
            transparent
            opacity={0.2}
            depthWrite={false}
          />
        </instancedMesh>
      </group>

      {/* Katori 1 — Saffron Dal (front-left) */}
      <group position={[-1.08, 0.09, 0.54]}>
        <mesh>
          <latheGeometry args={[profiles.katori, 18]} />
          <meshStandardMaterial color="#DFB459" metalness={0.82} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.33, 16]} />
          <meshStandardMaterial color="#E5A924" roughness={0.32} metalness={0.08} />
        </mesh>
        <mesh position={[0.08, 0.305, 0.04]}>
          <sphereGeometry args={[0.036, 8, 6]} />
          <meshStandardMaterial color="#2E7D32" roughness={0.7} />
        </mesh>
      </group>

      {/* Katori 2 — Rich Terracotta Chicken Curry (front-right) */}
      <group position={[1.08, 0.09, 0.52]}>
        <mesh>
          <latheGeometry args={[profiles.katori, 18]} />
          <meshStandardMaterial color="#DFB459" metalness={0.82} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.33, 16]} />
          <meshStandardMaterial color="#9B3418" roughness={0.28} metalness={0.08} />
        </mesh>
        <mesh position={[-0.07, 0.31, 0.03]}>
          <sphereGeometry args={[0.046, 8, 6]} />
          <meshStandardMaterial color="#E07D3A" roughness={0.4} />
        </mesh>
        <mesh position={[0.06, 0.31, -0.05]}>
          <sphereGeometry args={[0.032, 8, 6]} />
          <meshStandardMaterial color="#2E7D32" roughness={0.7} />
        </mesh>
      </group>

      {/* Katori 3 — Emerald Mint Chutney (center-front) */}
      <group position={[0.0, 0.09, 1.12]} scale={0.82}>
        <mesh>
          <latheGeometry args={[profiles.katori, 18]} />
          <meshStandardMaterial color="#DFB459" metalness={0.82} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.33, 16]} />
          <meshStandardMaterial color="#2E7D32" roughness={0.38} metalness={0.05} />
        </mesh>
      </group>

      {/* InstancedMesh of 32 drifting 3D bougainvillea petals */}
      {petalGeo ? (
        <instancedMesh
          ref={petalsRef}
          args={[petalGeo, undefined, PETAL_COUNT]}
          frustumCulled={false}
        >
          <meshStandardMaterial
            side={THREE.DoubleSide}
            roughness={0.58}
            metalness={0.0}
          />
        </instancedMesh>
      ) : null}
    </group>
  );
}

export default function HeroScene3D({
  paused = false,
  onContextLost,
}: HeroScene3DProps) {
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  return (
    <div className="h-full w-full" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 3.1, 6.2], fov: 36 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'low-power',
          preserveDrawingBuffer: false,
        }}
        frameloop={paused ? 'never' : 'always'}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          const handleContextLost = (event: Event) => {
            event.preventDefault();
            onContextLost?.();
          };
          canvas.addEventListener('webglcontextlost', handleContextLost, false);
          cleanupRef.current = () => {
            canvas.removeEventListener('webglcontextlost', handleContextLost);
          };
        }}
      >
        {/* Warm culinary lighting rig — zero external HDR downloads */}
        <ambientLight intensity={0.48} color="#FFF8EB" />
        <hemisphereLight args={['#FFF7E6', '#14533D', 0.85]} />
        <directionalLight position={[4.5, 6.2, 4.8]} intensity={2.1} color="#FFF2D6" />
        <directionalLight position={[-5.2, 3.4, -3.6]} intensity={1.35} color="#F6D251" />
        <pointLight position={[3.2, -1.6, 3.2]} intensity={0.9} color="#DE1F7B" decay={2} />

        {/* Procedural Lightformer reflections for brass & steel sheen */}
        <Environment resolution={64} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#FFF4DA"
            scale={[6, 2.5, 1]}
            position={[0, 4.5, 2]}
            rotation={[Math.PI / 3, 0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={2.0}
            color="#F6D251"
            scale={3.5}
            position={[-4, 2, -2]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Lightformer
            form="ring"
            intensity={1.15}
            color="#F7B2C4"
            scale={4}
            position={[4, 0.5, 2]}
            rotation={[0, -Math.PI / 2, 0]}
          />
        </Environment>

        <CulinaryDiorama />
      </Canvas>
    </div>
  );
}
