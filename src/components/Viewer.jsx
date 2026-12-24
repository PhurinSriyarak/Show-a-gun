import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { gsap } from 'gsap';
import * as THREE from 'three';
import { assemble, modelStore, MM } from '../three/assemble';
import { holdBuild, stanceKey } from '../three/hold';
import { actorFor } from '../three/action';
import { aimSun, fitDistance, makeEnvironment, softenShadow, tuneRenderer } from '../three/studio';
import { gunOf } from '../data/catalog';

const HOME = { az: -0.28, pol: 1.44 };
const HELD = { az: -0.5, pol: 1.48 }; // when the figure is holding the gun
// the figure is best seen from its right, where the face and trigger hand are; so are some guns
const startSide = (held, build) => (held || gunOf(build).thumbFrom === 'right' ? -1 : 1);
gsap.ticker.lagSmoothing(0); // keep camera moves on real time even on slow machines
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const dirOf = (az, pol) => [Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az)];

const place = (root, t) => {
  for (const holder of root.children) {
    const [x, y] = holder.userData.explode;
    holder.position.copy(holder.userData.home);
    holder.position.x += x * t;
    holder.position.y += y * t;
  }
};

const boxAt = (root, t) => {
  place(root, t);
  root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(root);
};

/** The figure posed around the build. It follows a moment later, so dragging parts stays smooth. */
function useHeld(figure, build, models) {
  const [held, setHeld] = useState(null);
  useEffect(() => {
    if (!figure) return undefined;
    const id = setTimeout(() => setHeld(holdBuild(figure, build)), 80);
    return () => clearTimeout(id);
  }, [figure, build, models]);
  return figure ? held : null;
}

function Rig({ ref, build, figure, exploded, movable, onShift, onShiftEnd, onPick, onLabels, onBusy }) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const controls = useRef(null);
  const sun = useRef(null);
  const floor = useRef(null);
  const still = useRef(null); // the figure as posed
  const live = useRef(null); // the same figure on moving bones, once there is something to do
  const actor = useRef(null);
  const motion = useRef({ t: 0, side: startSide(null, build), tween: null, drag: null });
  const models = useSyncExternalStore(modelStore.subscribe, modelStore.version);
  // `models` changes when a .glb finishes loading, which means: build it again
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const root = useMemo(() => assemble(build), [build, models]);
  const held = useHeld(figure, build, models);
  const latest = useRef({});

  useLayoutEffect(() => {
    latest.current = { root, exploded, size, held, build, figure };
    const box = boxAt(root, 0);
    place(root, motion.current.t);
    floor.current.position.y = held ? held.floor : box.min.y - 0.25;
    aimSun(sun.current, held ? { center: held.box.getCenter(new THREE.Vector3()), reach: 11 } : { center: new THREE.Vector3() });
    invalidate();
  }, [root, exploded, size, held, build, figure, invalidate]);

  /** The figure and the gun, ready to move; null for a gun that has no moves, or while the stance is not there yet. */
  const wake = useCallback(() => {
    const { root: r, held: h, build: b, figure: f, exploded: open } = latest.current;
    if (!actor.current && gunOf(b).moves && h && !open && h.key === stanceKey(b)) {
      actor.current = actorFor(f, h, r);
      live.current.add(actor.current.group);
      still.current.visible = false;
    }
    return actor.current;
  }, []);
  // get it ready while nothing is going on, and drop it as soon as the build changes
  useEffect(() => {
    if (!held || exploded) return undefined;
    const id = setTimeout(() => {
      wake();
      invalidate();
    }, 350);
    const [stage, posed] = [live.current, still.current];
    return () => {
      clearTimeout(id);
      if (!actor.current) return;
      stage.remove(actor.current.group);
      actor.current.dispose();
      actor.current = null;
      posed.visible = true;
      onBusy(false);
    };
  }, [root, held, exploded, wake, invalidate, onBusy]);
  useFrame(() => {
    const a = actor.current;
    if (!a?.active) return;
    const was = a.busy;
    a.step(performance.now());
    if (a.busy !== was) onBusy(a.busy);
    if (a.active) invalidate();
  });

  useEffect(() => {
    const env = makeEnvironment(gl);
    scene.environment = env;
    softenShadow(sun.current);
    invalidate();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene, invalidate]);

  const layoutLabels = useCallback(() => {
    const { root: r, size: s } = latest.current;
    r.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    onLabels(
      r.children.map((holder) => {
        const v = new THREE.Box3().setFromObject(holder).getCenter(new THREE.Vector3()).project(camera);
        return { cat: holder.name, x: ((v.x + 1) / 2) * s.width, y: ((1 - v.y) / 2) * s.height };
      }),
    );
  }, [camera, onLabels]);

  /** Glide to a view that frames the whole build. */
  const frame = useCallback(
    ({ az, pol, instant } = {}) => {
      const m = motion.current;
      const { root: r, exploded: open, size: s, held: h } = latest.current;
      const c = controls.current;
      if (!c) return;
      const end = open ? 1 : 0;
      // a tall screen has room for the whole figure
      const box = h && !open ? (s.height > s.width ? h.box : h.view) : boxAt(r, end);
      place(r, m.t);
      const roomy = s.width > 720;
      const goal = open ? { az: 0, pol: Math.PI / 2 - 0.03 } : { az: az ?? c.getAzimuthalAngle(), pol: pol ?? c.getPolarAngle() };
      const center = box.getCenter(new THREE.Vector3());
      const dist = fitDistance(box, dirOf(goal.az, goal.pol), camera, open && roomy ? (1.04 * s.width) / Math.max(s.width - 420, 320) : 1.12);
      // on phones the parts list covers the lower half, so lift the parts above it
      if (open && !roomy) center.y -= dist * Math.tan((camera.fov * Math.PI) / 360) * 0.5;
      const now = {
        az: c.getAzimuthalAngle(), pol: c.getPolarAngle(), dist: camera.position.distanceTo(c.target),
        x: c.target.x, y: c.target.y, z: c.target.z, t: m.t,
      };
      const apply = () => {
        m.t = now.t;
        place(latest.current.root, now.t);
        c.target.set(now.x, now.y, now.z);
        camera.position.set(...dirOf(now.az, now.pol)).multiplyScalar(now.dist).add(c.target);
        camera.lookAt(c.target);
        c.update();
        invalidate();
      };
      m.tween?.kill();
      onLabels(null);
      m.tween = gsap.to(now, {
        az: goal.az, pol: goal.pol, dist, x: center.x, y: center.y, z: center.z, t: end,
        duration: instant || calm() ? 0 : 0.75,
        ease: 'power3.inOut',
        onUpdate: apply,
        onComplete: () => {
          apply();
          m.tween = null;
          if (latest.current.exploded) layoutLabels();
        },
      });
    },
    [camera, invalidate, layoutLabels, onLabels],
  );

  const goHome = useCallback(
    (more) => {
      const { az, pol } = latest.current.held ? HELD : HOME;
      frame({ az: motion.current.side > 0 ? az : Math.PI - az, pol, ...more });
    },
    [frame],
  );

  const wasOpen = useRef(false);
  useEffect(() => {
    const changed = wasOpen.current !== exploded;
    wasOpen.current = exploded;
    if (changed && !exploded) goHome();
    else frame();
  }, [exploded, frame, goHome]);

  // step back when someone picks the gun up, and in again when they leave
  const wasHeld = useRef(false);
  useEffect(() => {
    if (wasHeld.current !== !!held) {
      motion.current.side = startSide(held, latest.current.build);
      goHome();
    }
    wasHeld.current = !!held;
  }, [held, goHome]);

  // keep the build in frame when the stage or the overall length changes
  const first = useRef(true);
  const span = Math.round(useMemo(() => boxAt(root, 0).getSize(new THREE.Vector3()).length() * 4, [root]));
  useEffect(() => {
    if (first.current) goHome({ instant: true });
    else frame({ instant: motion.current.tween === null && latest.current.exploded });
    first.current = false;
  }, [size.width, size.height, span, frame, goHome]);

  // another gun: show it from its best side, once the figure holds it too
  const wasGun = useRef(build.gun);
  const settled = !held || held.build.gun === build.gun;
  useEffect(() => {
    if (wasGun.current === build.gun || !settled) return;
    wasGun.current = build.gun;
    motion.current.side = startSide(latest.current.held, latest.current.build);
    goHome();
  }, [build.gun, settled, goHome]);

  useImperativeHandle(ref, () => ({
    reset() {
      motion.current.side = startSide(latest.current.held, latest.current.build);
      goHome();
    },
    flip() {
      motion.current.side *= -1;
      goHome();
    },
    /** Start one of the gun's moves. 'fire' is told whether the trigger is held. */
    act(move, on = true) {
      const a = on ? wake() : actor.current;
      if (!a) return;
      a[move](on);
      onBusy(a.busy);
      invalidate();
    },
    pan(dx, dy) {
      const c = controls.current;
      const k = camera.position.distanceTo(c.target) * 0.05;
      const move = new THREE.Vector3(dx * k, dy * k, 0).applyQuaternion(camera.quaternion);
      camera.position.add(move);
      c.target.add(move);
      c.update();
      invalidate();
    },
  }));

  /* picking and dragging */
  const catOf = (object) => {
    let o = object;
    while (o && !o.userData.home) o = o.parent;
    return o?.name;
  };
  const down = (e) => {
    const cat = catOf(e.object);
    if (movable !== cat || exploded) return;
    e.stopPropagation();
    controls.current.enabled = false;
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), e.point);
    motion.current.drag = { plane, from: e.point.x, dx: build[cat].dx || 0 };
    const ray = new THREE.Raycaster();
    const hit = new THREE.Vector3();
    const move = (ev) => {
      const r = gl.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2), camera);
      const d = motion.current.drag;
      if (ray.ray.intersectPlane(d.plane, hit)) onShift(cat, Math.round(d.dx + (hit.x - d.from) / MM));
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      controls.current.enabled = true;
      motion.current.drag = null;
      onShiftEnd();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const cursor = (value) => {
    gl.domElement.style.cursor = value;
  };

  return (
    <>
      <directionalLight ref={sun} position={[-2, 9, 5]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]}>
        <orthographicCamera attach="shadow-camera" />
      </directionalLight>
      <directionalLight position={[2, 5, -8]} intensity={1.1} />
      <mesh ref={floor} rotation-x={-Math.PI / 2} receiveShadow visible={!exploded}>
        <planeGeometry args={[80, 80]} />
        <shadowMaterial opacity={0.24} />
      </mesh>
      {/* handlers sit on a stable group: they would be lost each time the build object is swapped */}
      <group
        onPointerDown={down}
        onPointerOver={(e) => cursor(catOf(e.object) === movable ? 'ew-resize' : 'pointer')}
        onPointerOut={() => cursor('')}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta < 5 && catOf(e.object) !== movable) onPick(catOf(e.object));
        }}
      >
        <primitive object={root} />
      </group>
      <group ref={still}>{held && !exploded && <primitive object={held.mesh} />}</group>
      <group ref={live} />
      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping={false}
        enableRotate={!exploded}
        enablePan={!exploded}
        enableZoom={!exploded}
        minDistance={4}
        maxDistance={70}
        maxPolarAngle={Math.PI * (held && !exploded ? 0.52 : 0.62)}
        onStart={() => {
          if (!exploded) motion.current.tween?.kill();
        }}
      />
    </>
  );
}

export default function Viewer({ fallback, ...props }) {
  const [failed] = useState(() => {
    try {
      return !document.createElement('canvas').getContext('webgl2');
    } catch {
      return true;
    }
  });
  if (failed) return <p className="no-gl">{fallback}</p>;
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      shadows={{ type: THREE.VSMShadowMap }}
      camera={{ fov: 20, position: [-6, 3, 22], near: 0.5, far: 160 }}
      onCreated={({ gl }) => tuneRenderer(gl)}
    >
      <Rig {...props} />
    </Canvas>
  );
}
