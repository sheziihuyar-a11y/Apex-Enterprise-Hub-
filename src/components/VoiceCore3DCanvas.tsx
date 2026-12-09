import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type VoiceCoreState = 'idle' | 'connecting' | 'listening' | 'speaking' | 'translating';

interface VoiceCore3DCanvasProps {
  state: VoiceCoreState;
  audioLevel?: number;
  audioLevelRef?: React.RefObject<number>;
  className?: string;
}

// Reusable scratch math objects outside render loop (zero per-frame GC allocations)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scaleVec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _targetLookAt = new THREE.Vector3(0, 1.15, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBrushedMetalBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 112 + Math.floor(((Math.sin(y * 1.9) + Math.cos(y * 0.7)) * 0.5 + 0.5) * 32);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDialRingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);
  ctx.translate(256, 256);

  for (let i = 0; i < 72; i++) {
    const angle = (i / 72) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const innerR = isMajor ? 186 : 198;
    const outerR = 224;
    ctx.strokeStyle = isMajor ? '#E51E26' : 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = isMajor ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
    ctx.lineTo(Math.cos(angle) * outerR, Math.sin(angle) * outerR);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Builds the authentic Apex A-Peak emblem shapes matching ApexLogo.tsx
function createApexChevronGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.58);
  shape.lineTo(0.60, -0.52);
  shape.lineTo(0.29, -0.52);
  shape.lineTo(0, 0.02);
  shape.lineTo(-0.29, -0.52);
  shape.lineTo(-0.60, -0.52);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -0.07);
  geo.computeVertexNormals();
  return geo;
}

function createApexInnerPeakGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.09);
  shape.lineTo(0.22, -0.52);
  shape.lineTo(-0.22, -0.52);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.08);
  geo.computeVertexNormals();
  return geo;
}

const VoiceCore3DCanvasComponent: React.FC<VoiceCore3DCanvasProps> = ({
  state,
  audioLevel = 0,
  audioLevelRef,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(state);
  const fallbackAudioRef = useRef(audioLevel);

  stateRef.current = state;
  fallbackAudioRef.current = audioLevel;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      return;
    }

    const initialW = Math.max(container.clientWidth, 320);
    const initialH = Math.max(container.clientHeight, 160);

    renderer.setSize(initialW, initialH);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'voice-core-canvas');

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0d11);
    scene.fog = new THREE.FogExp2(0x0b0d11, 0.12);

    // Mandatory studio environment map via RoomEnvironment + PMREMGenerator
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, initialW / initialH, 0.1, 40);
    camera.position.set(0, 1.56, 3.92);
    camera.lookAt(_targetLookAt);

    // Strictly Red / White / Light-Black 3-point studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x24272e, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
    keyLight.position.set(3.2, 5.0, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -3.0;
    keyLight.shadow.camera.right = 3.0;
    keyLight.shadow.camera.top = 3.0;
    keyLight.shadow.camera.bottom = -3.0;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xe51e26, 3.4, 9, 2);
    rimLight.position.set(-2.2, 1.8, -1.9);
    scene.add(rimLight);

    const whiteEdgeLight = new THREE.PointLight(0xffffff, 1.6, 9, 2);
    whiteEdgeLight.position.set(2.3, 1.9, -1.7);
    scene.add(whiteEdgeLight);

    // Procedural CanvasTextures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const bumpTex = createBrushedMetalBumpTexture();
    bumpTex.anisotropy = maxAniso;
    const shadowTex = createRadialShadowTexture();
    const dialTex = createDialRingTexture();
    dialTex.anisotropy = maxAniso;

    // Ground floor plane
    const floorGeo = new THREE.PlaneGeometry(40, 40);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d11,
      roughness: 0.96,
      metalness: 0.04,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    // Soft radial contact shadow plane
    const contactGeo = new THREE.PlaneGeometry(3.0, 3.0);
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const contactMesh = new THREE.Mesh(contactGeo, contactMat);
    contactMesh.rotation.x = -Math.PI / 2;
    contactMesh.position.y = 0.018;
    scene.add(contactMesh);

    // Composite architectural sculpture grounded at y=0
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // Materials: Crimson Red, Pure White, Light Black
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x24272d,
      roughness: 0.74,
      metalness: 0.28,
      bumpMap: bumpTex,
      bumpScale: 0.012,
    });
    const apexChevronMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6151d,
      emissive: 0x7a080e,
      emissiveIntensity: 0.25,
      roughness: 0.26,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
    });
    const innerPeakMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.14,
      roughness: 0.18,
      metalness: 0.12,
      clearcoat: 1.0,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0xe51e26,
      roughness: 0.28,
      metalness: 0.72,
      emissive: 0x450508,
      emissiveIntensity: 0.45,
    });
    const gimbalOuterMat = new THREE.MeshPhysicalMaterial({
      color: 0xf2f2f2,
      roughness: 0.18,
      metalness: 0.9,
      anisotropy: 0.8,
      bumpMap: bumpTex,
      bumpScale: 0.006,
    });
    const gimbalInnerMat = new THREE.MeshStandardMaterial({
      color: 0x2d3138,
      roughness: 0.62,
      metalness: 0.42,
    });
    const dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      transparent: true,
      roughness: 0.45,
      metalness: 0.4,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.85,
      emissive: 0xe51e26,
      emissiveIntensity: 0.35,
    });

    // Part 1: Stepped Architectural Pedestal
    const pedestalProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.06, 0.0),
      new THREE.Vector2(1.02, 0.09),
      new THREE.Vector2(0.84, 0.12),
      new THREE.Vector2(0.76, 0.22),
      new THREE.Vector2(0.0, 0.22),
    ];
    const pedestalGeo = new THREE.LatheGeometry(pedestalProfile, 36);
    const pedestalMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestalMesh.castShadow = !isSoftwareGl;
    pedestalMesh.receiveShadow = !isSoftwareGl;
    heroGroup.add(pedestalMesh);

    // Part 2: Pedestal Crimson Collar Trim
    const collarGeo = new THREE.TorusGeometry(0.81, 0.028, 16, 48);
    const collarMesh = new THREE.Mesh(collarGeo, collarMat);
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.y = 0.225;
    heroGroup.add(collarMesh);

    // Part 3: Precision Dial Ring
    const dialGeo = new THREE.RingGeometry(0.62, 0.94, 48);
    const dialMesh = new THREE.Mesh(dialGeo, dialMat);
    dialMesh.rotation.x = -Math.PI / 2;
    dialMesh.position.y = 0.245;
    heroGroup.add(dialMesh);

    // Floating Logo & Acoustic Assembly Pivot
    const coreAssembly = new THREE.Group();
    coreAssembly.position.y = 1.36;
    heroGroup.add(coreAssembly);

    // Part 4: Outer White Gimbal Ring
    const outerRingGeo = new THREE.TorusGeometry(0.92, 0.036, 18, 56);
    const outerRingMesh = new THREE.Mesh(outerRingGeo, gimbalOuterMat);
    outerRingMesh.castShadow = !isSoftwareGl;
    coreAssembly.add(outerRingMesh);

    // Part 5: Secondary Light-Black Telemetry Ring
    const midRingGeo = new THREE.TorusGeometry(0.76, 0.026, 16, 48);
    const midRingMesh = new THREE.Mesh(midRingGeo, gimbalInnerMat);
    midRingMesh.rotation.x = Math.PI / 3;
    midRingMesh.rotation.y = Math.PI / 5;
    coreAssembly.add(midRingMesh);

    // Part 6 & 7: Animated 3D Apex Enterprise Hub A-Peak Logo Mark
    const apexLogoGroup = new THREE.Group();
    const chevronGeo = createApexChevronGeometry();
    const chevronMesh = new THREE.Mesh(chevronGeo, apexChevronMat);
    chevronMesh.castShadow = !isSoftwareGl;
    apexLogoGroup.add(chevronMesh);

    const innerPeakGeo = createApexInnerPeakGeometry();
    const innerPeakMesh = new THREE.Mesh(innerPeakGeo, innerPeakMat);
    innerPeakMesh.castShadow = !isSoftwareGl;
    apexLogoGroup.add(innerPeakMesh);

    // Part 8: Brushed Light-Black Rear Backing Halo behind Logo
    const backingPlateGeo = new THREE.RingGeometry(0.64, 0.72, 48);
    const backingPlateMesh = new THREE.Mesh(backingPlateGeo, gimbalInnerMat);
    backingPlateMesh.position.z = -0.05;
    apexLogoGroup.add(backingPlateMesh);

    coreAssembly.add(apexLogoGroup);

    // Part 9: 24 Instanced Acoustic Resonance Crown Nodes
    const NODE_COUNT = 24;
    const nodeGeo = new THREE.BoxGeometry(0.05, 0.13, 0.05);
    const nodeInstanced = new THREE.InstancedMesh(nodeGeo, nodeMat, NODE_COUNT);
    nodeInstanced.frustumCulled = false;
    coreAssembly.add(nodeInstanced);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const geometries: THREE.BufferGeometry[] = [
      floorGeo,
      contactGeo,
      pedestalGeo,
      collarGeo,
      dialGeo,
      outerRingGeo,
      midRingGeo,
      chevronGeo,
      innerPeakGeo,
      backingPlateGeo,
      nodeGeo,
    ];
    const materials: THREE.Material[] = [
      floorMat,
      contactMat,
      pedestalMat,
      apexChevronMat,
      innerPeakMat,
      collarMat,
      gimbalOuterMat,
      gimbalInnerMat,
      dialMat,
      nodeMat,
    ];
    const textures: THREE.Texture[] = [bumpTex, shadowTex, dialTex, envTarget.texture];

    let smoothedAudio = 0;
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const activeState = stateRef.current;
      const rawLevel = audioLevelRef?.current ?? fallbackAudioRef.current;

      const targetAmp =
        activeState === 'speaking' || activeState === 'listening' || activeState === 'translating'
          ? Math.max(rawLevel, activeState === 'speaking' ? 0.26 : 0.12)
          : activeState === 'connecting'
            ? 0.16
            : 0.04;
      const dampFactor = 1 - Math.exp(-10 * dt);
      smoothedAudio += (targetAmp - smoothedAudio) * dampFactor;

      // Dynamic Crimson Red & Crisp White luminous feedback
      apexChevronMat.emissiveIntensity = 0.25 + smoothedAudio * 0.95;
      innerPeakMat.emissiveIntensity =
        activeState === 'connecting'
          ? 0.36 + Math.sin(elapsed * 5) * 0.2
          : 0.14 + smoothedAudio * 0.55;
      rimLight.intensity = 2.8 + smoothedAudio * 2.2;

      const spinSpeed =
        activeState === 'speaking'
          ? 1.45
          : activeState === 'listening' || activeState === 'translating'
            ? 1.0
            : activeState === 'connecting'
              ? 1.85
              : 0.4;

      // Gentle levitation and animated 3D Apex Logo showcase sweep (stays front-legible)
      coreAssembly.position.y = 1.36 + Math.sin(elapsed * 2.0) * (0.04 + smoothedAudio * 0.045);
      apexLogoGroup.rotation.y = Math.sin(elapsed * (0.85 * spinSpeed + 0.35)) * 0.42;
      apexLogoGroup.rotation.x = Math.cos(elapsed * 1.1) * 0.08;
      const logoScale = 1 + smoothedAudio * 0.24;
      apexLogoGroup.scale.setScalar(logoScale);

      outerRingMesh.rotation.y += dt * 0.5 * spinSpeed;
      outerRingMesh.rotation.x = Math.sin(elapsed * 0.7) * 0.26;
      midRingMesh.rotation.z -= dt * 0.65 * spinSpeed;
      midRingMesh.rotation.y += dt * 0.32 * spinSpeed;
      dialMesh.rotation.z += dt * 0.16;

      // Update InstancedMesh acoustic crown without GC allocations
      for (let i = 0; i < NODE_COUNT; i++) {
        const angle = (i / NODE_COUNT) * Math.PI * 2 + elapsed * 0.28;
        const wave = Math.sin(elapsed * 5.2 + i * 0.85) * 0.5 + 0.5;
        const radius = 1.06 + smoothedAudio * 0.22 * wave;
        _vec3A.set(
          Math.cos(angle) * radius,
          Math.sin(elapsed * 2.4 + i) * 0.04,
          Math.sin(angle) * radius,
        );
        _vec3B.set(Math.cos(angle), 0, Math.sin(angle)).normalize();
        _quat.setFromUnitVectors(_upAxis, _vec3B);
        const hScale = 0.55 + smoothedAudio * (1.05 + wave * 1.25);
        _scaleVec.set(1, hScale, 1);
        _mat4.compose(_vec3A, _quat, _scaleVec);
        nodeInstanced.setMatrixAt(i, _mat4);
      }
      nodeInstanced.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    let lastWidth = initialW;
    let lastHeight = initialH;

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 140);
      if (w === lastWidth && h === lastHeight) return;
      lastWidth = w;
      lastHeight = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };

    const resizeObs =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObs?.observe(container);
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObs?.disconnect();
      window.removeEventListener('resize', handleResize);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className={`w-full h-full ${className}`} />;
};

export const VoiceCore3DCanvas = React.memo(VoiceCore3DCanvasComponent);
export default VoiceCore3DCanvas;
