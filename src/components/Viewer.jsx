import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { gsap } from 'gsap';
import * as THREE from 'three';
import { assemble, modelStore, MM } from '../three/assemble';
import { fitDistance, makeEnvironment, softenShadow, tuneRenderer } from '../three/studio';
import { CATEGORY } from '../data/catalog';

const HOME = { az: -0.28, pol: 1.44 };
gsap.ticker.lagSmoothing(0); // keep camera moves on real time even on slow machines
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const dirOf = (az, pol) => [Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az)];

const place = (root, t) => {
  for (const holder of root.children) {
    const [x, y] = CATEGORY[holder.name].explode;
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

function Rig({ ref, build, exploded, movable, onShift, onShiftEnd, onPick, onLabels }) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const controls = useRef(null);
  const sun = useRef(null);
  const floor = useRef(null);
  const motion = useRef({ t: 0, side: 1, tween: null, drag: null });
  const models = useSyncExternalStore(modelStore.subscribe, modelStore.version);
  // `models` changes when a .glb finishes loading, which means: build it again
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const root = useMemo(() => assemble(build), [build, models]);
  const latest = useRef({});

  useLayoutEffect(() => {
    latest.current = { root, exploded, size };
    place(root, motion.current.t);
    const box = boxAt(root, 0);
    place(root, motion.current.t);
    floor.current.position.y = box.min.y - 0.25;
    invalidate();
  }, [root, exploded, size, invalidate]);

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
      const { root: r, exploded: open, size: s } = latest.current;
      const c = controls.current;
      if (!c) return;
      const end = open ? 1 : 0;
      const box = boxAt(r, end);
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

  const wasOpen = useRef(false);
  useEffect(() => {
    const changed = wasOpen.current !== exploded;
    wasOpen.current = exploded;
    frame(changed && !exploded ? { az: HOME.az * motion.current.side + (motion.current.side < 0 ? Math.PI : 0), pol: HOME.pol } : {});
  }, [exploded, frame]);

  // keep the build in frame when the stage or the overall length changes
  const first = useRef(true);
  const span = Math.round(useMemo(() => boxAt(root, 0).getSize(new THREE.Vector3()).length() * 4, [root]));
  useEffect(() => {
    frame(first.current ? { ...HOME, instant: true } : { instant: motion.current.tween === null && latest.current.exploded });
    first.current = false;
  }, [size.width, size.height, span, frame]);

  useImperativeHandle(ref, () => ({
    reset() {
      motion.current.side = 1;
      frame(HOME);
    },
    flip() {
      const m = motion.current;
      m.side *= -1;
      frame({ az: m.side > 0 ? HOME.az : Math.PI - HOME.az, pol: HOME.pol });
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
        <orthographicCamera attach="shadow-camera" args={[-7, 7, 6, -6, 0.5, 24]} />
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
      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping={false}
        enableRotate={!exploded}
        enablePan={!exploded}
        enableZoom={!exploded}
        minDistance={4}
        maxDistance={70}
        maxPolarAngle={Math.PI * 0.62}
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
