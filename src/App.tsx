import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ElementRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, OrbitControls, Sparkles, Stars } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as random from 'maath/random';
import * as THREE from 'three';
import { MathUtils } from 'three';
import './App.css';

type SceneState = 'CHAOS' | 'FORMED';
type Vec3 = [number, number, number];

const BASE_URL = import.meta.env.BASE_URL;
const PHOTO_COUNT = 20;

const PHOTO_PATHS = Array.from(
  { length: PHOTO_COUNT },
  (_, index) => `${BASE_URL}photos/${index + 1}.jpg`,
);

const MUSIC_PATH = `${BASE_URL}music/my-only-one.mp3`;

const POLAROID_LAYOUT = PHOTO_PATHS.map((path, index) => {
  const t = (index / PHOTO_PATHS.length) * Math.PI * 2 + Math.PI * 0.08;
  const point = heartCurve(t);
  return {
    path,
    x: point.x * 1.9,
    y: -point.y * 1.55,
    startX: Math.sin(index * 1.7) * 52,
    startY: Math.cos(index * 2.1) * 44,
    rotate: Math.sin(index * 1.3) * 18,
    delay: index * 0.04,
  };
});

const CONFIG = {
  colors: {
    heart: '#ff4f86',
    gold: '#ffd3a3',
    pearl: '#fff8ef',
    borders: ['#fffaf0', '#ffe2cc', '#ffd6e4', '#f7cab7', '#fff1dc'],
  },
  counts: {
    dust: 12000,
    photos: 0,
  },
  heart: {
    width: 17,
    height: 18,
    depth: 7,
  },
};

function easeOutCubic(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

function heartCurve(t: number) {
  const sin = Math.sin(t);
  return {
    x: 16 * sin * sin * sin,
    y:
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t),
  };
}

function getHeartPosition(fill = Math.sqrt(Math.random())): Vec3 {
  const t = Math.random() * Math.PI * 2;
  const point = heartCurve(t);
  const side = Math.sin(t * 2.2);
  const depth = side * CONFIG.heart.depth * (0.25 + Math.random() * 0.75);

  return [
    (point.x / 16) * CONFIG.heart.width * fill,
    (point.y / 13) * CONFIG.heart.height * fill - 1.2,
    depth,
  ];
}

function getHeartSurfacePosition(index: number, total: number): Vec3 {
  const t = (index / total) * Math.PI * 2 + Math.PI * 0.08;
  const point = heartCurve(t);
  const depth = Math.sin(t * 2.1) * CONFIG.heart.depth * 0.75;

  return [
    (point.x / 16) * CONFIG.heart.width,
    (point.y / 13) * CONFIG.heart.height - 1.2,
    depth,
  ];
}

function createPolaroidTexture(path: string, index: number, image?: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  const width = 720;
  const height = 900;
  const context = canvas.getContext('2d');

  canvas.width = width;
  canvas.height = height;

  if (!context) {
    return new THREE.CanvasTexture(canvas);
  }

  const paper = context.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, '#fffaf3');
  paper.addColorStop(1, '#f2d5bf');
  context.fillStyle = paper;
  context.fillRect(0, 0, width, height);

  const photoX = 62;
  const photoY = 62;
  const photoW = width - 124;
  const photoH = 590;

  if (image) {
    const imageRatio = image.width / image.height;
    const frameRatio = photoW / photoH;
    let drawW = photoW;
    let drawH = photoH;
    let drawX = photoX;
    let drawY = photoY;

    if (imageRatio > frameRatio) {
      drawH = photoH;
      drawW = photoH * imageRatio;
      drawX = photoX - (drawW - photoW) / 2;
    } else {
      drawW = photoW;
      drawH = photoW / imageRatio;
      drawY = photoY - (drawH - photoH) / 2;
    }

    context.save();
    context.beginPath();
    context.rect(photoX, photoY, photoW, photoH);
    context.clip();
    context.drawImage(image, drawX, drawY, drawW, drawH);
    context.restore();
  } else {
    const placeholder = context.createLinearGradient(photoX, photoY, photoX + photoW, photoY + photoH);
    placeholder.addColorStop(0, '#321020');
    placeholder.addColorStop(0.5, '#c64c76');
    placeholder.addColorStop(1, '#ffd0a3');
    context.fillStyle = placeholder;
    context.fillRect(photoX, photoY, photoW, photoH);

    context.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let line = -photoH; line < photoW + photoH; line += 40) {
      context.save();
      context.translate(photoX + line, photoY);
      context.rotate(-0.45);
      context.fillRect(0, 0, 7, photoH * 1.8);
      context.restore();
    }

    context.fillStyle = 'rgba(255, 250, 244, 0.92)';
    context.font = '800 54px Arial, sans-serif';
    context.textAlign = 'center';
    context.fillText(`PHOTO ${index + 1}`, width / 2, 330);
  }

  context.strokeStyle = 'rgba(60, 22, 34, 0.16)';
  context.lineWidth = 6;
  context.strokeRect(photoX, photoY, photoW, photoH);

  context.fillStyle = '#421625';
  context.font = '700 32px "Microsoft YaHei", Arial, sans-serif';
  context.textAlign = 'center';
  context.fillText(image ? '我们的瞬间' : path.replace(BASE_URL, ''), width / 2, 742);

  context.fillStyle = 'rgba(66, 22, 37, 0.58)';
  context.font = '24px "Microsoft YaHei", Arial, sans-serif';
  context.fillText('520 memories', width / 2, 794);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function loadImage(path: string) {
  return new Promise<HTMLImageElement | undefined>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = path;
  });
}

function usePhotoTextures(paths: string[]) {
  const [textures, setTextures] = useState<THREE.CanvasTexture[]>(() =>
    paths.map((path, index) => createPolaroidTexture(path, index)),
  );

  useEffect(() => {
    let cancelled = false;

    Promise.all(paths.map(loadImage)).then((images) => {
      const nextTextures = paths.map((path, index) =>
        createPolaroidTexture(path, index, images[index]),
      );

      if (cancelled) {
        nextTextures.forEach((texture) => texture.dispose());
        return;
      }

      setTextures((current) => {
        current.forEach((texture) => texture.dispose());
        return nextTextures;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [paths]);

  useEffect(() => {
    return () => {
      textures.forEach((texture) => texture.dispose());
    };
  }, [textures]);

  return textures;
}

function HeartDust({ sceneState }: { sceneState: SceneState }) {
  const materialRef = useRef<THREE.PointsMaterial>(null);
  const startPositionsRef = useRef<Float32Array | null>(null);
  const { positions, targetPositions, randoms } = useMemo(() => {
    const count = CONFIG.counts.dust;
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const randoms = new Float32Array(count);
    const spherePoints = random.inSphere(new Float32Array(count * 3), { radius: 34 }) as Float32Array;

    for (let index = 0; index < count; index += 1) {
      const offset = index * 3;
      const [tx, ty, tz] = getHeartPosition();
      positions[offset] = spherePoints[offset];
      positions[offset + 1] = spherePoints[offset + 1];
      positions[offset + 2] = spherePoints[offset + 2];
      targetPositions[offset] = tx;
      targetPositions[offset + 1] = ty;
      targetPositions[offset + 2] = tz;
      randoms[index] = Math.random();
    }

    return { positions, targetPositions, randoms };
  }, []);

  const geometry = useMemo(() => {
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute('position', new THREE.BufferAttribute(positions.slice(), 3));
    buffer.setAttribute('targetPosition', new THREE.BufferAttribute(targetPositions, 3));
    buffer.setAttribute('randomness', new THREE.BufferAttribute(randoms, 1));
    startPositionsRef.current = positions;
    return buffer;
  }, [positions, targetPositions, randoms]);

  useFrame(({ clock }, delta) => {
    const startPositions = startPositionsRef.current;
    if (!startPositions) return;

    const position = geometry.getAttribute('position') as THREE.BufferAttribute;
    const target = geometry.getAttribute('targetPosition') as THREE.BufferAttribute;
    const time = clock.elapsedTime;
    const targetProgress = sceneState === 'FORMED' ? 1 : 0;
    const progress = MathUtils.damp(
      materialRef.current?.userData.progress ?? 0,
      targetProgress,
      1.35,
      delta,
    );

    if (materialRef.current) {
      materialRef.current.userData.progress = progress;
      materialRef.current.opacity = 0.22 + progress * 0.58;
    }

    for (let index = 0; index < position.count; index += 1) {
      const offset = index * 3;
      const wobble = Math.sin(time * 1.6 + randoms[index] * 8) * 0.05;
      const tx = target.array[offset] as number;
      const ty = (target.array[offset + 1] as number) + wobble;
      const tz = target.array[offset + 2] as number;
      const t = easeOutCubic(progress);

      position.array[offset] = MathUtils.lerp(startPositions[offset], tx, t);
      position.array[offset + 1] = MathUtils.lerp(startPositions[offset + 1], ty, t);
      position.array[offset + 2] = MathUtils.lerp(startPositions[offset + 2], tz, t);
    }

    position.needsUpdate = true;
  });

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        ref={materialRef}
        color={CONFIG.colors.heart}
        transparent
        opacity={0.32}
        size={0.12}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

type PhotoLayout = {
  chaosPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  chaosRotation: THREE.Euler;
  rotationSpeed: THREE.Vector3;
  scale: number;
  roll: number;
  wobbleOffset: number;
  wobbleSpeed: number;
  borderColor: string;
};

function PhotoCard({
  layout,
  sceneState,
  texture,
}: {
  layout: PhotoLayout;
  sceneState: SceneState;
  texture: THREE.Texture;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const currentPos = useRef(layout.chaosPos.clone());

  useFrame(({ clock, camera }, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const isFormed = sceneState === 'FORMED';
    const target = isFormed ? layout.targetPos : layout.chaosPos;
    currentPos.current.lerp(target, delta * (isFormed ? 0.95 : 0.62));
    group.position.copy(currentPos.current);
    group.scale.setScalar(layout.scale);

    if (isFormed) {
      group.lookAt(camera.position);
      group.rotateZ(layout.roll + Math.sin(clock.elapsedTime * layout.wobbleSpeed + layout.wobbleOffset) * 0.035);
    } else {
      group.rotation.x += delta * layout.rotationSpeed.x;
      group.rotation.y += delta * layout.rotationSpeed.y;
      group.rotation.z += delta * layout.rotationSpeed.z;
    }
  });

  return (
    <group ref={groupRef} rotation={layout.chaosRotation}>
      <mesh position={[0, -0.08, -0.018]}>
        <planeGeometry args={[1.42, 1.78]} />
        <meshBasicMaterial color={layout.borderColor} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.08, 0.01]}>
        <planeGeometry args={[1.2, 1.42]} />
        <meshBasicMaterial map={texture} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function PhotoOrnaments({ sceneState }: { sceneState: SceneState }) {
  const textures = usePhotoTextures(PHOTO_PATHS);
  const layouts = useMemo<PhotoLayout[]>(() => {
    return new Array(CONFIG.counts.photos).fill(0).map((_, index) => {
      const chaosPos = new THREE.Vector3(
        (Math.random() - 0.5) * 64,
        (Math.random() - 0.5) * 48,
        (Math.random() - 0.5) * 58,
      );
      const [x, y, z] = getHeartSurfacePosition(index, CONFIG.counts.photos);
      const targetPos = new THREE.Vector3(x, y, z + 14);
      const feature = index % 8 === 0;

      return {
        chaosPos,
        targetPos,
        chaosRotation: new THREE.Euler(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI,
        ),
        rotationSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 1.2,
        ),
        scale: feature ? 4.15 : 2.15 + Math.random() * 0.55,
        roll: Math.sin(index * 1.7) * 0.34,
        wobbleOffset: Math.random() * 12,
        wobbleSpeed: 0.45 + Math.random() * 0.55,
        borderColor: CONFIG.colors.borders[index % CONFIG.colors.borders.length],
      };
    });
  }, []);

  return (
    <group>
      {layouts.map((layout, index) => (
        <PhotoCard
          key={index}
          layout={layout}
          sceneState={sceneState}
          texture={textures[index % textures.length]}
        />
      ))}
    </group>
  );
}

function Experience({ sceneState }: { sceneState: SceneState }) {
  const controlsRef = useRef<ElementRef<typeof OrbitControls>>(null);

  useFrame(() => {
    if (!controlsRef.current || sceneState !== 'FORMED') return;
    controlsRef.current.setAzimuthalAngle(controlsRef.current.getAzimuthalAngle() + 0.0014);
    controlsRef.current.update();
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom
        minDistance={34}
        maxDistance={82}
        autoRotate={false}
        rotateSpeed={0.45}
        minPolarAngle={Math.PI * 0.24}
        maxPolarAngle={Math.PI * 0.74}
      />

      <color attach="background" args={['#07050a']} />
      <fog attach="fog" args={['#07050a', 28, 78]} />
      <Stars radius={96} depth={45} count={4200} factor={4} saturation={0} fade speed={0.85} />
      <Environment preset="night" background={false} />

      <ambientLight intensity={0.62} color="#fff1df" />
      <pointLight position={[24, 24, 26]} intensity={90} color={CONFIG.colors.gold} />
      <pointLight position={[-22, 6, -16]} intensity={70} color={CONFIG.colors.heart} />
      <pointLight position={[0, -14, 18]} intensity={36} color="#fff8ef" />

      <group position={[0, -2, 0]}>
        <HeartDust sceneState={sceneState} />
        <Suspense fallback={null}>
          <PhotoOrnaments sceneState={sceneState} />
        </Suspense>
        <Sparkles count={560} scale={54} size={7} speed={0.35} opacity={0.44} color={CONFIG.colors.gold} />
      </group>

      <EffectComposer>
        <Bloom luminanceThreshold={0.58} luminanceSmoothing={0.18} intensity={1.35} radius={0.5} mipmapBlur />
        <Vignette eskil={false} offset={0.18} darkness={1.05} />
      </EffectComposer>
    </>
  );
}

function MemoryPolaroids({ formed }: { formed: boolean }) {
  return (
    <div className={`memory-polaroids ${formed ? 'is-formed' : ''}`} aria-hidden="true">
      {POLAROID_LAYOUT.map((item, index) => (
        <div
          className="memory-polaroid"
          key={item.path}
          style={
            {
              '--x': `${item.x}vw`,
              '--y': `${item.y}vh`,
              '--sx': `${item.startX}vw`,
              '--sy': `${item.startY}vh`,
              '--r': `${item.rotate}deg`,
              '--delay': `${item.delay}s`,
            } as CSSProperties
          }
        >
          <span className="photo-fallback">PHOTO {index + 1}</span>
          <img
            src={item.path}
            alt=""
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
          />
        </div>
      ))}
    </div>
  );
}

export default function HeartPage() {
  const previewFormed =
    import.meta.env.DEV && new URLSearchParams(window.location.search).has('formed');
  const [sceneState, setSceneState] = useState<SceneState>(previewFormed ? 'FORMED' : 'CHAOS');
  const [entered, setEntered] = useState(false);
  const [audioReady, setAudioReady] = useState(true);
  const audioRef = useRef<HTMLAudioElement>(null);

  const enterExperience = useCallback(async () => {
    setEntered(true);
    setSceneState('FORMED');

    try {
      await audioRef.current?.play();
      setAudioReady(true);
    } catch {
      setAudioReady(false);
    }
  }, []);

  const toggleShape = () => {
    setSceneState((current) => (current === 'CHAOS' ? 'FORMED' : 'CHAOS'));
  };

  return (
    <main className="page-shell">
      <audio ref={audioRef} src={MUSIC_PATH} loop preload="auto" />

      <div className="canvas-layer">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 8, 58], fov: 45, near: 0.1, far: 150 }}
          gl={{ toneMapping: THREE.ReinhardToneMapping, antialias: true }}
        >
          <Experience sceneState={sceneState} />
        </Canvas>
      </div>

      <div className="film-grain" aria-hidden="true" />
      <MemoryPolaroids formed={sceneState === 'FORMED'} />

      <section className="hero-copy">
        <p className="eyebrow">520 PHOTO HEART</p>
        <h1>My only one</h1>
        <p>
          照片会慢慢聚成一颗爱心。把你的照片放进 <code>public/photos</code>，
          它就会变成只属于你们的回忆星河。
        </p>
      </section>

      <section className="control-panel">
        <button className="primary-button" type="button" onClick={enterExperience}>
          {entered ? '音乐播放中' : '进入这颗爱心'}
        </button>
        <button className="ghost-button" type="button" onClick={toggleShape}>
          {sceneState === 'CHAOS' ? '聚成爱心' : '重新散开'}
        </button>
        {!audioReady && (
          <p className="audio-warning">浏览器拦截了音乐，请再点一次“进入这颗爱心”。</p>
        )}
      </section>

      <p className="footer-note">Based on christmas-tree · Rebuilt as a 520 heart</p>
    </main>
  );
}
