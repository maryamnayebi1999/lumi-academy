import { MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { SYSTEMS, System } from '../data/galaxy';
import {
  createAtmosphereMaterial,
  createSolarPlasmaMaterial,
  makeGlowSpriteTexture,
  makeMoonTexture,
  makeNebulaVeilTexture,
  makePlanetMaps,
  makeRadialRingGeometry,
  makeRingTexture,
} from './planetBuilder';

export interface Ctrl {
  paused: boolean;
  speed: number;
  offset: number;
  vel: number;
}

export interface SceneProps {
  ctrl: MutableRefObject<Ctrl>;
  focus: string | null;
  explore: boolean;
  onSelect: (id: string) => void;
  onSpaceTap: () => void;
  reduced: boolean;
  quality: 'low' | 'high';
  progress: Record<string, number>;
  moons: Record<string, number>;
  streak: number;
  achievements: number;
  lang: 'fa' | 'en';
}

const SHORT_EN: Record<string, string> = {
  medicine: 'Medicine',
  aesthetic: 'Aesthetics',
  biomedical: 'Biomedicine',
  ai: 'Cancer & AI',
  programming: 'Python & Data',
  english: 'Med English',
  spanish: 'Spanish',
  career: 'PhD 2028',
};

type Reg = MutableRefObject<Record<string, THREE.Object3D | null>>;

const _scaleVec = new THREE.Vector3();
const _outVec = new THREE.Vector3();
const _upOffset = new THREE.Vector3(0, 1.55, 0);

function SpiralGalaxyBackdrop({ reduced, quality }: { reduced: boolean; quality: 'low' | 'high' }) {
  const galaxyRef = useRef<THREE.Points>(null!);
  const veilA = useRef<THREE.Mesh>(null!);
  const veilB = useRef<THREE.Mesh>(null!);
  const starSprite = useMemo(() => makeGlowSpriteTexture('#ffffff', '#d8c2ff'), []);
  const veilTexA = useMemo(() => makeNebulaVeilTexture('#7342ec', '#e7a8db', '#67d8f0', 11), []);
  const veilTexB = useMemo(() => makeNebulaVeilTexture('#4a209c', '#5ce2c8', '#f0b8ff', 27), []);

  const spiralGeo = useMemo(() => {
    const count = quality === 'high' ? 3200 : 1500;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#bfa4ff'),
      new THREE.Color('#f2a6de'),
      new THREE.Color('#7ae8ff'),
      new THREE.Color('#fff2cf'),
      new THREE.Color('#8e64ff'),
    ];
    let s = 8821;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    const arms = 4;
    for (let i = 0; i < count; i++) {
      const r = 4 + Math.pow(rnd(), 0.85) * 38;
      const arm = i % arms;
      const spin = r * 0.23;
      const branch = (arm / arms) * Math.PI * 2;
      const scatter = (rnd() - 0.5) * (0.45 + r * 0.045);
      const ang = branch + spin + scatter;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r * 0.84 - 4;
      const y = (rnd() - 0.5) * (3.2 + r * 0.06) - 5.5;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const c = palette[Math.floor(rnd() * palette.length)];
      const fade = 0.65 + rnd() * 0.35;
      colors[i * 3] = c.r * fade;
      colors[i * 3 + 1] = c.g * fade;
      colors[i * 3 + 2] = c.b * fade;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [quality]);

  useEffect(() => {
    return () => {
      spiralGeo.dispose();
      starSprite.dispose();
      veilTexA.dispose();
      veilTexB.dispose();
    };
  }, [spiralGeo, starSprite, veilTexA, veilTexB]);

  useFrame((_, dt) => {
    if (reduced) return;
    if (galaxyRef.current) galaxyRef.current.rotation.y += dt * 0.012;
    if (veilA.current) veilA.current.rotation.z += dt * 0.008;
    if (veilB.current) veilB.current.rotation.z -= dt * 0.006;
  });

  return (
    <group>
      <points ref={galaxyRef} geometry={spiralGeo} rotation={[0.14, 0, -0.05]}>
        <pointsMaterial
          size={quality === 'high' ? 0.36 : 0.42}
          map={starSprite}
          vertexColors
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

function Planet({
  ctrl,
  sys,
  idx,
  focused,
  anyFocused,
  explore,
  onSelect,
  progress,
  moons,
  reduced,
  reg,
  quality,
  label,
  shortLabel,
}: {
  ctrl: MutableRefObject<Ctrl>;
  sys: System;
  idx: number;
  focused: boolean;
  anyFocused: boolean;
  explore: boolean;
  onSelect: (id: string) => void;
  progress: number;
  moons: number;
  reduced: boolean;
  reg: Reg;
  quality: 'low' | 'high';
  label: string;
  shortLabel: string;
}) {
  const group = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null!);
  const globe = useRef<THREE.Mesh>(null!);
  const cloudMesh = useRef<THREE.Mesh>(null!);
  const haloBelt = useRef<THREE.Group>(null!);
  const moonGroup = useRef<THREE.Group>(null!);
  // 8 evenly distributed octagonal crown positions kept strictly inside HUD/Dock/OrbitNav safe frame
  const INITIAL_SLOTS = [0.42, 1.38, 2.28, 3.12, 3.92, 4.72, 5.52, 6.18];
  const displayRadius = idx % 2 === 0 ? 6.6 : 9.8;
  const initAngle = INITIAL_SLOTS[idx % INITIAL_SLOTS.length];
  const initPos = useMemo<[number, number, number]>(
    () => [Math.cos(initAngle) * displayRadius, 0, Math.sin(initAngle) * displayRadius * 0.62],
    [initAngle, displayRadius]
  );
  const angle = useRef(initAngle);
  const [hover, setHover] = useState(false);

  const maps = useMemo(() => makePlanetMaps(sys, idx, quality === 'high'), [sys, idx, quality]);
  const moonTex = useMemo(() => makeMoonTexture(sys.colors[2]), [sys.colors]);
  const ringTex = useMemo(
    () => (sys.ring ? makeRingTexture(sys.colors[2], sys.glow) : null),
    [sys.ring, sys.colors, sys.glow]
  );
  const s = sys.size * 1.18;
  const ringGeo = useMemo(() => (sys.ring ? makeRadialRingGeometry(s * 1.28, s * 2.08, 96) : null), [sys.ring, s]);
  const atmoMat = useMemo(
    () => createAtmosphereMaterial(sys.glow, sys.colors[2], 0.96 + progress * 0.35),
    [sys.glow, sys.colors, progress]
  );

  const seg = quality === 'high' ? 56 : 40;
  const tilt = ((idx % 3) - 1) * 0.16 + 0.12;

  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: maps.albedo,
        bumpMap: maps.bump,
        bumpScale: 0.085,
        roughnessMap: maps.roughness,
        emissiveMap: maps.emissive,
        emissive: new THREE.Color('#fff5ff'),
        emissiveIntensity: 0.42,
        roughness: 0.62,
        metalness: 0.18,
      }),
    [maps]
  );

  useEffect(() => {
    reg.current[sys.id] = group.current;
    return () => {
      reg.current[sys.id] = null;
    };
  }, [sys.id, reg]);

  useEffect(() => {
    return () => {
      maps.albedo.dispose();
      maps.bump.dispose();
      maps.roughness.dispose();
      maps.emissive.dispose();
      maps.clouds.dispose();
      moonTex.dispose();
      ringTex?.dispose();
      ringGeo?.dispose();
      atmoMat.dispose();
      mat.dispose();
    };
  }, [maps, moonTex, ringTex, ringGeo, atmoMat, mat]);

  useEffect(() => {
    document.body.style.cursor = hover ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hover]);

  useEffect(() => {
    mat.emissiveIntensity = (focused ? 0.62 : 0.36) + progress * 0.42 + (hover ? 0.28 : 0);
  }, [mat, progress, hover, focused]);

  useFrame((st, dt) => {
    if (!reduced && !focused && !ctrl.current.paused) {
      angle.current += dt * sys.speed * ctrl.current.speed;
    }
    const a = angle.current + ctrl.current.offset;
    const bob = reduced ? 0 : Math.sin(st.clock.elapsedTime * 0.65 + idx * 1.1) * 0.22;
    group.current.position.set(Math.cos(a) * displayRadius, bob, Math.sin(a) * displayRadius * 0.62);

    if (!reduced) {
      globe.current.rotation.y += dt * 0.18;
      if (cloudMesh.current) cloudMesh.current.rotation.y += dt * 0.24;
      if (haloBelt.current) haloBelt.current.rotation.y -= dt * 0.22;
      if (moonGroup.current) moonGroup.current.rotation.y += dt * 0.55;
    }
    const baseScale = explore ? 1.18 : 1;
    const target = focused ? 1.42 : anyFocused ? 0.56 : hover ? baseScale * 1.14 : baseScale;
    _scaleVec.set(target, target, target);
    body.current.scale.lerp(_scaleVec, reduced ? 1 : 0.1);
  });

  const crystalArc = !sys.ring && (sys.id === 'biomedical' || sys.id === 'ai' || sys.id === 'programming');

  return (
    <group ref={group} position={initPos}>
      <group ref={body}>
        {/* Axial-tilted planetary body: surface + drifting clouds + Fresnel atmosphere */}
        <group rotation={[0, 0, tilt]}>
          <mesh
            ref={globe}
            material={mat}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(sys.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHover(true);
            }}
            onPointerOut={() => setHover(false)}
          >
            <sphereGeometry args={[s, seg, seg]} />
          </mesh>

          {/* Invisible enlarged hitbox for reliable selection even at high speeds */}
          <mesh
            visible={false}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(sys.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHover(true);
            }}
            onPointerOut={() => setHover(false)}
          >
            <sphereGeometry args={[s * 1.55, 16, 16]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>

          <mesh ref={cloudMesh} scale={[1.028, 1.028, 1.028]}>
            <sphereGeometry args={[s, seg, seg]} />
            <meshStandardMaterial
              map={maps.clouds}
              transparent
              opacity={0.78}
              roughness={0.9}
              depthWrite={false}
            />
          </mesh>

          <mesh scale={[s * 1.2, s * 1.2, s * 1.2]} material={atmoMat}>
            <sphereGeometry args={[1, 36, 36]} />
          </mesh>
        </group>

        {/* Multi-band iridescent planetary rings with Cassini gap */}
        {sys.ring && ringGeo && ringTex && (
          <group rotation={[Math.PI / 2.9, 0.26, -0.18]}>
            <mesh geometry={ringGeo}>
              <meshBasicMaterial
                map={ringTex}
                transparent
                opacity={0.94}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <mesh rotation={[0, 0, 0.8]}>
              <torusGeometry args={[s * 2.46, 0.01, 8, 96]} />
              <meshBasicMaterial color={sys.colors[2]} transparent opacity={0.58} />
            </mesh>
          </group>
        )}

        {/* Delicate floating crystalline orbital arc / dust ringlet on non-ring worlds */}
        {crystalArc && (
          <group ref={haloBelt} rotation={[0.42, 0.1, -0.25]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[s * 1.56, 0.009, 8, 96]} />
              <meshBasicMaterial color={sys.glow} transparent opacity={0.38} />
            </mesh>
            {Array.from({ length: 6 }, (_, k) => {
              const ca = (k / 6) * Math.PI * 2;
              return (
                <mesh
                  key={k}
                  position={[Math.cos(ca) * s * 1.56, Math.sin(k) * 0.05, Math.sin(ca) * s * 1.56]}
                  rotation={[k, k * 0.7, 0]}
                >
                  <octahedronGeometry args={[0.055]} />
                  <meshBasicMaterial color={sys.colors[2]} />
                </mesh>
              );
            })}
          </group>
        )}

        {/* Textured moons with subtle glow aura */}
        {moons > 0 && (
          <group ref={moonGroup} rotation={[0.38, 0, 0.18]}>
            {Array.from({ length: moons }, (_, i) => {
              const a = (i / moons) * Math.PI * 2;
              const dist = s * (2.35 + (i % 2) * 0.32);
              return (
                <group key={i} position={[Math.cos(a) * dist, 0.12 * Math.sin(i * 1.7), Math.sin(a) * dist]}>
                  <mesh>
                    <sphereGeometry args={[0.115, 16, 16]} />
                    <meshStandardMaterial
                      map={moonTex}
                      emissive={sys.glow}
                      emissiveIntensity={0.22}
                      roughness={0.75}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>
        )}
      </group>

      {explore && !anyFocused && (
        <Html center className="plabel-html" position={[0, -(s * 1.16 + 0.38), 0]} zIndexRange={[5, 0]}>
          <button
            type="button"
            dir="ltr"
            className={'plabel plabel-mini' + (hover ? ' hot' : '')}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(sys.id);
            }}
            style={{ ['--p-glow' as any]: sys.glow }}
            title={label}
          >
            <span className="plabel-title">{shortLabel}</span>
          </button>
        </Html>
      )}
      {(focused || hover) && <pointLight color={sys.glow} intensity={focused ? 24 : 12} distance={14} />}
    </group>
  );
}

function CentralStar({
  reduced,
  streak,
  achievements,
  quality,
}: {
  reduced: boolean;
  streak: number;
  achievements: number;
  quality: 'low' | 'high';
}) {
  const core = useRef<THREE.Mesh>(null!);
  const ringA = useRef<THREE.Mesh>(null!);
  const ringB = useRef<THREE.Mesh>(null!);
  const sat = useRef<THREE.Group>(null!);
  const plasmaMat = useMemo(createSolarPlasmaMaterial, []);
  const flareTex = useMemo(() => makeGlowSpriteTexture('#fff9ee', '#d7a8ff'), []);

  useEffect(() => {
    return () => {
      plasmaMat.dispose();
      flareTex.dispose();
    };
  }, [plasmaMat, flareTex]);

  useFrame((st, dt) => {
    if (reduced) return;
    plasmaMat.uniforms.uTime.value = st.clock.elapsedTime;
    core.current.rotation.y += dt * 0.12;
    ringA.current.rotation.z += dt * 0.18;
    ringB.current.rotation.z -= dt * 0.12;
    sat.current.rotation.y += dt * 0.32;
    const p = 1 + Math.sin(st.clock.elapsedTime * 1.1) * 0.025;
    core.current.scale.set(p, p, p);
  });

  return (
    <group>
      {/* Balanced luminous magical 3-point lighting so planets always sparkle instead of turning dark */}
      <pointLight color="#fff0ff" intensity={105} distance={76} decay={1.25} />
      <hemisphereLight args={['#dcd0ff', '#2a1855', 1.1]} />
      <directionalLight position={[18, 22, 26]} intensity={1.15} color="#ffe9f8" />
      <directionalLight position={[-18, 12, 22]} intensity={0.85} color="#a0e9ff" />
      <directionalLight position={[0, -10, -20]} intensity={0.55} color="#ffd99a" />

      {/* Subtle living crystal core so the HD golden astrolabe mandala stays crisp underneath */}
      <mesh ref={core} material={plasmaMat} scale={[0.62, 0.62, 0.62]}>
        <sphereGeometry args={[1.45, 48, 48]} />
      </mesh>

      <sprite scale={[5.0, 5.0, 1]}>
        <spriteMaterial
          map={flareTex}
          color="#ffe2a8"
          transparent
          opacity={0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      <mesh ref={ringA} rotation={[1.18, 0.25, 0]}>
        <torusGeometry args={[1.9, 0.014, 10, 96]} />
        <meshBasicMaterial color="#ffe8c8" transparent opacity={0.58} />
      </mesh>
      <mesh ref={ringB} rotation={[1.82, -0.38, 0]}>
        <torusGeometry args={[2.35, 0.011, 10, 96]} />
        <meshBasicMaterial color="#f0a8e0" transparent opacity={0.44} />
      </mesh>

      <Sparkles
        count={quality === 'high' ? 120 + Math.min(streak, 30) * 4 : 48 + Math.min(streak, 30) * 2}
        scale={[10.5, 6.2, 10.5]}
        size={3.4}
        speed={reduced ? 0 : 0.35}
        color="#ffe8b8"
      />
      <Sparkles
        count={quality === 'high' ? 95 : 42}
        scale={[28, 8, 24]}
        size={2.8}
        speed={reduced ? 0 : 0.22}
        color="#e8b8ff"
      />

      <group ref={sat}>
        {Array.from({ length: Math.min(achievements, 8) }, (_, i) => {
          const a = (i / Math.max(1, Math.min(achievements, 8))) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 3.15, 0.22 * Math.sin(i), Math.sin(a) * 3.15]}>
              <octahedronGeometry args={[0.13]} />
              <meshBasicMaterial color="#fff3b0" />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function Ticker({ ctrl }: { ctrl: MutableRefObject<Ctrl> }) {
  useFrame((_, dt) => {
    const c = ctrl.current;
    c.offset += c.vel * dt;
    c.vel *= Math.exp(-dt * 2.5);
    if (Math.abs(c.vel) < 0.001) c.vel = 0;
  });
  return null;
}

function AstrolabeOrbits({ reduced }: { reduced: boolean }) {
  const innerPoints = useMemo(() => {
    return Array.from({ length: 129 }, (_, i) => {
      const a = (i / 128) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * 6.6, 0, Math.sin(a) * 6.6 * 0.62);
    });
  }, []);

  const outerPoints = useMemo(() => {
    return Array.from({ length: 145 }, (_, i) => {
      const a = (i / 144) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * 9.8, 0, Math.sin(a) * 9.8 * 0.62);
    });
  }, []);

  return (
    <group>
      {/* Clean dual golden elliptical guides framing the HD astrolabe artwork without clutter */}
      <Line points={innerPoints} color="#ffe2a4" transparent opacity={0.28} lineWidth={1.1} />
      <Line points={outerPoints} color="#e7b8ff" transparent opacity={0.22} lineWidth={1.0} />
    </group>
  );
}

function Rig({ focus, explore, reg, reduced }: { focus: string | null; explore: boolean; reg: Reg; reduced: boolean }) {
  const { camera, size, pointer } = useThree();
  const look = useRef(new THREE.Vector3());
  const tp = useRef(new THREE.Vector3());
  const tl = useRef(new THREE.Vector3());
  const keyLight = useRef<THREE.PointLight>(null!);

  useFrame((_, dt) => {
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.6);
    const portrait = size.width / size.height < 0.85;
    if (explore && !focus) {
      tp.current.set(0, portrait ? 15 : 10.8, portrait ? 24.5 : 17.8);
      tl.current.set(0, -0.35, 0);
    } else {
      tp.current.set(0, portrait ? 20 : 14.5, portrait ? 38 : 25.5);
      tl.current.set(0, -0.4, 0);
    }
    if (focus && reg.current[focus]) {
      const p = reg.current[focus]!.position;
      _outVec.set(p.x, 0, p.z).normalize();
      tl.current.copy(p);
      // Frame the focused hero planet cleanly beside the 2-column PlanetPanel with zero sibling ring bleed
      tp.current.copy(p).addScaledVector(_outVec, portrait ? 11.4 : 10.2).add(_upOffset);
    } else if (!reduced) {
      tp.current.x += pointer.x * (explore ? 0.9 : 1.3);
      tp.current.y += pointer.y * (explore ? 0.45 : 0.7);
    }
    camera.position.lerp(tp.current, k);
    look.current.lerp(tl.current, k);
    camera.lookAt(look.current);
    if (keyLight.current) {
      keyLight.current.position.set(camera.position.x + 8, camera.position.y + 6, camera.position.z + 5);
    }
  });
  return <pointLight ref={keyLight} color="#fff3e6" intensity={focus ? 15 : 22} distance={58} decay={1.35} />;
}

function detectSoftwareGl(): boolean {
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2') || cv.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const r = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|software/i.test(r);
  } catch {
    return false;
  }
}

export default function GalaxyScene(p: SceneProps) {
  const reg: Reg = useRef({});
  const soft = useMemo(detectSoftwareGl, []);
  const effQ: 'low' | 'high' = soft ? 'low' : p.quality;
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) {
    return (
      <div className="fallback">
        <div className="fb-core" />
        <div className="fb-grid">
          {SYSTEMS.map((s) => (
            <button
              key={s.id}
              className="fb-planet"
              style={{ ['--c1' as any]: s.colors[1], ['--c2' as any]: s.colors[0] }}
              onClick={() => p.onSelect(s.id)}
            >
              {p.lang === 'fa' ? s.fa : s.en}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <Canvas
      dpr={effQ === 'high' ? [1, 2] : 1}
      camera={{ position: [0, 14.5, 25.5], fov: 44, near: 0.1, far: 450 }}
      gl={{
        alpha: true,
        antialias: effQ === 'high',
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.24,
      }}
      onCreated={({ gl }) => {
        const el = gl.domElement;
        el.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          setContextLost(true);
        });
        el.addEventListener('webglcontextrestored', () => setContextLost(false));
      }}
      onPointerMissed={() => (p.focus ? p.onSelect(p.focus) : p.onSpaceTap())}
    >
      <ambientLight intensity={0.78} color="#c5b4ff" />
      <Stars
        radius={95}
        depth={65}
        count={effQ === 'high' ? 3200 : 1100}
        factor={4.4}
        saturation={0.85}
        fade
        speed={p.reduced ? 0 : 0.45}
      />
      <Sparkles
        count={effQ === 'high' ? 140 : 60}
        scale={[48, 18, 48]}
        size={3.1}
        speed={p.reduced ? 0 : 0.28}
        color="#ffe8c2"
        opacity={0.85}
      />
      <Sparkles
        count={effQ === 'high' ? 90 : 38}
        scale={[42, 14, 42]}
        size={2.6}
        speed={p.reduced ? 0 : 0.22}
        color="#f6a8ff"
        opacity={0.75}
      />
      <SpiralGalaxyBackdrop reduced={p.reduced} quality={effQ} />
      <AstrolabeOrbits reduced={p.reduced} />
      <CentralStar reduced={p.reduced} streak={p.streak} achievements={p.achievements} quality={effQ} />
      {SYSTEMS.map((s, i) => (
        <Planet
          key={s.id}
          ctrl={p.ctrl}
          sys={s}
          idx={i}
          focused={p.focus === s.id}
          anyFocused={Boolean(p.focus)}
          explore={p.explore}
          onSelect={p.onSelect}
          progress={p.progress[s.id] || 0}
          moons={p.moons[s.id] || 0}
          reduced={p.reduced}
          reg={reg}
          quality={effQ}
          label={p.lang === 'fa' ? s.fa : s.en}
          shortLabel={SHORT_EN[s.id] || s.en}
        />
      ))}
      <Ticker ctrl={p.ctrl} />
      <Rig focus={p.focus} explore={p.explore} reg={reg} reduced={p.reduced} />
    </Canvas>
  );
}
