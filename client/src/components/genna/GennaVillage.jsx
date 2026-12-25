import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { GENNA_GIFTS, GENNA_TREASURES } from './gennaContent.js';

/**
 * The 3D Ethiopian Genna village.
 *
 * Low-poly tukul houses with glowing windows, an ensete (false banana) Genna
 * tree strung with lights, a chibo bonfire, villagers in white netela shawls
 * with green, yellow and red borders, string lights, stars and a moonlight
 * sky. Three gift boxes and four glowing collectibles can be tapped.
 *
 * The scene is loaded on demand by the page. When the visitor prefers reduced
 * motion the scene holds still, and the render loop stops while the tab is
 * hidden or the game is open on top of it.
 */

const GIFT_LOOKS = {
  green: { color: '#1f7a4d', ribbon: '#f2c14e' },
  gold: { color: '#dfa62c', ribbon: '#b3261e' },
  red: { color: '#b3261e', ribbon: '#2f9e44' },
};

const GIFT_SPOTS = {
  green: [-1.5, 0, 2.05],
  gold: [1.55, 0, 2.05],
  red: [0.2, 0, 2.75],
};

const TREASURE_SPOTS = {
  jebena: [-1.9, 0, 1.05],
  dula: [1.92, 0, 1.05],
  mesob: [-1.45, 0, -0.42],
  adey: [1.5, 0, -0.5],
};

const BULB_COLORS = ['#ffd166', '#4ade80', '#f87171', '#fbbf24'];

export function GennaVillage({
  started = false,
  celebrating = false,
  openedGifts = [],
  collected = [],
  onGiftOpen,
  onCollect,
  quality = 'high',
  active = true,
  reducedMotion = false,
}) {
  const low = quality === 'low';

  return (
    <div className="gn3d" role="img" aria-label="3D Ethiopian Genna village at night">
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={low ? [1, 1.25] : [1, 1.75]}
        gl={{ antialias: !low, alpha: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 4, 10], fov: 44, near: 0.1, far: 90 }}
      >
        <Rig reducedMotion={reducedMotion} />

        <ambientLight intensity={0.55} color="#9fb2e8" />
        <directionalLight position={[5, 9, 4]} intensity={0.8} color="#b9c8ff" />

        <Ground />

        <Tukul position={[-3.9, 0, -2.2]} scale={1.05} rotation={0.55} theLight={!low} />
        <Tukul position={[3.85, 0, -2.4]} scale={1.12} rotation={-0.5} theLight={!low} />
        <Tukul position={[-5.7, 0, 0.35]} scale={0.86} rotation={1.0} />
        <Tukul position={[5.6, 0, 0.5]} scale={0.9} rotation={-0.95} />
        <Tukul position={[0.25, 0, -5.4]} scale={1.2} rotation={0} theLight={!low} />

        <GennaTree
          position={[0.25, 0, -2.9]}
          bulbs={low ? 12 : 22}
          started={started}
          reducedMotion={reducedMotion}
        />

        <Bonfire
          position={[0, 0, 0.35]}
          celebrating={celebrating}
          reducedMotion={reducedMotion}
          low={low}
        />

        <Villagers
          celebrating={celebrating}
          started={started}
          reducedMotion={reducedMotion}
        />

        <StringLights low={low} reducedMotion={reducedMotion} />

        <Gifts
          openedGifts={openedGifts}
          started={started}
          onGiftOpen={onGiftOpen}
          reducedMotion={reducedMotion}
        />

        <Treasures
          collected={collected}
          started={started}
          onCollect={onCollect}
          reducedMotion={reducedMotion}
        />

        <Sparkles
          count={low ? 46 : 90}
          scale={[22, 9, 8]}
          position={[0, 7.5, -4]}
          size={low ? 1.5 : 1.9}
          speed={reducedMotion ? 0 : 0.22}
          opacity={0.75}
          color="#fff0bd"
        />
      </Canvas>
    </div>
  );
}

/** Keeps the whole village in view on wide and tall screens, with a slow drift. */
function Rig({ reducedMotion }) {
  const { camera, size } = useThree();
  const target = useMemo(() => new THREE.Vector3(0, 1.35, 0), []);

  useFrame((state) => {
    const aspect = size.width / Math.max(1, size.height);
    const distance = aspect < 0.7 ? 12.6 : aspect < 1.0 ? 11.4 : aspect < 1.35 ? 10.2 : 9.4;
    const drift = reducedMotion || aspect < 0.9 ? 0 : Math.sin(state.clock.elapsedTime * 0.12) * 0.6;
    camera.position.set(drift, distance * 0.4, distance);
    camera.lookAt(target);
  });

  return null;
}

function Ground() {
  const bushes = useMemo(() => {
    const spots = [
      [-3.2, -0.9, 0.55],
      [3.3, -1.1, 0.5],
      [-2.6, 0.9, 0.42],
      [2.75, 1.35, 0.46],
      [-4.7, -0.4, 0.6],
      [4.8, -0.3, 0.56],
      [-0.9, -4.3, 0.6],
      [1.9, -4.1, 0.5],
      [-5.9, -1.8, 0.7],
      [6.1, -1.9, 0.66],
    ];
    return spots.map(([x, z, s], i) => ({ x, z, s, hue: i % 2 ? '#173624' : '#1d4230' }));
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}>
        <circleGeometry args={[26, 40]} />
        <meshStandardMaterial color="#1b2d25" roughness={1} />
      </mesh>
      {/* The village clearing where the bonfire and the game live. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0.4]}>
        <circleGeometry args={[4.6, 36]} />
        <meshStandardMaterial color="#3c4a33" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.02, 2.1]}>
        <circleGeometry args={[1.7, 24]} />
        <meshStandardMaterial color="#4c4a37" roughness={1} />
      </mesh>
      {bushes.map((bush, index) => (
        <mesh key={index} position={[bush.x, 0.18 * bush.s, bush.z]} scale={[bush.s * 1.3, bush.s, bush.s * 1.1]}>
          <sphereGeometry args={[0.5, 9, 7]} />
          <meshStandardMaterial color={bush.hue} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Tukul({ position, scale = 1, rotation = 0, theLight = false }) {
  return (
    <group position={position} scale={scale} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.97, 1.05, 1.24, 20]} />
        <meshStandardMaterial color="#b98a5f" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.98, 0]}>
        <cylinderGeometry args={[1.0, 1.02, 0.1, 20]} />
        <meshStandardMaterial color="#8f2f22" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.86, 0]}>
        <coneGeometry args={[1.48, 1.44, 20]} />
        <meshStandardMaterial color="#6d4c2c" roughness={1} />
      </mesh>
      <mesh position={[0, 2.62, 0]}>
        <coneGeometry args={[0.16, 0.3, 10]} />
        <meshStandardMaterial color="#7d5a36" roughness={1} />
      </mesh>
      {/* Door and its pale lintel */}
      <mesh position={[0, 0.42, 1.01]}>
        <boxGeometry args={[0.42, 0.76, 0.08]} />
        <meshStandardMaterial color="#3b2416" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.82, 1.02]}>
        <boxGeometry args={[0.52, 0.08, 0.1]} />
        <meshStandardMaterial color="#e0b070" roughness={0.8} />
      </mesh>
      {/* Two round windows glowing with firelight */}
      <mesh position={[-0.62, 0.68, 0.78]} rotation={[0, -0.68, 0]}>
        <circleGeometry args={[0.13, 16]} />
        <meshStandardMaterial color="#ffcf7a" emissive="#ffb04a" emissiveIntensity={1.9} />
      </mesh>
      <mesh position={[0.62, 0.68, 0.78]} rotation={[0, 0.68, 0]}>
        <circleGeometry args={[0.13, 16]} />
        <meshStandardMaterial color="#ffcf7a" emissive="#ffb04a" emissiveIntensity={1.9} />
      </mesh>
      {theLight ? (
        <pointLight position={[0, 0.9, 1.5]} intensity={1.0} distance={4.2} color="#ffb45a" />
      ) : null}
    </group>
  );
}

function GennaTree({ position, bulbs, started, reducedMotion }) {
  const bulbsRef = useRef([]);
  const starRef = useRef();

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (starRef.current) {
      starRef.current.rotation.y = reducedMotion ? 0 : t * 0.5;
      if (!reducedMotion) {
        const s = 1 + Math.sin(t * 2.6) * 0.08;
        starRef.current.scale.setScalar(s);
      }
    }
    if (reducedMotion) return;
    bulbsRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.material.emissiveIntensity = started
        ? 1.25 + Math.sin(t * 2.2 + i * 0.9) * 0.85
        : 0.3 + Math.sin(t * 1.4 + i) * 0.12;
    });
  });

  // Broad ensete leaves, the Ethiopian Genna tree.
  const leaves = useMemo(() => {
    const outer = Array.from({ length: 8 }, (_, i) => ({
      angle: (i / 8) * Math.PI * 2 + 0.22,
      y: 1.95 + (i % 2) * 0.14,
      tilt: -0.62 - (i % 3) * 0.12,
      scale: [1.12, 2.7 + (i % 2) * 0.35, 0.2],
      color: i % 2 ? '#1f6b3c' : '#27804a',
      reach: 0.7,
    }));
    const inner = Array.from({ length: 5 }, (_, i) => ({
      angle: (i / 5) * Math.PI * 2 + 0.75,
      y: 2.55 + (i % 2) * 0.1,
      tilt: -0.5,
      scale: [0.86, 2.05, 0.18],
      color: '#2f9153',
      reach: 0.46,
    }));
    return [...outer, ...inner];
  }, []);

  const bulbList = useMemo(
    () =>
      Array.from({ length: bulbs }, (_, i) => {
        const t = i / Math.max(1, bulbs - 1);
        const angle = t * Math.PI * 6.2 + 0.4;
        const radius = 1.0 * (1 - t * 0.7);
        return {
          position: [Math.cos(angle) * radius, 1.32 + t * 1.72, Math.sin(angle) * radius],
          color: BULB_COLORS[i % BULB_COLORS.length],
        };
      }),
    [bulbs],
  );

  return (
    <group position={position}>
      {/* trunk */}
      <mesh position={[0, 0.66, 0]}>
        <cylinderGeometry args={[0.14, 0.24, 1.32, 10]} />
        <meshStandardMaterial color="#6f5236" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.2, 0.23, 0.08, 10]} />
        <meshStandardMaterial color="#8a6a45" roughness={0.9} />
      </mesh>

      {leaves.map((leaf, i) => (
        <group key={i} rotation={[0, leaf.angle, 0]}>
          <mesh position={[leaf.reach, leaf.y, 0]} rotation={[0, 0, leaf.tilt]} scale={leaf.scale}>
            <sphereGeometry args={[0.3, 10, 8]} />
            <meshStandardMaterial color={leaf.color} roughness={0.75} />
          </mesh>
        </group>
      ))}

      {bulbList.map((bulb, i) => (
        <mesh
          key={i}
          position={bulb.position}
          ref={(node) => {
            bulbsRef.current[i] = node;
          }}
        >
          <sphereGeometry args={[0.062, 8, 8]} />
          <meshStandardMaterial color={bulb.color} emissive={bulb.color} emissiveIntensity={1.2} />
        </mesh>
      ))}

      {/* Golden star on top of the Genna tree */}
      <mesh ref={starRef} position={[0, 3.32, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          color="#ffd166"
          emissive="#ffc24a"
          emissiveIntensity={started ? 2.6 : 1.1}
          metalness={0.7}
          roughness={0.2}
        />
      </mesh>
      <pointLight
        position={[0, 3.1, 0]}
        intensity={started ? 2.0 : 0.9}
        distance={7.5}
        color="#ffd166"
      />
    </group>
  );
}

function Bonfire({ position, celebrating, reducedMotion, low }) {
  const flames = useRef([]);
  const lightRef = useRef();
  const stones = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return [Math.cos(a) * 0.56, 0.09, Math.sin(a) * 0.56];
      }),
    [],
  );
  const logs = useMemo(
    () => [
      { rotation: [0, 0.3, Math.PI / 2], y: 0.13 },
      { rotation: [0, 1.2, Math.PI / 2], y: 0.15 },
      { rotation: [0, 2.2, Math.PI / 2], y: 0.12 },
      { rotation: [0, -0.7, Math.PI / 2], y: 0.18 },
    ],
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    flames.current.forEach((mesh, i) => {
      if (!mesh) return;
      const flicker = reducedMotion ? 1 : 0.86 + Math.sin(t * (7 + i * 2.1) + i * 1.7) * 0.17;
      mesh.scale.y = (celebrating ? 1.4 : 1) * flicker;
      if (!reducedMotion) mesh.rotation.y = t * (0.6 + i * 0.35);
    });
    if (lightRef.current) {
      const base = reducedMotion ? 2.3 : 2.2 + Math.sin(t * 11) * 0.35 + Math.sin(t * 23) * 0.15;
      lightRef.current.intensity = base * (celebrating ? 1.4 : 1);
    }
  });

  const flameDefs = [
    { r: 0.34, h: 0.95, y: 0.56, color: '#ff7b1c', emissive: '#ff7b1c' },
    { r: 0.24, h: 0.76, y: 0.74, color: '#ffb02e', emissive: '#ffb02e' },
    { r: 0.14, h: 0.54, y: 0.92, color: '#ffe28a', emissive: '#ffe28a' },
  ];

  return (
    <group position={position}>
      {stones.map((p, i) => (
        <mesh key={i} position={p}>
          <dodecahedronGeometry args={[0.11, 0]} />
          <meshStandardMaterial color="#6c6c66" roughness={0.95} />
        </mesh>
      ))}
      {logs.map((log, i) => (
        <mesh key={i} position={[0, log.y, 0]} rotation={log.rotation}>
          <cylinderGeometry args={[0.07, 0.07, 1.05, 8]} />
          <meshStandardMaterial color="#4b2f1b" roughness={0.95} />
        </mesh>
      ))}
      {flameDefs.map((flame, i) => (
        <mesh
          key={i}
          position={[0, flame.y, 0]}
          ref={(node) => {
            flames.current[i] = node;
          }}
        >
          <coneGeometry args={[flame.r, flame.h, 8]} />
          <meshStandardMaterial color={flame.color} emissive={flame.emissive} emissiveIntensity={2.2} roughness={0.4} />
        </mesh>
      ))}
      <pointLight ref={lightRef} position={[0, 1.0, 0]} intensity={2.2} distance={10} color="#ff9a3c" />
      <Sparkles
        count={low ? 16 : 34}
        scale={[1.4, 2.6, 1.4]}
        position={[0, 1.5, 0]}
        size={low ? 1.8 : 2.4}
        speed={reducedMotion ? 0 : celebrating ? 0.95 : 0.5}
        opacity={0.85}
        color="#ffb347"
      />
    </group>
  );
}

const VILLAGER_SPOTS = [
  { x: -1.28, z: 1.4, phase: 0.2, height: 0.95 },
  { x: 1.3, z: 1.45, phase: 1.7, height: 1.02 },
  { x: -0.82, z: -0.68, phase: 3.1, height: 0.9 },
  { x: 0.88, z: -0.72, phase: 4.4, height: 0.88 },
];

function Villagers({ celebrating, started, reducedMotion }) {
  return (
    <group>
      {VILLAGER_SPOTS.map((spot, index) => (
        <Villager key={index} spot={spot} celebrating={celebrating} started={started} reducedMotion={reducedMotion} />
      ))}
    </group>
  );
}

/** A stylised villager in a white netela with a green, yellow and red border. */
function Villager({ spot, celebrating, started, reducedMotion }) {
  const group = useRef();
  const fireX = 0;
  const fireZ = 0.35;
  const baseRotation = Math.atan2(fireX - spot.x, fireZ - spot.z);

  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    if (reducedMotion) {
      group.current.position.y = 0;
      group.current.rotation.y = baseRotation;
      return;
    }
    const dancing = started && celebrating;
    const amp = dancing ? 0.16 : 0.045;
    const speed = dancing ? 4.4 : 2.0;
    group.current.position.y = Math.abs(Math.sin(t * speed + spot.phase)) * amp;
    group.current.rotation.y = baseRotation + Math.sin(t * (dancing ? 3.2 : 0.9) + spot.phase) * (dancing ? 0.32 : 0.07);
    group.current.rotation.z = Math.sin(t * 1.6 + spot.phase) * (dancing ? 0.06 : 0.025);
  });

  return (
    <group ref={group} position={[spot.x, 0, spot.z]} rotation={[0, baseRotation, 0]} scale={spot.height}>
      {/* netela robe */}
      <mesh position={[0, 0.55, 0]}>
        <coneGeometry args={[0.42, 1.06, 14]} />
        <meshStandardMaterial color="#f3ecd9" roughness={0.85} />
      </mesh>
      {/* shawl over the shoulders */}
      <mesh position={[0, 1.02, 0]}>
        <coneGeometry args={[0.37, 0.34, 14, 1, true]} />
        <meshStandardMaterial color="#fffaf0" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      {/* green, yellow and red border stripes */}
      <mesh position={[0, 0.88, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.31, 0.032, 6, 20]} />
        <meshStandardMaterial color="#2f9e44" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.94, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.295, 0.032, 6, 20]} />
        <meshStandardMaterial color="#f2c14e" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.032, 6, 20]} />
        <meshStandardMaterial color="#cf3a2e" roughness={0.7} />
      </mesh>
      {/* head and hair */}
      <mesh position={[0, 1.32, 0]}>
        <sphereGeometry args={[0.185, 12, 10]} />
        <meshStandardMaterial color="#7a4a2c" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.37, -0.02]} scale={[1.04, 0.82, 1.04]}>
        <sphereGeometry args={[0.185, 12, 10]} />
        <meshStandardMaterial color="#1c1410" roughness={0.9} />
      </mesh>
      {/* arms raised toward the fire */}
      <mesh position={[-0.33, 1.04, 0.14]} rotation={[0.5, 0, -0.75]}>
        <cylinderGeometry args={[0.045, 0.05, 0.46, 6]} />
        <meshStandardMaterial color="#f3ecd9" roughness={0.85} />
      </mesh>
      <mesh position={[0.33, 1.04, 0.14]} rotation={[0.5, 0, 0.75]}>
        <cylinderGeometry args={[0.045, 0.05, 0.46, 6]} />
        <meshStandardMaterial color="#f3ecd9" roughness={0.85} />
      </mesh>
    </group>
  );
}

const POLE_TOPS = [
  [-3.4, 2.5, 1.05],
  [3.4, 2.5, 1.05],
  [-3.25, 2.6, -1.75],
  [3.25, 2.6, -1.75],
];

function StringLights({ low, reducedMotion }) {
  const bulbsRef = useRef([]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    bulbsRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.material.emissiveIntensity = 1.15 + Math.sin(t * 2.6 + i * 1.3) * 0.75;
    });
  });

  const bulbs = useMemo(() => {
    const perString = low ? 8 : 14;
    const strings = [
      [POLE_TOPS[0], POLE_TOPS[1]],
      [POLE_TOPS[2], POLE_TOPS[3]],
    ];
    const list = [];
    strings.forEach(([a, b], s) => {
      for (let i = 1; i < perString; i += 1) {
        const t = i / perString;
        const sag = Math.sin(Math.PI * t) * 0.55;
        list.push({
          position: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag, a[2] + (b[2] - a[2]) * t],
          color: BULB_COLORS[(i + s) % BULB_COLORS.length],
        });
      }
    });
    return list;
  }, [low]);

  return (
    <group>
      {POLE_TOPS.map((p, i) => (
        <mesh key={i} position={[p[0], p[1] / 2, p[2]]}>
          <cylinderGeometry args={[0.04, 0.055, p[1], 6]} />
          <meshStandardMaterial color="#3a2a1c" roughness={0.95} />
        </mesh>
      ))}
      {bulbs.map((bulb, i) => (
        <mesh
          key={i}
          position={bulb.position}
          ref={(node) => {
            bulbsRef.current[i] = node;
          }}
        >
          <sphereGeometry args={[0.058, 8, 8]} />
          <meshStandardMaterial color={bulb.color} emissive={bulb.color} emissiveIntensity={1.2} />
        </mesh>
      ))}
    </group>
  );
}

function Gifts({ openedGifts, started, onGiftOpen, reducedMotion }) {
  return (
    <group>
      {GENNA_GIFTS.map((gift, index) => (
        <GiftBox
          key={gift.id}
          id={gift.id}
          index={index}
          position={GIFT_SPOTS[gift.id]}
          look={GIFT_LOOKS[gift.id]}
          open={openedGifts.includes(gift.id)}
          interactive={started}
          onOpen={onGiftOpen}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
}

function GiftBox({ id, index, position, look, open, interactive, onOpen, reducedMotion }) {
  const group = useRef();
  const lid = useRef();
  const inner = useRef();
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!hovered || typeof document === 'undefined') return undefined;
    const previous = document.body.style.cursor;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = previous;
    };
  }, [hovered]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      if (!open) {
        const bob = reducedMotion ? 0 : Math.sin(t * 1.7 + index * 1.9) * 0.045;
        group.current.position.y = bob;
        if (!reducedMotion) group.current.rotation.y = Math.sin(t * 0.6 + index) * 0.16;
      } else {
        group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, 0, 0.1);
      }
      const targetScale = hovered && !open ? 1.07 : 1;
      const s = THREE.MathUtils.lerp(group.current.scale.x, targetScale, 0.14);
      group.current.scale.setScalar(s);
    }
    if (lid.current) {
      const target = open ? -1.85 : 0;
      lid.current.rotation.x = THREE.MathUtils.lerp(lid.current.rotation.x, target, Math.min(1, delta * 9));
    }
    if (inner.current) {
      const targetY = open ? 0.95 : 0.3;
      inner.current.position.y = THREE.MathUtils.lerp(inner.current.position.y, targetY, 0.1);
      inner.current.scale.setScalar(open ? 0.95 + Math.sin(t * 4) * 0.08 : 0.35);
    }
  });

  const select = (event) => {
    event.stopPropagation();
    if (!interactive || open) return;
    onOpen?.(id);
  };

  return (
    <group
      ref={group}
      position={position}
      onPointerDown={select}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* body */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[0.62, 0.5, 0.62]} />
        <meshStandardMaterial
          color={look.color}
          roughness={0.45}
          metalness={0.15}
          emissive={hovered && !open ? look.color : '#000000'}
          emissiveIntensity={hovered && !open ? 0.3 : 0}
        />
      </mesh>
      {/* ribbons on the body */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[0.13, 0.52, 0.64]} />
        <meshStandardMaterial color={look.ribbon} roughness={0.35} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.25, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.13, 0.52, 0.64]} />
        <meshStandardMaterial color={look.ribbon} roughness={0.35} metalness={0.35} />
      </mesh>
      {/* lid, hinged at its back edge */}
      <group ref={lid} position={[0, 0.53, -0.31]}>
        <mesh position={[0, 0.04, 0.31]}>
          <boxGeometry args={[0.68, 0.1, 0.68]} />
          <meshStandardMaterial color={look.color} roughness={0.4} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.04, 0.31]}>
          <boxGeometry args={[0.14, 0.11, 0.7]} />
          <meshStandardMaterial color={look.ribbon} roughness={0.35} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.04, 0.31]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[0.14, 0.11, 0.7]} />
          <meshStandardMaterial color={look.ribbon} roughness={0.35} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.16, 0.31]}>
          <torusGeometry args={[0.13, 0.045, 8, 20]} />
          <meshStandardMaterial color={look.ribbon} roughness={0.3} metalness={0.4} />
        </mesh>
      </group>
      {/* Light that rises out of an opened gift */}
      <mesh ref={inner} position={[0, 0.3, 0]} scale={0.35}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial color="#ffe28a" emissive="#ffd166" emissiveIntensity={2.4} />
      </mesh>
      {/* Generous invisible target for fingers */}
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.62, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Treasures({ collected, started, onCollect, reducedMotion }) {
  return (
    <group>
      {GENNA_TREASURES.filter((item) => !collected.includes(item.id)).map((item, index) => (
        <Treasure
          key={item.id}
          id={item.id}
          index={index}
          position={TREASURE_SPOTS[item.id]}
          interactive={started}
          onCollect={onCollect}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
}

function Treasure({ id, index, position, interactive, onCollect, reducedMotion }) {
  const group = useRef();
  const halo = useRef();
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!hovered || typeof document === 'undefined') return undefined;
    const previous = document.body.style.cursor;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = previous;
    };
  }, [hovered]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      const targetY = 0.68 + (reducedMotion ? 0 : Math.sin(t * 2 + index * 1.4) * 0.08);
      group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, targetY, 0.1);
      if (!reducedMotion) group.current.rotation.y += Math.min(delta, 0.05) * (hovered ? 2.2 : 0.75);
      const s = THREE.MathUtils.lerp(group.current.scale.x, hovered ? 1.18 : 1, 0.15);
      group.current.scale.setScalar(s);
    }
    if (halo.current && !reducedMotion) {
      halo.current.scale.setScalar(1 + Math.sin(t * 3 + index) * 0.1);
      halo.current.rotation.y = t * 0.4;
    }
  });

  const select = (event) => {
    event.stopPropagation();
    if (!interactive) return;
    onCollect?.(id);
  };

  return (
    <group
      ref={group}
      position={[position[0], 0.68, position[2]]}
      onPointerDown={select}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <TreasureShape kind={id} />
      {/* soft golden halo so the item can be found in the dark */}
      <mesh ref={halo}>
        <sphereGeometry args={[0.44, 12, 12]} />
        <meshBasicMaterial color="#ffd166" transparent opacity={0.13} depthWrite={false} />
      </mesh>
      <pointLight position={[0, 0.1, 0.35]} intensity={hovered ? 1.1 : 0.55} distance={2.4} color="#ffd166" />
      {/* Generous invisible target for fingers */}
      <mesh>
        <sphereGeometry args={[0.62, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function TreasureShape({ kind }) {
  if (kind === 'jebena') {
    return (
      <group>
        <mesh scale={[0.26, 0.32, 0.26]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#3a2a21" roughness={0.6} emissive="#ff9d3c" emissiveIntensity={0.22} />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.06, 0.075, 0.22, 10]} />
          <meshStandardMaterial color="#3a2a21" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.1, 0.085, 0.05, 12]} />
          <meshStandardMaterial color="#c99a5a" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[-0.2, 0.16, 0]} rotation={[0, 0, 0.9]}>
          <coneGeometry args={[0.055, 0.26, 8]} />
          <meshStandardMaterial color="#3a2a21" roughness={0.6} />
        </mesh>
        <mesh position={[0.25, 0.14, 0]}>
          <torusGeometry args={[0.12, 0.028, 6, 16]} />
          <meshStandardMaterial color="#3a2a21" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  if (kind === 'dula') {
    return (
      <group rotation={[0, 0, -0.5]}>
        <mesh>
          <cylinderGeometry args={[0.04, 0.05, 0.95, 8]} />
          <meshStandardMaterial color="#d2a05e" roughness={0.55} emissive="#ffb347" emissiveIntensity={0.18} />
        </mesh>
        <mesh position={[0.12, 0.5, 0]} rotation={[0, 0, -0.85]}>
          <cylinderGeometry args={[0.035, 0.042, 0.36, 8]} />
          <meshStandardMaterial color="#d2a05e" roughness={0.55} />
        </mesh>
        <mesh position={[0, -0.5, 0]}>
          <torusGeometry args={[0.055, 0.02, 6, 12]} />
          <meshStandardMaterial color="#f2c14e" roughness={0.4} metalness={0.4} />
        </mesh>
      </group>
    );
  }

  if (kind === 'mesob') {
    return (
      <group>
        <mesh position={[0, -0.02, 0]}>
          <cylinderGeometry args={[0.3, 0.18, 0.32, 16]} />
          <meshStandardMaterial color="#b07a3c" roughness={0.9} emissive="#ffb347" emissiveIntensity={0.14} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <coneGeometry args={[0.34, 0.22, 16]} />
          <meshStandardMaterial color="#d9a45b" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#f2c14e" roughness={0.4} metalness={0.4} />
        </mesh>
      </group>
    );
  }

  // Adey Abeba, the yellow highland daisy.
  const petals = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0];
  });
  return (
    <group rotation={[Math.PI / 2 - 0.55, 0, 0]}>
      {petals.map((p, i) => (
        <mesh key={i} position={p} scale={[1, 0.55, 0.55]} rotation={[0, 0, (i / 8) * Math.PI * 2]}>
          <sphereGeometry args={[0.09, 8, 6]} />
          <meshStandardMaterial color="#ffd23f" roughness={0.5} emissive="#ffd23f" emissiveIntensity={0.55} />
        </mesh>
      ))}
      <mesh scale={[1, 1, 0.6]}>
        <sphereGeometry args={[0.1, 10, 8]} />
        <meshStandardMaterial color="#e08a1e" roughness={0.5} emissive="#e08a1e" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}
