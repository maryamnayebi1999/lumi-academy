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
  onSelect: (id: string) => void;
  reduced: boolean;
  quality: 'low' | 'high';
  progress: Record<string, number>;
  moons: Record<string, number>;
  streak: number;
  achievements: number;
  lang: 'fa' | 'en';
}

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
      <points ref={galaxyRef} geometry={spiralGeo} rotation={[0.16, 0, -0.08]}>
        <pointsMaterial
          size={quality === 'high' ? 0.42 : 0.48}
          map={starSprite}
          vertexColors
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* Deep-space luminous fantasy nebula clouds */}
      <mesh ref={veilA} position={[-10, 4, -22]} rotation={[0.25, 0.15, 0.4]}>
        <planeGeometry args={[42, 42]} />
        <meshBasicMaterial
          map={veilTexA}
          transparent
          opacity={0.42}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={veilB} position={[12, -5, -26]} rotation={[-0.2, -0.18, -0.3]}>
        <planeGeometry args={[48, 48]} />
        <meshBasicMaterial
          map={veilTexB}
          transparent
          opacity={0.38}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function Planet({
  ctrl,
  sys,
  idx,
  focused,
  onSelect,
  progress,
  moons,
  reduced,
  reg,
  quality,
  label,
}: {
  ctrl: MutableRefObject<Ctrl>;
  sys: System;
  idx: number;
  focused: boolean;
  onSelect: (id: string) => void;
  progress: number;
  moons: number;
  reduced: boolean;
  reg: Reg;
  quality: 'low' | 'high';
  label: string;
}) {
  const group = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null!);
  const globe = useRef<THREE.Mesh>(null!);
  const cloudMesh = useRef<THREE.Mesh>(null!);
  const haloBelt = useRef<THREE.Group>(null!);
  const moonGroup = useRef<THREE.Group>(null!);
  const angle = useRef((idx * Math.PI * 2) / SYSTEMS.length + 0.45);
  const [hover, setHover] = useState(false);

  const maps = useMemo(() => makePlanetMaps(sys, idx), [sys, idx]);
  const moonTex = useMemo(() => makeMoonTexture(sys.colors[2]), [sys.colors]);
  const ringTex = useMemo(
    () => (sys.ring ? makeRingTexture(sys.colors[2], sys.glow) : null),
    [sys.ring, sys.colors, sys.glow]
  );
  const s = sys.size;
  const ringGeo = useMemo(() => (sys.ring ? makeRadialRingGeometry(s * 1.32, s * 2.42, 128) : null), [sys.ring, s]);
  const atmoMat = useMemo(
    () => createAtmosphereMaterial(sys.glow, sys.colors[0], 0.84 + progress * 0.25),
    [sys.glow, sys.colors, progress]
  );

  const seg = quality === 'high' ? 56 : 32;
  const tilt = ((idx % 3) - 1) * 0.18 + 0.12;

  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: maps.albedo,
        bumpMap: maps.bump,
        bumpScale: 0.092,
        roughnessMap: maps.roughness,
        emissiveMap: maps.emissive,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.22,
        roughness: 0.86,
        metalness: 0.14,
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
    mat.emissiveIntensity = 0.2 + progress * 0.48 + (hover ? 0.24 : 0);
  }, [mat, progress, hover]);

  useFrame((st, dt) => {
    if (!reduced && !focused && !ctrl.current.paused) {
      angle.current += dt * sys.speed * ctrl.current.speed;
    }
    const a = angle.current + ctrl.current.offset;
    const bob = reduced ? 0 : Math.sin(st.clock.elapsedTime * 0.65 + idx * 1.1) * 0.28;
    group.current.position.set(Math.cos(a) * sys.radius, bob, Math.sin(a) * sys.radius * 0.78);

    if (!reduced) {
      globe.current.rotation.y += dt * 0.18;
      if (cloudMesh.current) cloudMesh.current.rotation.y += dt * 0.24;
      if (haloBelt.current) haloBelt.current.rotation.y -= dt * 0.22;
      if (moonGroup.current) moonGroup.current.rotation.y += dt * 0.55;
    }
    const target = focused ? 1.52 : hover ? 1.14 : 1;
    _scaleVec.set(target, target, target);
    body.current.scale.lerp(_scaleVec, reduced ? 1 : 0.1);
  });

  const crystalArc = !sys.ring && (sys.id === 'biomedical' || sys.id === 'ai' || sys.id === 'programming');

  return (
    <group ref={group}>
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

      {!focused && (
        <Html center position={[0, s * 1.68 + 0.35, 0]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div className={'plabel' + (hover ? ' hot' : '')}>{label}</div>
        </Html>
      )}
      {(focused || hover) && <pointLight color={sys.glow} intensity={focused ? 20 : 10} distance={10} />}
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
      <pointLight color="#f4e6ff" intensity={85} distance={64} decay={1.45} />
      <hemisphereLight args={['#a98cff', '#1a1034', 0.55]} />
      <directionalLight position={[14, 18, 12]} intensity={0.62} color="#ffd8ef" />
      <directionalLight position={[-15, -8, -14]} intensity={0.48} color="#6ce6ff" />

      <mesh ref={core} material={plasmaMat}>
        <sphereGeometry args={[1.4, 48, 48]} />
      </mesh>

      {/* Soft glowing solar flare billboard halo */}
      <sprite scale={[7.2, 7.2, 1]}>
        <spriteMaterial
          map={flareTex}
          color="#d9b8ff"
          transparent
          opacity={0.52}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {[1.72, 2.28, 3.0].map((r, i) => (
        <mesh key={r} scale={r}>
          <sphereGeometry args={[1, 32, 32]} />
          <meshBasicMaterial
            color={['#d7b8ff', '#8b52ff', '#eba8e2'][i]}
            transparent
            opacity={[0.26, 0.14, 0.06][i]}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}

      <mesh ref={ringA} rotation={[1.18, 0.25, 0]}>
        <torusGeometry args={[2.32, 0.016, 10, 120]} />
        <meshBasicMaterial color="#ffe8c8" transparent opacity={0.75} />
      </mesh>
      <mesh ref={ringB} rotation={[1.82, -0.38, 0]}>
        <torusGeometry args={[2.78, 0.012, 10, 120]} />
        <meshBasicMaterial color="#f0a8e0" transparent opacity={0.6} />
      </mesh>

      <Sparkles
        count={quality === 'high' ? 85 + Math.min(streak, 30) * 4 : 36 + Math.min(streak, 30) * 2}
        scale={[7.5, 5.2, 7.5]}
        size={3.2}
        speed={reduced ? 0 : 0.35}
        color="#f6c7ff"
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
  const spokes = useMemo(() => {
    const list: THREE.Vector3[][] = [];
    const count = 16;
    const outerR = 22.8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      list.push([
        new THREE.Vector3(Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4 * 0.78),
        new THREE.Vector3(Math.cos(a) * outerR, 0, Math.sin(a) * outerR * 0.78),
      ]);
    }
    return list;
  }, []);

  const outerDialPoints = useMemo(() => {
    return Array.from({ length: 145 }, (_, i) => {
      const a = (i / 144) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * 22.6, 0, Math.sin(a) * 22.6 * 0.78);
    });
  }, []);

  const innerSanctumPoints = useMemo(() => {
    return Array.from({ length: 97 }, (_, i) => {
      const a = (i / 96) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4 * 0.78);
    });
  }, []);

  return (
    <group>
      {/* 16 Radial Astrolabe Alignment Rays in Sacred Golden Tone */}
      {spokes.map((pts, i) => (
        <Line
          key={'spoke-' + i}
          points={pts}
          color={i % 4 === 0 ? '#ffdf96' : '#c9a8ff'}
          transparent
          opacity={i % 4 === 0 ? 0.42 : 0.18}
          lineWidth={i % 4 === 0 ? 1.5 : 1}
        />
      ))}

      {/* Inner sacred sanctum ring around the core */}
      <Line points={innerSanctumPoints} color="#ffe2a4" transparent opacity={0.52} lineWidth={1.5} />

      {/* Outer celestial astrolabe dial boundary */}
      <Line points={outerDialPoints} color="#f0d28d" transparent opacity={0.46} lineWidth={1.6} />

      {/* Golden Astrolabe concentric orbital rings for each planetary world */}
      {SYSTEMS.map((s, idx) => {
        const pts = Array.from({ length: 129 }, (_, i) => {
          const a = (i / 128) * Math.PI * 2;
          return new THREE.Vector3(Math.cos(a) * s.radius, 0, Math.sin(a) * s.radius * 0.78);
        });
        const isGoldTrack = idx % 2 === 0;
        return (
          <group key={s.id}>
            <Line
              points={pts}
              color={isGoldTrack ? '#fce2a6' : s.glow}
              transparent
              opacity={isGoldTrack ? 0.46 : 0.32}
              lineWidth={1.2}
            />
            {/* Small celestial nodes on cardinal points of the orbit */}
            {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, k) => (
              <mesh
                key={k}
                position={[Math.cos(ang) * s.radius, 0, Math.sin(ang) * s.radius * 0.78]}
              >
                <octahedronGeometry args={[0.075]} />
                <meshBasicMaterial color="#ffe8b5" transparent opacity={0.7} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

function Rig({ focus, reg, reduced }: { focus: string | null; reg: Reg; reduced: boolean }) {
  const { camera, size, pointer } = useThree();
  const look = useRef(new THREE.Vector3());
  const tp = useRef(new THREE.Vector3());
  const tl = useRef(new THREE.Vector3());

  useFrame((_, dt) => {
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.4);
    const portrait = size.width / size.height < 0.85;
    tp.current.set(0, portrait ? 28.5 : 19.5, portrait ? 38.5 : 29.5);
    tl.current.set(0, 0, 0);
    if (focus && reg.current[focus]) {
      const p = reg.current[focus]!.position;
      _outVec.set(p.x, 0, p.z).normalize();
      tl.current.copy(p);
      tp.current.copy(p).addScaledVector(_outVec, portrait ? 7.6 : 6.2).add(_upOffset);
    } else if (!reduced) {
      tp.current.x += pointer.x * 2.0;
      tp.current.y += pointer.y * 1.1;
    }
    camera.position.lerp(tp.current, k);
    look.current.lerp(tl.current, k);
    camera.lookAt(look.current);
  });
  return null;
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
      camera={{ position: [0, 19.5, 29.5], fov: 48, near: 0.1, far: 450 }}
      gl={{
        alpha: true,
        antialias: effQ === 'high',
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
      onCreated={({ gl }) => {
        const el = gl.domElement;
        el.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          setContextLost(true);
        });
        el.addEventListener('webglcontextrestored', () => setContextLost(false));
      }}
      onPointerMissed={() => p.focus && p.onSelect(p.focus)}
    >
      <ambientLight intensity={0.46} color="#a492e8" />
      <Stars
        radius={95}
        depth={65}
        count={effQ === 'high' ? 4200 : 1200}
        factor={4.0}
        saturation={0.75}
        fade
        speed={p.reduced ? 0 : 0.45}
      />
      <Sparkles
        count={effQ === 'high' ? 140 : 48}
        scale={[46, 16, 46]}
        size={2.5}
        speed={p.reduced ? 0 : 0.25}
        color="#e5c8ff"
        opacity={0.72}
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
          onSelect={p.onSelect}
          progress={p.progress[s.id] || 0}
          moons={p.moons[s.id] || 0}
          reduced={p.reduced}
          reg={reg}
          quality={effQ}
          label={p.lang === 'fa' ? s.fa : s.en}
        />
      ))}
      <Ticker ctrl={p.ctrl} />
      <Rig focus={p.focus} reg={reg} reduced={p.reduced} />
    </Canvas>
  );
}
