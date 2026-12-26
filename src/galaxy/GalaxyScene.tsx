import { MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { SYSTEMS, System } from '../data/galaxy';

export interface Ctrl { paused: boolean; speed: number; offset: number; vel: number }
export interface SceneProps {
  ctrl: MutableRefObject<Ctrl>;
  focus: string | null; onSelect: (id: string) => void; reduced: boolean; quality: 'low' | 'high';
  progress: Record<string, number>; moons: Record<string, number>; streak: number; achievements: number; lang: 'fa' | 'en';
}
type Reg = MutableRefObject<Record<string, THREE.Object3D | null>>;

function makeTexture(sys: System, seed: number) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, sys.colors[0]); grad.addColorStop(0.5, sys.colors[1]); grad.addColorStop(1, sys.colors[2]);
  g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
  let s = seed * 9301 + 49297; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  if (sys.kind === 'bands') {
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.08})`; g.fillRect(0, r() * 256, 512, 2 + r() * 14); g.fillStyle = `rgba(10,5,40,${0.05 + r() * 0.1})`; g.fillRect(0, r() * 256, 512, 2 + r() * 10); }
  } else if (sys.kind === 'blobs') {
    for (let i = 0; i < 120; i++) { g.beginPath(); g.fillStyle = `rgba(${r() > 0.5 ? '255,230,250' : '120,60,140'},${0.05 + r() * 0.12})`; g.ellipse(r() * 512, r() * 256, 10 + r() * 50, 5 + r() * 20, r() * 3, 0, 7); g.fill(); }
  } else if (sys.kind === 'grid') {
    g.strokeStyle = 'rgba(160,250,255,0.35)'; g.lineWidth = 1;
    for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(200,255,255,0.8)'; g.fillRect(Math.floor(r() * 16) * 32 - 2, Math.floor(r() * 8) * 32 - 2, 4, 4); }
  } else if (sys.kind === 'neural') {
    const pts = Array.from({ length: 60 }, () => [r() * 512, r() * 256]);
    g.strokeStyle = 'rgba(240,220,255,0.35)';
    pts.forEach((a, i) => pts.slice(i + 1, i + 4).forEach((b) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }));
    pts.forEach((a) => { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(a[0], a[1], 2.2, 0, 7); g.fill(); });
  } else {
    for (let y = 0; y < 256; y += 16) { g.fillStyle = `rgba(60,35,10,${0.15 + r() * 0.2})`; g.fillRect(0, y, 512, 3); for (let x = 0; x < 512; x += 6 + r() * 14) { g.fillStyle = `rgba(${200 + r() * 55},${150 + r() * 60},${90 + r() * 60},${0.25 + r() * 0.3})`; g.fillRect(x, y + 4, 4 + r() * 6, 11); } }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; return tex;
}

function Planet({ ctrl, sys, idx, focused, any, onSelect, progress, moons, reduced, reg, quality, label }: { ctrl: MutableRefObject<Ctrl>; sys: System; idx: number; focused: boolean; any: boolean; onSelect: (id: string) => void; progress: number; moons: number; reduced: boolean; reg: Reg; quality: 'low' | 'high'; label: string }) {
  const group = useRef<THREE.Group>(null!); const mesh = useRef<THREE.Mesh>(null!); const moonGroup = useRef<THREE.Group>(null!);
  const angle = useRef((idx * Math.PI * 2) / SYSTEMS.length + 0.4); const [hover, setHover] = useState(false);
  const tex = useMemo(() => makeTexture(sys, idx + 3), [sys, idx]);
  const seg = quality === 'high' ? 64 : 32;
  useEffect(() => { reg.current[sys.id] = group.current; return () => { reg.current[sys.id] = null; }; }, [sys.id, reg]);
  useEffect(() => { document.body.style.cursor = hover ? 'pointer' : 'auto'; return () => { document.body.style.cursor = 'auto'; }; }, [hover]);
  useFrame((st, dt) => {
    if (!reduced && !focused && !ctrl.current.paused) angle.current += dt * sys.speed * ctrl.current.speed;
    const a = angle.current + ctrl.current.offset; const bob = reduced ? 0 : Math.sin(st.clock.elapsedTime * 0.6 + idx) * 0.25;
    group.current.position.set(Math.cos(a) * sys.radius, bob, Math.sin(a) * sys.radius * 0.78);
    if (!reduced) mesh.current.rotation.y += dt * 0.18;
    const target = focused ? 1.6 : hover ? 1.14 : 1; mesh.current.scale.lerp(new THREE.Vector3(target, target, target), reduced ? 1 : 0.08);
    if (moonGroup.current && !reduced) moonGroup.current.rotation.y += dt * 0.6;
  });
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(sys.glow), emissiveIntensity: 0.12, roughness: 0.65, metalness: 0.1 }), [tex, sys.glow]);
  useEffect(() => { mat.emissiveIntensity = 0.12 + progress * 0.7 + (hover ? 0.15 : 0); }, [mat, progress, hover]);
  const s = sys.size;
  return (
    <group ref={group}>
      <mesh ref={mesh} material={mat} onClick={(e) => { e.stopPropagation(); onSelect(sys.id); }} onPointerOver={(e) => { e.stopPropagation(); setHover(true); }} onPointerOut={() => setHover(false)}>
        <sphereGeometry args={[s, seg, seg]} />
      </mesh>
      <mesh scale={[s * 1.16, s * 1.16, s * 1.16]}><sphereGeometry args={[1, 32, 32]} /><meshBasicMaterial color={sys.glow} transparent opacity={0.16 + progress * 0.2} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      {sys.ring && (
        <group rotation={[Math.PI / 2.6, 0.2, 0]}>
          <mesh><ringGeometry args={[s * 1.45, s * 1.95, 96]} /><meshBasicMaterial color={sys.glow} transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} /></mesh>
          <mesh><ringGeometry args={[s * 2.05, s * 2.2, 96]} /><meshBasicMaterial color="#D7D2E5" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} /></mesh>
        </group>)}
      {moons > 0 && (
        <group ref={moonGroup} rotation={[0.4, 0, 0.2]}>
          {Array.from({ length: moons }, (_, i) => { const a = (i / moons) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * s * 2.6, 0, Math.sin(a) * s * 2.6]}><sphereGeometry args={[0.1, 12, 12]} /><meshBasicMaterial color="#fff3ff" /></mesh>; })}
        </group>)}
      {!focused && <Html center position={[0, s * 1.6 + 0.35, 0]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}><div className={'plabel' + (hover ? ' hot' : '')}>{label}</div></Html>}
      {(focused || hover) && <pointLight color={sys.glow} intensity={focused ? 18 : 8} distance={9} />}
    </group>
  );
}

function CentralStar({ reduced, streak, achievements, quality }: { reduced: boolean; streak: number; achievements: number; quality: 'low' | 'high' }) {
  const core = useRef<THREE.Mesh>(null!); const ringA = useRef<THREE.Mesh>(null!); const ringB = useRef<THREE.Mesh>(null!); const sat = useRef<THREE.Group>(null!);
  useFrame((st, dt) => {
    if (reduced) return;
    core.current.rotation.y += dt * 0.1; ringA.current.rotation.z += dt * 0.15; ringB.current.rotation.z -= dt * 0.1; sat.current.rotation.y += dt * 0.3;
    const p = 1 + Math.sin(st.clock.elapsedTime * 1.2) * 0.03; core.current.scale.set(p, p, p);
  });
  return (
    <group>
      <pointLight color="#d7c6ff" intensity={90} distance={60} decay={1.6} />
      <mesh ref={core}><sphereGeometry args={[1.5, 48, 48]} /><meshBasicMaterial color="#e6d9ff" /></mesh>
      {[1.9, 2.5, 3.4].map((r, i) => <mesh key={r} scale={r}><sphereGeometry args={[1, 32, 32]} /><meshBasicMaterial color={['#B89AFF', '#6D3BE8', '#E7A8DB'][i]} transparent opacity={[0.28, 0.16, 0.07][i]} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>)}
      <mesh ref={ringA} rotation={[1.2, 0.2, 0]}><torusGeometry args={[2.6, 0.015, 8, 120]} /><meshBasicMaterial color="#D7D2E5" transparent opacity={0.7} /></mesh>
      <mesh ref={ringB} rotation={[1.8, -0.4, 0]}><torusGeometry args={[3.1, 0.01, 8, 120]} /><meshBasicMaterial color="#E7A8DB" transparent opacity={0.55} /></mesh>
      <Sparkles count={quality === 'high' ? 60 + Math.min(streak, 30) * 6 : 30 + Math.min(streak, 30) * 2} scale={[7, 5, 7]} size={3} speed={reduced ? 0 : 0.4} color="#E7A8DB" />
      <group ref={sat}>{Array.from({ length: Math.min(achievements, 8) }, (_, i) => { const a = (i / Math.max(1, Math.min(achievements, 8))) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 3.8, 0.2 * Math.sin(i), Math.sin(a) * 3.8]}><octahedronGeometry args={[0.14]} /><meshBasicMaterial color="#fff3b0" /></mesh>; })}</group>
    </group>
  );
}

function Ticker({ ctrl }: { ctrl: MutableRefObject<Ctrl> }) {
  useFrame((_, dt) => { const c = ctrl.current; c.offset += c.vel * dt; c.vel *= Math.exp(-dt * 2.5); if (Math.abs(c.vel) < 0.001) c.vel = 0; });
  return null;
}

function Orbits() {
  return <>{SYSTEMS.map((s) => {
    const pts = Array.from({ length: 129 }, (_, i) => { const a = (i / 128) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * s.radius, 0, Math.sin(a) * s.radius * 0.78); });
    return <Line key={s.id} points={pts} color="#B89AFF" transparent opacity={0.16} lineWidth={1} />;
  })}</>;
}

function Rig({ focus, reg, reduced }: { focus: string | null; reg: Reg; reduced: boolean }) {
  const { camera, size, pointer } = useThree(); const look = useRef(new THREE.Vector3()); const tp = useRef(new THREE.Vector3()); const tl = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.4); const portrait = size.width / size.height < 0.85;
    tp.current.set(0, portrait ? 20 : 11, portrait ? 29 : 22); tl.current.set(0, 0, 0);
    if (focus && reg.current[focus]) {
      const p = reg.current[focus]!.position; const out = new THREE.Vector3(p.x, 0, p.z).normalize();
      tl.current.copy(p); tp.current.copy(p).addScaledVector(out, portrait ? 7.5 : 6).add(new THREE.Vector3(0, 1.6, 0));
    } else if (!reduced) { tp.current.x += pointer.x * 1.8; tp.current.y += pointer.y * 0.9; }
    camera.position.lerp(tp.current, k); look.current.lerp(tl.current, k); camera.lookAt(look.current);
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
  return (
    <Canvas
      dpr={effQ === 'high' ? [1, 2] : 1}
      camera={{ position: [0, 11, 22], fov: 48, near: 0.1, far: 300 }}
      gl={{ alpha: true, antialias: effQ === 'high', powerPreference: 'high-performance' }}
      onPointerMissed={() => p.focus && p.onSelect(p.focus)}
    >
      <ambientLight intensity={0.35} color="#8a78c8" />
      <Stars radius={90} depth={60} count={effQ === 'high' ? 4000 : 900} factor={4} saturation={0.6} fade speed={p.reduced ? 0 : 0.6} />
      <Sparkles count={effQ === 'high' ? 120 : 30} scale={[40, 14, 40]} size={2.2} speed={p.reduced ? 0 : 0.25} color="#D7C6FF" opacity={0.6} />
      <Orbits />
      <CentralStar reduced={p.reduced} streak={p.streak} achievements={p.achievements} quality={effQ} />
      {SYSTEMS.map((s, i) => (
        <Planet
          key={s.id}
          ctrl={p.ctrl}
          sys={s}
          idx={i}
          focused={p.focus === s.id}
          any={!!p.focus}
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
