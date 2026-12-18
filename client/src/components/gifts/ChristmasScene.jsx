import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sparkles, ContactShadows } from '@react-three/drei';

/**
 * A 3D Christmas wonderland scene. Renders a procedural tree, four gift boxes,
 * layered snow and a lighting sequence. Calls onGiftClick when a gift is tapped.
 * The render loop stops while the tab is hidden, and motion is reduced when the
 * visitor asks for reduced motion.
 */
export function ChristmasScene({
  name,
  started,
  selectedGift,
  opening,
  onGiftClick,
  onEnter,
  quality = 'high',
  visible = true,
  reducedMotion = false,
}) {
  const mobile = quality === 'low';
  const snowCount = mobile ? 120 : 260;
  const ornamentCount = mobile ? 14 : 28;

  return (
    <div className="xm3d-stage" aria-label="3D Christmas wonderland">
      <Canvas
        shadows={false}
        frameloop={visible ? 'always' : 'never'}
        dpr={mobile ? [1, 1.25] : [1, 1.75]}
        camera={{ position: [0, 2.9, 8.6], fov: mobile ? 52 : 46 }}
        gl={{ antialias: !mobile, alpha: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#060a1f']} />
        <fog attach="fog" args={['#060a1f', 9, 26]} />

        <ambientLight intensity={started ? 0.42 : 0.24} />
        <directionalLight position={[4, 6, 4]} intensity={started ? 0.65 : 0.3} color="#f6e3b4" />

        <LightingSequence started={started} reducedMotion={reducedMotion} />

        <Tree ornamentCount={ornamentCount} started={started} reducedMotion={reducedMotion} />

        <Ground />

        <Gifts
          selectedGift={selectedGift}
          opening={opening}
          onGiftClick={onGiftClick}
          started={started}
          reducedMotion={reducedMotion}
        />

        <Snow count={snowCount} reducedMotion={reducedMotion} />

        <Sparkles
          count={mobile ? 40 : 90}
          scale={[14, 8, 14]}
          size={mobile ? 1.2 : 1.6}
          speed={reducedMotion ? 0 : 0.35}
          opacity={started ? 0.55 : 0.15}
          color="#f6e3b4"
        />

        <ContactShadows
          position={[0, -0.01, 0]}
          opacity={0.45}
          scale={16}
          blur={2.4}
          far={6}
          color="#000000"
        />

        <OrbitControls
          target={[0, 1.85, 0]}
          enablePan={false}
          enableZoom={false}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={Math.PI / 3.2}
          maxPolarAngle={Math.PI / 2.1}
          minAzimuthAngle={-Math.PI / 6}
          maxAzimuthAngle={Math.PI / 6}
          rotateSpeed={0.6}
        />
      </Canvas>

      {!started ? (
        <div className="xm3d-overlay">
          <p className="xm3d-overlay__kicker">A Christmas wish, written for you</p>
          <h2 className="xm3d-overlay__title">Merry Christmas</h2>
          <p className="xm3d-overlay__text">
            Someone prepared a little Christmas magic just for you.
          </p>
        </div>
      ) : (
        <p className="xm3d-hint" aria-hidden="true">
          Tap a gift to open it
        </p>
      )}

      {!started ? (
        <div className="xm-enter">
          <button type="button" className="xm-btn xm-btn--glow" onClick={onEnter}>
            Enter Christmas Wonderland
          </button>
        </div>
      ) : null}

      {started ? (
        <p className="xm3d-greeting" aria-hidden="true">
          Merry Christmas, {name}!
        </p>
      ) : null}
    </div>
  );
}

function LightingSequence({ started, reducedMotion }) {
  const lightsRef = useRef([]);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!started) {
      setProgress(0);
      return undefined;
    }
    if (reducedMotion) {
      setProgress(1);
      return undefined;
    }
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      setProgress(Math.min(1, t / 2.6));
      if (t < 2.6) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [started, reducedMotion]);

  const eased = progress * progress * (3 - 2 * progress);
  const lightIntensity = started ? 0.9 * (0.2 + eased * 0.8) : 0.05;
  const starIntensity = started ? 2.2 * (0.2 + eased * 0.8) : 0.2;

  return (
    <group>
      <pointLight position={[0, 4.05, 0]} intensity={starIntensity} color="#ffd27a" distance={12} />
      <pointLight position={[-1.6, 1.6, 1.2]} intensity={lightIntensity} color="#ff6fae" distance={6} />
      <pointLight position={[1.6, 1.4, -1.0]} intensity={lightIntensity} color="#7ad7ff" distance={6} />
      <pointLight position={[0.2, 0.9, 2.0]} intensity={lightIntensity * 0.8} color="#f6e3b4" distance={5} />
    </group>
  );
}

function Tree({ ornamentCount, started, reducedMotion }) {
  const group = useRef();
  const star = useRef();
  const lightRefs = useRef([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y = reducedMotion ? 0 : Math.sin(t * 0.25) * 0.04;
    }
    if (star.current) {
      const s = reducedMotion ? 1 : 1 + Math.sin(t * 3.2) * 0.08;
      star.current.scale.setScalar(s);
    }
    if (!reducedMotion) {
      lightRefs.current.forEach((mesh, i) => {
        if (!mesh) return;
        const pulse = started ? 1.2 + Math.sin(t * 2 + i * 0.7) * 0.6 : 0.2;
        mesh.material.emissiveIntensity = pulse;
      });
    }
  });

  const layers = useMemo(
    () => [
      { y: 0.6, r: 1.9, h: 1.5 },
      { y: 1.7, r: 1.45, h: 1.35 },
      { y: 2.7, r: 1.0, h: 1.2 },
      { y: 3.55, r: 0.62, h: 0.95 },
    ],
    [],
  );

  const ornaments = useMemo(() => {
    const colors = ['#c1121f', '#e9c46a', '#f4f1de', '#a8dadc', '#ff6fae'];
    return Array.from({ length: ornamentCount }, (_, i) => {
      const angle = (i / ornamentCount) * Math.PI * 2;
      const layer = layers[i % layers.length];
      const radius = layer.r * 0.78;
      const y = layer.y + (i % 2 === 0 ? 0.15 : -0.1);
      return {
        color: colors[i % colors.length],
        position: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      };
    });
  }, [ornamentCount, layers]);

  const lights = useMemo(() => {
    const count = Math.max(5, Math.floor(ornamentCount * 0.9));
    const hues = ['#ffd27a', '#ff9f7a', '#7ad7ff', '#ff6fae'];
    return Array.from({ length: count }, (_, i) => {
      const t = i / count;
      const layer = layers[Math.floor(t * (layers.length - 1))];
      const angle = t * Math.PI * 6;
      const radius = layer.r * (0.55 + 0.2 * Math.sin(t * Math.PI * 3));
      const y = layer.y - 0.2 + t * 0.4;
      return {
        color: hues[i % hues.length],
        position: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      };
    });
  }, [ornamentCount, layers]);

  return (
    <group ref={group} position={[0, -0.2, 0]}>
      {/* trunk */}
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.18, 0.26, 0.9, 12]} />
        <meshStandardMaterial color="#3b2416" roughness={0.9} />
      </mesh>

      {layers.map((l, i) => (
        <mesh key={i} position={[0, l.y, 0]}>
          <coneGeometry args={[l.r, l.h, 24]} />
          <meshStandardMaterial
            color="#0f3d2e"
            roughness={0.7}
            emissive="#0a2a1f"
            emissiveIntensity={started ? 0.15 : 0.05}
          />
        </mesh>
      ))}

      {/* snow dust on branches */}
      {layers.map((l, i) => (
        <mesh key={`snow-${i}`} position={[0, l.y + l.h * 0.35, 0]}>
          <coneGeometry args={[l.r * 0.92, 0.12, 24]} />
          <meshStandardMaterial color="#f4f1de" roughness={0.6} transparent opacity={0.75} />
        </mesh>
      ))}

      {/* ornaments */}
      {ornaments.map((o, i) => (
        <mesh key={i} position={o.position}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial
            color={o.color}
            metalness={0.6}
            roughness={0.25}
            emissive={o.color}
            emissiveIntensity={started ? 0.25 : 0.05}
          />
        </mesh>
      ))}

      {/* string lights */}
      {lights.map((l, i) => (
        <mesh
          key={`light-${i}`}
          position={l.position}
          ref={(node) => {
            lightRefs.current[i] = node;
          }}
        >
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial
            color={l.color}
            emissive={l.color}
            emissiveIntensity={started ? 1.5 : 0.2}
          />
        </mesh>
      ))}

      {/* star */}
      <mesh ref={star} position={[0, 4.05, 0]}>
        <octahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial
          color="#ffd27a"
          emissive="#ffd27a"
          emissiveIntensity={started ? 2.4 : 0.4}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
      <circleGeometry args={[9, 48]} />
      <meshStandardMaterial color="#0d1b3a" roughness={0.9} />
    </mesh>
  );
}

const GIFT_DEFS = [
  { id: 'warm', color: '#c1121f', ribbon: '#e9c46a', position: [-2.4, 0.08, 1.8] },
  { id: 'together', color: '#e9c46a', ribbon: '#c1121f', position: [0, 0.08, 2.5] },
  { id: 'main', color: '#f4f1de', ribbon: '#2a9d8f', position: [2.4, 0.08, 1.8] },
  { id: 'extra', color: '#2a9d8f', ribbon: '#f4f1de', position: [1.3, 0.08, 0.6] },
];

function Gifts({ selectedGift, opening, onGiftClick, started, reducedMotion }) {
  return (
    <group>
      {GIFT_DEFS.map((g) => (
        <GiftBox
          key={g.id}
          def={g}
          selected={selectedGift === g.id}
          opening={selectedGift === g.id && opening}
          onSelect={() => {
            if (selectedGift || !started) return;
            onGiftClick(g.id);
          }}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
}

function GiftBox({ def, selected, opening, onSelect, reducedMotion }) {
  const group = useRef();
  const lid = useRef();
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.style.cursor = hovered ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered]);

  useFrame((state) => {
    if (!group.current) return;
    const target = selected ? new THREE.Vector3(0, 0.85, 2.6) : new THREE.Vector3(...def.position);
    group.current.position.lerp(target, 0.09);
    if (!selected) {
      const bob = reducedMotion
        ? 0
        : Math.sin(state.clock.elapsedTime * 1.6 + def.position[0]) * 0.06;
      group.current.position.y = def.position[1] + bob;
      if (!reducedMotion) {
        group.current.rotation.y += hovered ? 0.02 : 0.005;
      }
    } else {
      group.current.rotation.y = reducedMotion
        ? 0
        : THREE.MathUtils.lerp(group.current.rotation.y, 0, 0.1);
    }
    if (lid.current) {
      const targetRot = opening ? -Math.PI / 2.2 : 0;
      lid.current.rotation.x = THREE.MathUtils.lerp(lid.current.rotation.x, targetRot, 0.12);
    }
  });

  const glow = selected || hovered;

  return (
    <group
      ref={group}
      position={def.position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* body */}
      <mesh>
        <boxGeometry args={[0.9, 0.7, 0.9]} />
        <meshStandardMaterial
          color={def.color}
          roughness={0.35}
          metalness={0.15}
          emissive={glow ? def.color : '#000000'}
          emissiveIntensity={glow ? 0.35 : 0}
        />
      </mesh>
      {/* lid */}
      <group ref={lid} position={[0, 0.35, 0]}>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[0.95, 0.12, 0.95]} />
          <meshStandardMaterial color={def.color} roughness={0.3} metalness={0.2} />
        </mesh>
      </group>
      {/* ribbon vertical */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[0.12, 0.82, 0.92]} />
        <meshStandardMaterial color={def.ribbon} roughness={0.3} metalness={0.4} />
      </mesh>
      {/* ribbon horizontal */}
      <mesh position={[0, 0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.12, 0.82, 0.92]} />
        <meshStandardMaterial color={def.ribbon} roughness={0.3} metalness={0.4} />
      </mesh>
      {/* bow */}
      <mesh position={[0, 0.46, 0]}>
        <torusGeometry args={[0.16, 0.05, 8, 24]} />
        <meshStandardMaterial color={def.ribbon} roughness={0.25} metalness={0.5} />
      </mesh>
    </group>
  );
}

function Snow({ count, reducedMotion }) {
  const points = useRef();
  const positions = useRef(null);
  const speeds = useRef(null);

  useEffect(() => {
    const pos = new Float32Array(count * 3);
    const sp = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 1] = Math.random() * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 18;
      sp[i] = 0.4 + Math.random() * 1.2;
    }
    positions.current = pos;
    speeds.current = sp;
    if (points.current) {
      points.current.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      points.current.geometry.attributes.position.needsUpdate = true;
    }
  }, [count]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    if (!points.current || !positions.current || !speeds.current) return;
    const pos = points.current.geometry.attributes.position.array;
    const step = Math.min(delta, 0.05);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= speeds.current[i] * step;
      pos[i * 3] += Math.sin(state.clock.elapsedTime + i) * 0.002;
      if (pos[i * 3 + 1] < -1) {
        pos[i * 3 + 1] = 11;
        pos[i * 3] = (Math.random() - 0.5) * 18;
      }
    }
    points.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry />
      <pointsMaterial
        color="#f4f1de"
        size={0.07}
        sizeAttenuation
        transparent
        opacity={0.85}
        depthWrite={false}
      />
    </points>
  );
}
