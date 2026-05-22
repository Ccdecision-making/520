import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ElementRef } from 'react';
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
const PHOTO_SOURCE_COUNT = 11;
const PHOTO_INSTANCE_COUNT = 220;
const FRAGMENT_COUNT = 260;
const TAU = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const PHOTO_PATHS = Array.from(
  { length: PHOTO_SOURCE_COUNT },
  (_, index) => `${BASE_URL}photos/${index + 1}.jpg`,
);

const MUSIC_PATH = `${BASE_URL}music/my-only-one.mp3`;
const LETTER_PHOTO_BASE = `${BASE_URL}letter-photos/`;

type LetterPhoto = {
  src: string;
  alt: string;
  caption: string;
};

type MemorySection = {
  date: string;
  title: string;
  body: string[];
  photos: LetterPhoto[];
};

const LETTER_INTRO = [
  '宝贝，520快乐。',
  '这个礼物，是不是来得有一点迟了？怪宝宝没有提前准备好。昨天宝贝不让我辩解，那就在这里让宝宝小小地辩解一下吧。',
  '因为宝宝写代码的能力不太好，所以做这个礼物的时候需要一点帮助。等真正弄好的时候，已经是现在了，所以才没能准时送到宝贝面前。宝贝会原谅宝宝的，对吧？',
  '那就把这封信，当作宝宝和宝贝分开这么久以来，所有想说却没能好好说出口的话吧。',
  '从宝贝离开宝宝的那一天起，宝宝就总觉得心里少了一块。来到江苏上学以后，生活好像也少了一个很重要的信念。宝宝无时无刻不在想你。每次去南京，每次去别的城市玩，每次看到好看的风景、遇到开心或不开心的事情，宝宝第一个想到的都是宝贝。',
  '宝宝想把自己的喜怒哀乐都告诉你，想把生活里大大小小的瞬间都分享给你。',
];

const MEMORY_SECTIONS: MemorySection[] = [
  {
    date: '2024年10月1日',
    title: '那场粉粉的晚霞',
    body: [
      '2024年10月1日，宝宝看到了一场特别好看的晚霞，整片天空都是粉粉的。那一刻宝宝就在想，如果宝贝也在身边就好了。',
    ],
    photos: [
      {
        src: `${LETTER_PHOTO_BASE}2024-10-01.jpg`,
        alt: '2024年10月1日的晚霞',
        caption: '如果宝贝也在身边就好了',
      },
    ],
  },
  {
    date: '2025年2月开始',
    title: '跑起来以后，风也会替我带走难过',
    body: [
      '从2025年2月开始，宝宝开始健身了，到现在已经一年三个月啦。2025年的五一，宝宝和高中同学去了武汉。那段时间宝宝还迷上了跑步，每天都去操场跑。不开心的时候也跑，有一次一口气跑了15公里。每次跑完，心里都会轻松很多，好像那些难过和烦恼，都能暂时被风吹散。',
    ],
    photos: [
      {
        src: `${LETTER_PHOTO_BASE}2025-02.jpg`,
        alt: '2025年2月的照片',
        caption: '开始认真变好的日子',
      },
      {
        src: `${LETTER_PHOTO_BASE}2025-02-2.jpg`,
        alt: '2025年2月的第二张照片',
        caption: '跑过的路，也在想你',
      },
      {
        src: `${LETTER_PHOTO_BASE}2025-02-3.jpg`,
        alt: '2025年2月的第三张照片',
        caption: '夜色和月光',
      },
    ],
  },
  {
    date: '2025年5月31日',
    title: '宿州动物园的一整天',
    body: [
      '2025年5月31日，宝宝和河南的室友去了宿州动物园，玩了一整天，看了好多好多动物。那是宝宝从很小的时候以后，第二次去动物园。',
    ],
    photos: [
      {
        src: `${LETTER_PHOTO_BASE}2025-05-31.jpg`,
        alt: '2025年5月31日宿州动物园',
        caption: '第二次去动物园',
      },
    ],
  },
  {
    date: '2025年6月21日',
    title: '南京、苏州、上海，还有后来那些路',
    body: [
      '2025年6月21日，宝宝又去了南京，是和侄子一起去的。后面几天，还去了苏州和上海。2025年9月，宝宝去了杭州，就是那一次，宝宝在车上看到了特别好看的朝霞。后来还去了灵隐寺，也看到了月食。',
      '2026年过年的时候，宝宝回家，家里人都说我瘦了好多好多。那时候宝宝就觉得，看来健身真的很有效果呢。',
    ],
    photos: [
      {
        src: `${LETTER_PHOTO_BASE}2025-06-21.jpg`,
        alt: '2025年6月21日的第一张照片',
        caption: '又一次出发',
      },
      {
        src: `${LETTER_PHOTO_BASE}2025-06-21-2.jpg`,
        alt: '2025年6月21日的第二张照片',
        caption: '南京的夜色',
      },
      {
        src: `${LETTER_PHOTO_BASE}2025-06-21-3.jpg`,
        alt: '2025年6月21日的第三张照片',
        caption: '路过的风景',
      },
      {
        src: `${LETTER_PHOTO_BASE}2025-06-21-4.jpg`,
        alt: '2025年6月21日的第四张照片',
        caption: '苏州和上海',
      },
      {
        src: `${LETTER_PHOTO_BASE}2025-06-21-5.jpg`,
        alt: '2025年6月21日的第五张照片',
        caption: '后来也想讲给你听',
      },
    ],
  },
];

const LETTER_CLOSING = [
  '再后来，宝贝就回来了。',
  '宝贝，宝宝真的好想你。',
  '宝宝很爱你，真的很爱你。520前一天，你说宝宝不爱你。宝宝当时其实没有办法反驳，可宝宝心里又很清楚，宝宝明明很爱你，真的很爱很爱宝贝。只是宝宝也觉得，宝贝说得好像没有错。因为宝宝没有把这份爱表达好，没有做好，让宝贝不开心了。',
  '宝宝很难过，难过自己没有照顾好宝贝的情绪，难过自己没有成为那个能让宝贝一直安心、一直开心的人。',
  '宝宝真的好想让你每天都开心，不被烦恼困住，不被委屈打扰。宝宝希望宝贝好好的。只要宝贝好好的，宝宝怎样都可以。',
  '所以520那天，其实宝宝心里很怕。怕不知道该说什么，怕不知道我们之间有没有发生什么变化，怕自己不够好，怕宝贝不开心。',
  '幸好，好像没有。',
  '我们一起看了电影，宝宝也离宝贝很近很近。那一刻，宝宝觉得特别幸福。',
  '其实最开始，这里本来应该放宝宝给宝贝弹唱的视频。可是这两天已经给宝贝唱了歌，而且以后也会继续给宝贝唱歌，所以宝宝就把它改成了这封信。想了想，能认真地把心里的话说给宝贝听，好像也很好，对吧？',
  '宝贝，宝宝想和你一直在一起。',
  '只要能和宝贝在一起，宝宝就觉得什么都好了。哪怕生活里还有很多不确定，哪怕未来还有很多路要走，可只要你在，宝宝就会觉得很幸福。',
  '宝宝想一直这样幸福下去。',
  '也想一直爱你，一直陪着你，一直把生活里最好的、最柔软的、最真诚的那一部分，都留给你。',
  '宝贝，520快乐。',
  '迟到的礼物，也是宝宝认真准备的爱。',
  '宝宝真的很爱你。',
];

const CONFIG = {
  colors: {
    heart: '#ff4f86',
    rose: '#ff7aa6',
    gold: '#ffd3a3',
    pearl: '#fff8ef',
    night: '#07050a',
    borders: ['#fffaf0', '#ffe2cc', '#ffd6e4', '#f7cab7', '#fff1dc'],
  },
  counts: {
    dust: 15000,
    photos: PHOTO_INSTANCE_COUNT,
    fragments: FRAGMENT_COUNT,
  },
  heart: {
    width: 19,
    height: 18,
    depth: 8,
  },
};

function easeOutCubic(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

function createRandom(seed: number) {
  let value = seed;
  return () => {
    value += 0x6d2b79f5;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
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

function getHeartVolumePosition(rand = Math.random): Vec3 {
  const t = rand() * TAU;
  const fill = Math.sqrt(rand());
  const point = heartCurve(t);
  const thickness = CONFIG.heart.depth * (0.25 + fill * 0.75);

  return [
    (point.x / 16) * CONFIG.heart.width * fill,
    (point.y / 13) * CONFIG.heart.height * fill - 1.4,
    (rand() - 0.5) * thickness * 2 + Math.sin(t * 2.1) * 1.2,
  ];
}

type HeartRibbonPoint = {
  position: THREE.Vector3;
  swirlPosition: THREE.Vector3;
  band: number;
  delay: number;
};

function getHeartRibbonPoint(index: number, total: number, rand: () => number): HeartRibbonPoint {
  const bandCount = 6;
  const band = index % bandCount;
  const row = Math.floor(index / bandCount);
  const rows = Math.ceil(total / bandCount);
  const u = (row + rand() * 0.42) / rows;
  const ribbonAngle =
    u * TAU * 2.62 +
    band * (TAU / bandCount) +
    Math.sin(u * TAU * 3.2 + band) * 0.26 +
    index * GOLDEN_ANGLE * 0.035;
  const fillWave = (Math.sin(u * TAU * 2.4 + band * 1.7) + 1) / 2;
  const fill = 0.5 + Math.pow(fillWave, 0.75) * 0.48;
  const point = heartCurve(ribbonAngle);
  const depth =
    Math.sin(ribbonAngle * 1.85 + band * 0.7) * CONFIG.heart.depth * (0.3 + fill * 0.55) +
    (rand() - 0.5) * 1.7;
  const position = new THREE.Vector3(
    (point.x / 16) * CONFIG.heart.width * fill + (rand() - 0.5) * 0.82,
    (point.y / 13) * CONFIG.heart.height * fill - 1.35 + (rand() - 0.5) * 0.72,
    depth,
  );
  const orbitRadius = 26 - u * 8 + band * 0.65 + rand() * 3.2;
  const swirlAngle = ribbonAngle + Math.PI * 0.65;
  const swirlPosition = new THREE.Vector3(
    Math.cos(swirlAngle) * orbitRadius,
    MathUtils.lerp(17, -12, u) + Math.sin(ribbonAngle * 1.2) * 2.2,
    Math.sin(swirlAngle) * orbitRadius * 0.62 + Math.cos(u * TAU) * 4,
  );

  return {
    position,
    swirlPosition,
    band,
    delay: Math.min(0.42, u * 0.3 + band * 0.018),
  };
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
  paper.addColorStop(1, '#f0d1bd');
  context.fillStyle = paper;
  context.fillRect(0, 0, width, height);

  const photoX = 56;
  const photoY = 56;
  const photoW = width - 112;
  const photoH = 612;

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
    placeholder.addColorStop(0.52, '#c64c76');
    placeholder.addColorStop(1, '#ffd0a3');
    context.fillStyle = placeholder;
    context.fillRect(photoX, photoY, photoW, photoH);

    context.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let line = -photoH; line < photoW + photoH; line += 42) {
      context.save();
      context.translate(photoX + line, photoY);
      context.rotate(-0.45);
      context.fillRect(0, 0, 7, photoH * 1.8);
      context.restore();
    }

    context.fillStyle = 'rgba(255, 250, 244, 0.92)';
    context.font = '800 54px Arial, sans-serif';
    context.textAlign = 'center';
    context.fillText(`PHOTO ${index + 1}`, width / 2, 338);
  }

  context.strokeStyle = 'rgba(60, 22, 34, 0.16)';
  context.lineWidth = 6;
  context.strokeRect(photoX, photoY, photoW, photoH);

  context.fillStyle = '#421625';
  context.font = '700 34px "Microsoft YaHei", Arial, sans-serif';
  context.textAlign = 'center';
  context.fillText(image ? '我们的瞬间' : path.replace(BASE_URL, ''), width / 2, 748);

  context.fillStyle = 'rgba(66, 22, 37, 0.58)';
  context.font = '24px "Microsoft YaHei", Arial, sans-serif';
  context.fillText('520 memories', width / 2, 802);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function loadImage(path: string) {
  return new Promise<HTMLImageElement | undefined>((resolve) => {
    const image = new Image();
    image.decoding = 'async';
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
    const rand = createRandom(5200520);
    const count = CONFIG.counts.dust;
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const randoms = new Float32Array(count);
    const spherePoints = random.inSphere(new Float32Array(count * 3), { radius: 36 }) as Float32Array;

    for (let index = 0; index < count; index += 1) {
      const offset = index * 3;
      const [tx, ty, tz] = getHeartVolumePosition(rand);
      positions[offset] = spherePoints[offset];
      positions[offset + 1] = spherePoints[offset + 1];
      positions[offset + 2] = spherePoints[offset + 2];
      targetPositions[offset] = tx;
      targetPositions[offset + 1] = ty;
      targetPositions[offset + 2] = tz;
      randoms[index] = rand();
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
      materialRef.current.opacity = 0.18 + progress * 0.56;
    }

    for (let index = 0; index < position.count; index += 1) {
      const offset = index * 3;
      const wobble = Math.sin(time * 1.55 + randoms[index] * 8) * 0.05;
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
        opacity={0.28}
        size={0.12}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

type PhotoLayout = {
  id: number;
  photoIndex: number;
  chaosPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  swirlPos: THREE.Vector3;
  chaosRotation: THREE.Euler;
  rotationSpeed: THREE.Vector3;
  scale: number;
  selectedScale: number;
  delay: number;
  band: number;
  roll: number;
  wobbleOffset: number;
  wobbleSpeed: number;
  borderColor: string;
};

function PhotoCard({
  layout,
  sceneState,
  texture,
  selectedPhotoId,
  onSelect,
  photoGeometry,
  backingGeometry,
}: {
  layout: PhotoLayout;
  sceneState: SceneState;
  texture: THREE.Texture;
  selectedPhotoId: number | null;
  onSelect: (id: number) => void;
  photoGeometry: THREE.PlaneGeometry;
  backingGeometry: THREE.BoxGeometry;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const currentPos = useRef(layout.chaosPos.clone());
  const formProgress = useRef(sceneState === 'FORMED' ? 1 : 0);
  const tempDirection = useMemo(() => new THREE.Vector3(), []);
  const tempTarget = useMemo(() => new THREE.Vector3(), []);
  const tempSwirl = useMemo(() => new THREE.Vector3(), []);
  const isSelected = selectedPhotoId === layout.id;
  const isDimmed = selectedPhotoId !== null && !isSelected;
  const opacity = isDimmed ? 0.24 : 1;

  useFrame(({ clock, camera }, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const isFormed = sceneState === 'FORMED';
    let target = isFormed ? layout.targetPos : layout.chaosPos;
    let targetScale = isDimmed ? layout.scale * 0.64 : layout.scale;
    let damping = isFormed ? 1.05 : 0.58;

    formProgress.current = MathUtils.damp(
      formProgress.current,
      isFormed ? 1 : 0,
      isFormed ? 0.78 : 1.42,
      delta,
    );

    if (isFormed && !isSelected) {
      const progress = MathUtils.clamp(
        (formProgress.current - layout.delay) / Math.max(0.001, 1 - layout.delay),
        0,
        1,
      );
      const eased = easeOutCubic(progress);
      const spiralLift = Math.pow(1 - eased, 2);
      const spin =
        spiralLift * (layout.band % 2 === 0 ? 4.8 : -4.8) +
        Math.sin(clock.elapsedTime * 0.26 + layout.wobbleOffset) * 0.08;
      tempSwirl.copy(layout.swirlPos);
      tempSwirl.applyAxisAngle(new THREE.Vector3(0, 1, 0), spin);
      tempSwirl.y += Math.sin(clock.elapsedTime * 0.9 + layout.wobbleOffset) * 0.45 * (1 - eased);
      tempTarget.copy(tempSwirl).lerp(layout.targetPos, eased);
      target = tempTarget;
      damping = 1.18 + progress * 1.15;
    }

    if (isSelected) {
      camera.getWorldDirection(tempDirection);
      tempTarget.copy(camera.position).addScaledVector(tempDirection, 13);
      group.parent?.worldToLocal(tempTarget);
      target = tempTarget;
      targetScale = layout.selectedScale;
      damping = 4.8;
    }

    currentPos.current.lerp(target, 1 - Math.exp(-damping * delta));
    group.position.copy(currentPos.current);
    group.scale.setScalar(MathUtils.damp(group.scale.x, targetScale, isSelected ? 6 : 3.2, delta));

    if (isSelected || isFormed) {
      group.lookAt(isSelected ? camera.position : new THREE.Vector3(group.position.x * 1.6, group.position.y + 0.4, group.position.z * 1.6));
      if (!isSelected) {
        group.rotateZ(layout.roll + Math.sin(clock.elapsedTime * layout.wobbleSpeed + layout.wobbleOffset) * 0.035);
      }
    } else {
      group.rotation.x += delta * layout.rotationSpeed.x;
      group.rotation.y += delta * layout.rotationSpeed.y;
      group.rotation.z += delta * layout.rotationSpeed.z;
    }
  });

  return (
    <group
      ref={groupRef}
      rotation={layout.chaosRotation}
      renderOrder={isSelected ? 20 : 0}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(layout.id);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = 'zoom-in';
      }}
      onPointerOut={(event) => {
        event.stopPropagation();
        document.body.style.cursor = '';
      }}
    >
      <mesh geometry={backingGeometry} position={[0, -0.02, -0.035]} renderOrder={isSelected ? 19 : 0}>
        <meshStandardMaterial
          color={layout.borderColor}
          roughness={0.82}
          metalness={0}
          transparent
          opacity={opacity}
          depthWrite={!isDimmed}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={photoGeometry} position={[0, 0, 0.018]} renderOrder={isSelected ? 21 : 0}>
        <meshStandardMaterial
          map={texture}
          roughness={0.42}
          metalness={0}
          emissive={CONFIG.colors.pearl}
          emissiveMap={texture}
          emissiveIntensity={isSelected ? 0.62 : 0.28}
          toneMapped={false}
          transparent
          opacity={opacity}
          depthWrite={!isDimmed}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function PhotoOrnaments({
  sceneState,
  selectedPhotoId,
  onSelectPhoto,
}: {
  sceneState: SceneState;
  selectedPhotoId: number | null;
  onSelectPhoto: (id: number) => void;
}) {
  const textures = usePhotoTextures(PHOTO_PATHS);
  const photoGeometry = useMemo(() => new THREE.PlaneGeometry(1.5, 1.9), []);
  const backingGeometry = useMemo(() => new THREE.BoxGeometry(1.58, 1.98, 0.055), []);
  const layouts = useMemo<PhotoLayout[]>(() => {
    const rand = createRandom(316520);

    return new Array(CONFIG.counts.photos).fill(0).map((_, index) => {
      const chaosPos = new THREE.Vector3(
        (rand() - 0.5) * 74,
        (rand() - 0.5) * 54,
        (rand() - 0.5) * 70,
      );
      const heartPoint = getHeartRibbonPoint(index, CONFIG.counts.photos, rand);
      const feature = index % 29 === 0 || index % PHOTO_SOURCE_COUNT === 0;
      const depthBoost = MathUtils.clamp((heartPoint.position.z + CONFIG.heart.depth) / (CONFIG.heart.depth * 2), 0, 1);
      const scale = feature ? 1.85 + rand() * 0.42 : 0.82 + rand() * 0.62 + depthBoost * 0.22;

      return {
        id: index,
        photoIndex: index % PHOTO_SOURCE_COUNT,
        chaosPos,
        targetPos: heartPoint.position,
        swirlPos: heartPoint.swirlPosition,
        chaosRotation: new THREE.Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI),
        rotationSpeed: new THREE.Vector3((rand() - 0.5) * 1.0, (rand() - 0.5) * 1.1, (rand() - 0.5) * 1.0),
        scale,
        selectedScale: 5.45,
        delay: heartPoint.delay,
        band: heartPoint.band,
        roll: Math.sin(index * 1.7) * 0.34,
        wobbleOffset: rand() * 12,
        wobbleSpeed: 0.42 + rand() * 0.55,
        borderColor: CONFIG.colors.borders[index % CONFIG.colors.borders.length],
      };
    });
  }, []);

  useEffect(() => {
    return () => {
      photoGeometry.dispose();
      backingGeometry.dispose();
    };
  }, [photoGeometry, backingGeometry]);

  return (
    <group>
      {layouts.map((layout) => (
        <PhotoCard
          key={layout.id}
          layout={layout}
          sceneState={sceneState}
          texture={textures[layout.photoIndex]}
          selectedPhotoId={selectedPhotoId}
          onSelect={onSelectPhoto}
          photoGeometry={photoGeometry}
          backingGeometry={backingGeometry}
        />
      ))}
    </group>
  );
}

type FragmentLayout = {
  type: 'circle' | 'square' | 'strip';
  chaosPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  swirlPos: THREE.Vector3;
  currentPos: THREE.Vector3;
  rotation: THREE.Euler;
  rotationSpeed: THREE.Vector3;
  scale: THREE.Vector3;
  color: string;
  delay: number;
  band: number;
  wobbleOffset: number;
};

function RomanticFragments({ sceneState }: { sceneState: SceneState }) {
  const groupRef = useRef<THREE.Group>(null);
  const formProgress = useRef(sceneState === 'FORMED' ? 1 : 0);
  const spinAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tempTarget = useMemo(() => new THREE.Vector3(), []);
  const circleGeometry = useMemo(() => new THREE.CircleGeometry(0.42, 28), []);
  const squareGeometry = useMemo(() => new THREE.PlaneGeometry(0.78, 0.78), []);
  const stripGeometry = useMemo(() => new THREE.PlaneGeometry(0.18, 1.52), []);
  const layouts = useMemo<FragmentLayout[]>(() => {
    const rand = createRandom(920520);
    const colors = ['#ff4f86', '#ff7aa6', '#ffb0d2', '#d35cff', '#f6b3ff', '#ffd3a3'];

    return new Array(CONFIG.counts.fragments).fill(0).map((_, index) => {
      const heartPoint = getHeartRibbonPoint(index + 700, CONFIG.counts.fragments, rand);
      const chaosPos = new THREE.Vector3(
        (rand() - 0.5) * 82,
        (rand() - 0.5) * 58,
        (rand() - 0.5) * 76,
      );
      const typePick = rand();
      const type = typePick < 0.34 ? 'circle' : typePick < 0.7 ? 'square' : 'strip';
      const size = 0.42 + rand() * 0.95;

      return {
        type,
        chaosPos,
        targetPos: heartPoint.position.clone().multiplyScalar(1.03),
        swirlPos: heartPoint.swirlPosition.clone().multiplyScalar(1.08),
        currentPos: chaosPos.clone(),
        rotation: new THREE.Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI),
        rotationSpeed: new THREE.Vector3((rand() - 0.5) * 1.8, (rand() - 0.5) * 1.6, (rand() - 0.5) * 2.2),
        scale:
          type === 'strip'
            ? new THREE.Vector3(size * 0.55, size * (1.2 + rand()), 1)
            : new THREE.Vector3(size, size, 1),
        color: colors[index % colors.length],
        delay: Math.min(0.5, heartPoint.delay + rand() * 0.1),
        band: heartPoint.band,
        wobbleOffset: rand() * 20,
      };
    });
  }, []);

  useFrame(({ clock }, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const isFormed = sceneState === 'FORMED';
    formProgress.current = MathUtils.damp(
      formProgress.current,
      isFormed ? 1 : 0,
      isFormed ? 0.72 : 1.55,
      delta,
    );

    group.children.forEach((child, index) => {
      const layout = layouts[index];
      const progress = MathUtils.clamp(
        (formProgress.current - layout.delay) / Math.max(0.001, 1 - layout.delay),
        0,
        1,
      );
      const eased = easeOutCubic(progress);
      const target = isFormed ? layout.targetPos : layout.chaosPos;

      if (isFormed) {
        const spin = Math.pow(1 - eased, 2) * (layout.band % 2 === 0 ? 5.6 : -5.6);
        tempTarget.copy(layout.swirlPos);
        tempTarget.applyAxisAngle(spinAxis, spin);
        tempTarget.y += Math.sin(clock.elapsedTime * 1.1 + layout.wobbleOffset) * 0.5 * (1 - eased);
        tempTarget.lerp(target, eased);
      } else {
        tempTarget.copy(target);
      }

      layout.currentPos.lerp(tempTarget, 1 - Math.exp(-(isFormed ? 1.7 : 0.66) * delta));
      child.position.copy(layout.currentPos);
      child.rotation.x += delta * layout.rotationSpeed.x;
      child.rotation.y += delta * layout.rotationSpeed.y;
      child.rotation.z += delta * layout.rotationSpeed.z;
      child.scale.lerp(layout.scale, 1 - Math.exp(4 * delta));
    });
  });

  useEffect(() => {
    return () => {
      circleGeometry.dispose();
      squareGeometry.dispose();
      stripGeometry.dispose();
    };
  }, [circleGeometry, squareGeometry, stripGeometry]);

  return (
    <group ref={groupRef}>
      {layouts.map((layout, index) => {
        const geometry =
          layout.type === 'circle'
            ? circleGeometry
            : layout.type === 'square'
              ? squareGeometry
              : stripGeometry;

        return (
          <mesh key={index} geometry={geometry} rotation={layout.rotation} scale={layout.scale}>
            <meshBasicMaterial
              color={layout.color}
              transparent
              opacity={layout.type === 'strip' ? 0.78 : 0.9}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function Experience({
  sceneState,
  selectedPhotoId,
  onSelectPhoto,
  onClearSelection,
}: {
  sceneState: SceneState;
  selectedPhotoId: number | null;
  onSelectPhoto: (id: number) => void;
  onClearSelection: () => void;
}) {
  const controlsRef = useRef<ElementRef<typeof OrbitControls>>(null);

  useFrame(() => {
    if (!controlsRef.current || sceneState !== 'FORMED' || selectedPhotoId !== null) return;
    controlsRef.current.setAzimuthalAngle(controlsRef.current.getAzimuthalAngle() + 0.0015);
    controlsRef.current.update();
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom
        minDistance={32}
        maxDistance={86}
        autoRotate={false}
        rotateSpeed={0.45}
        zoomSpeed={0.42}
        minPolarAngle={Math.PI * 0.2}
        maxPolarAngle={Math.PI * 0.78}
      />

      <color attach="background" args={[CONFIG.colors.night]} />
      <fog attach="fog" args={[CONFIG.colors.night, 30, 86]} />
      <Stars radius={100} depth={50} count={5200} factor={4} saturation={0} fade speed={0.85} />
      <Environment preset="night" background={false} />

      <ambientLight intensity={0.62} color="#fff1df" />
      <pointLight position={[24, 24, 26]} intensity={92} color={CONFIG.colors.gold} />
      <pointLight position={[-22, 6, -16]} intensity={72} color={CONFIG.colors.heart} />
      <pointLight position={[0, -14, 18]} intensity={40} color="#fff8ef" />

      <group position={[0, -1.35, 0]}>
        <HeartDust sceneState={sceneState} />
        <RomanticFragments sceneState={sceneState} />
        <Suspense fallback={null}>
          <PhotoOrnaments
            sceneState={sceneState}
            selectedPhotoId={selectedPhotoId}
            onSelectPhoto={onSelectPhoto}
          />
        </Suspense>
        <Sparkles count={680} scale={58} size={7} speed={0.35} opacity={0.45} color={CONFIG.colors.gold} />
      </group>

      <mesh
        visible={false}
        position={[0, 0, -32]}
        onClick={(event) => {
          event.stopPropagation();
          onClearSelection();
        }}
      >
        <planeGeometry args={[240, 180]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      <EffectComposer>
        <Bloom luminanceThreshold={0.55} luminanceSmoothing={0.18} intensity={1.42} radius={0.52} mipmapBlur />
        <Vignette eskil={false} offset={0.18} darkness={1.1} />
      </EffectComposer>
    </>
  );
}

function LetterImage({ photo }: { photo: LetterPhoto }) {
  return (
    <figure className="letter-photo">
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        onError={(event) => {
          event.currentTarget.hidden = true;
          event.currentTarget.parentElement?.classList.add('is-missing');
        }}
      />
    </figure>
  );
}

function FinalLetter({ onClose }: { onClose: () => void }) {
  return (
    <div className="letter-backdrop" role="dialog" aria-modal="true" aria-label="520信件">
      <article className="letter-dialog">
        <button className="modal-close letter-close" type="button" onClick={onClose} aria-label="关闭信件">
          ×
        </button>

        <header className="letter-hero">
          <p>最后的礼物</p>
          <h2>宝贝，520快乐</h2>
          <span>My only one</span>
        </header>

        <section className="letter-card letter-intro">
          {LETTER_INTRO.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>

        <div className="memory-timeline">
          {MEMORY_SECTIONS.map((section) => (
            <section className="memory-section" key={section.date}>
              <div className="memory-copy">
                <span>{section.date}</span>
                <h3>{section.title}</h3>
                {section.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              <div className="memory-photos" aria-label={`${section.date}的照片`}>
                {section.photos.map((photo) => (
                  <LetterImage key={photo.src} photo={photo} />
                ))}
              </div>
            </section>
          ))}
        </div>

        <section className="letter-card letter-ending">
          {LETTER_CLOSING.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
      </article>
    </div>
  );
}

export default function HeartPage() {
  const params = new URLSearchParams(window.location.search);
  const previewFormed = import.meta.env.DEV && params.has('formed');
  const previewLetter = import.meta.env.DEV && params.has('letter');
  const previewSelected =
    import.meta.env.DEV && params.has('selected') ? Number(params.get('selected')) : Number.NaN;
  const initialSelected =
    Number.isInteger(previewSelected) && previewSelected >= 0 && previewSelected < PHOTO_INSTANCE_COUNT
      ? previewSelected
      : null;
  const [sceneState, setSceneState] = useState<SceneState>(previewFormed ? 'FORMED' : 'CHAOS');
  const [selectedPhotoId, setSelectedPhotoId] = useState<number | null>(initialSelected);
  const [entered, setEntered] = useState(previewFormed);
  const [audioReady, setAudioReady] = useState(true);
  const [letterOpen, setLetterOpen] = useState(previewLetter);
  const audioRef = useRef<HTMLAudioElement>(null);
  const selectedSource = selectedPhotoId === null ? null : (selectedPhotoId % PHOTO_SOURCE_COUNT) + 1;

  const playMusic = useCallback(async () => {
    try {
      await audioRef.current?.play();
      setAudioReady(true);
    } catch {
      setAudioReady(false);
    }
  }, []);

  const enterExperience = useCallback(async () => {
    setEntered(true);
    setSelectedPhotoId(null);
    setSceneState('FORMED');
    await playMusic();
  }, [playMusic]);

  const toggleShape = () => {
    setSelectedPhotoId(null);
    setSceneState((current) => (current === 'CHAOS' ? 'FORMED' : 'CHAOS'));
  };

  const openGift = () => {
    setLetterOpen(true);
  };

  const closeGift = () => {
    setLetterOpen(false);
  };

  return (
    <main className={`page-shell ${entered ? 'is-entered' : ''} ${selectedPhotoId !== null ? 'has-selection' : ''}`}>
      <audio ref={audioRef} src={MUSIC_PATH} loop preload="auto" />

      <div className="canvas-layer">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 7.5, 58], fov: 45, near: 0.1, far: 160 }}
          gl={{ toneMapping: THREE.ReinhardToneMapping, antialias: true }}
          onPointerMissed={setSelectedPhotoId.bind(null, null)}
        >
          <Experience
            sceneState={sceneState}
            selectedPhotoId={selectedPhotoId}
            onSelectPhoto={setSelectedPhotoId}
            onClearSelection={() => setSelectedPhotoId(null)}
          />
        </Canvas>
      </div>

      <div className="film-grain" aria-hidden="true" />

      <section className="hero-copy">
        <p className="eyebrow">宝贝520快乐</p>
        <h1>My only one</h1>
      </section>

      {selectedSource !== null && (
        <section className="selected-photo-tools">
          <p>正在查看 PHOTO {selectedSource}</p>
          <button className="ghost-button compact" type="button" onClick={() => setSelectedPhotoId(null)}>
            返回爱心
          </button>
        </section>
      )}

      <section className="control-panel">
        <button className="primary-button" type="button" onClick={enterExperience}>
          {entered ? '音乐播放中' : '进入这颗爱心'}
        </button>
        <button className="ghost-button" type="button" onClick={toggleShape}>
          {sceneState === 'CHAOS' ? '聚成爱心' : '重新散开'}
        </button>
        {sceneState === 'FORMED' && (
          <button className="gift-button" type="button" onClick={openGift}>
            最后的礼物
          </button>
        )}
        {!audioReady && (
          <p className="audio-warning">浏览器拦截了音乐，请再点一次“进入这颗爱心”。</p>
        )}
      </section>

      <p className="footer-note">Based on christmas-tree · Rebuilt as a 520 heart</p>

      {letterOpen && <FinalLetter onClose={closeGift} />}
    </main>
  );
}
