import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Department, DepartmentId, DepartmentRuntimeState, ZoneStatus } from '../types';

export interface DeptTwinController {
  updateState: (params: {
    runtime: DepartmentRuntimeState[];
    selectedDeptId: DepartmentId | null;
    highlightedDeptIds: DepartmentId[];
    orbActivity: 'idle' | 'thinking' | 'speaking' | 'alert';
  }) => void;
  flyToDepartment: (deptId: DepartmentId | null) => void;
  setVoiceLevel: (level: number) => void;
  resetCamera: () => void;
  dispose: () => void;
}

const STATUS_COLORS: Record<ZoneStatus, number> = {
  healthy: 0x06b6d4,
  degraded: 0xf59e0b,
  critical: 0xef4444,
};

const CHIEF_COLORS: Record<string, number> = {
  cto: 0x06b6d4, // electric cyan
  coo: 0x38bdf8, // sky blue
  cmo: 0x2dd4bf, // teal
  cfo: 0xf59e0b, // amber gold
};

const _vec3 = new THREE.Vector3();
const _color = new THREE.Color();

const DEFAULT_CAM_POS = new THREE.Vector3(0, 26, 40);
const DEFAULT_TARGET = new THREE.Vector3(0, 2.8, 0);

// Ring radius for the 7 department hubs around central HeyBrain AI Core
const RING_RADIUS = 16.5;

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createCoreFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#050a14';
  ctx.fillRect(0, 0, size, size);

  // Subtle radial ambient glow under HeyBrain Core
  const radial = ctx.createRadialGradient(
    size / 2,
    size / 2,
    18,
    size / 2,
    size / 2,
    size * 0.49
  );
  radial.addColorStop(0, 'rgba(6, 182, 212, 0.22)');
  radial.addColorStop(0.32, 'rgba(14, 165, 233, 0.08)');
  radial.addColorStop(0.7, 'rgba(8, 20, 42, 0.04)');
  radial.addColorStop(1, 'rgba(5, 10, 20, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, size, size);

  // Fine precision concentric architectural dial rings
  const cx = size / 2;
  const cy = size / 2;
  [92, 165, 240, 320, 410].forEach((r, idx) => {
    ctx.strokeStyle = idx === 2 ? 'rgba(34, 211, 238, 0.28)' : 'rgba(56, 189, 248, 0.13)';
    ctx.lineWidth = idx === 2 ? 2.5 : 1.2;
    if (idx === 1 || idx === 3) ctx.setLineDash([7, 9]);
    else ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // 7 crisp radial spokes aligning with the 7 department hubs
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 92, cy + Math.sin(angle) * 92);
    ctx.lineTo(cx + Math.cos(angle) * 410, cy + Math.sin(angle) * 410);
    ctx.stroke();
  }

  // Subtle compass tick marks around outer ring
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2;
    const inner = i % 5 === 0 ? 396 : 403;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 410, cy + Math.sin(a) * 410);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    8,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.2)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

interface DeptVisual {
  id: DepartmentId;
  group: THREE.Group;
  position: THREE.Vector3;
  beaconMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshBasicMaterial;
  pulseRing: THREE.Mesh;
  pulseMat: THREE.MeshBasicMaterial;
  agentOrbitGroup: THREE.Group;
  ringMesh: THREE.Mesh;
  accentLight: THREE.PointLight;
  status: ZoneStatus;
  highlighted: boolean;
  baseColor: number;
  labelHeight: number;
}

interface NeuralLinkVisual {
  curve: THREE.CatmullRomCurve3;
  tubeMat: THREE.MeshStandardMaterial;
  packets: THREE.Mesh[];
  packetMat: THREE.MeshBasicMaterial;
  phaseOffsets: number[];
  fromDept?: DepartmentId;
  toDept: DepartmentId;
  isCoreSpoke: boolean;
  status: ZoneStatus;
}

export function createDeptTwin(params: {
  container: HTMLElement;
  departments: Department[];
  initialRuntime: DepartmentRuntimeState[];
  onDepartmentSelect: (deptId: DepartmentId) => void;
  onCoreSelect: () => void;
  onLabelPositions?: (
    positions: Array<{ id: string; x: number; y: number; visible: boolean }>
  ) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}): DeptTwinController {
  const {
    container,
    departments,
    initialRuntime,
    onDepartmentSelect,
    onCoreSelect,
    onLabelPositions,
    onContextLost,
    onContextRestored,
  } = params;

  const isSoftwareGl = detectSoftwareGl();
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050a14);
  scene.fog = new THREE.FogExp2(0x050a14, 0.012);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 220);
  camera.position.copy(DEFAULT_CAM_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(DEFAULT_TARGET);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minPolarAngle = Math.PI * 0.12;
  controls.minDistance = 11;
  controls.maxDistance = 72;
  controls.update();

  // Balanced studio 3-point lighting rig
  scene.add(new THREE.HemisphereLight(0x38bdf8, 0x060b18, 0.95));

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.4);
  keyLight.position.set(22, 36, 22);
  keyLight.castShadow = !isSoftwareGl;
  if (keyLight.castShadow) {
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -30;
    keyLight.shadow.camera.right = 30;
    keyLight.shadow.camera.top = 30;
    keyLight.shadow.camera.bottom = -30;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x06b6d4, 0.9);
  rimLight.position.set(-28, 18, -26);
  scene.add(rimLight);

  const disposables: Array<{ dispose: () => void }> = [envTexture];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Holographic floor platform with 7 radial spokes
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const floorTex = track(createCoreFloorTexture(maxAniso));
  const shadowTex = track(createSoftShadowTexture());

  const floorGeo = track(new THREE.CircleGeometry(58, 72));
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle ambient neural starfield dust
  const dustCount = 320;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const a = seededRand(i * 2.3) * Math.PI * 2;
    const r = 7 + seededRand(i * 4.7) * 38;
    dustPos[i * 3] = Math.cos(a) * r;
    dustPos[i * 3 + 1] = 1.5 + seededRand(i * 7.1) * 20;
    dustPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = track(
    new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.18,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // Shared materials for composite architectural hubs
  const plinthMat = track(
    new THREE.MeshStandardMaterial({ color: 0x162235, roughness: 0.38, metalness: 0.72 })
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0c1626, roughness: 0.26, metalness: 0.88 })
  );
  const brushedTrimMat = track(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.2, metalness: 0.94 })
  );
  const shadowGeo = track(new THREE.PlaneGeometry(6.8, 6.8));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );

  // ---------------- Central HeyBrain Core & CEO Orchestrator ----------------
  const coreBaseGroup = new THREE.Group();
  scene.add(coreBaseGroup);

  const coreShadow = new THREE.Mesh(shadowGeo, shadowMat);
  coreShadow.rotation.x = -Math.PI / 2;
  coreShadow.position.y = 0.02;
  coreShadow.scale.setScalar(1.9);
  coreBaseGroup.add(coreShadow);

  const corePlinth = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.8, 4.4, 0.55, 14)),
    plinthMat
  );
  corePlinth.position.y = 0.275;
  corePlinth.receiveShadow = true;
  corePlinth.castShadow = !isSoftwareGl;
  coreBaseGroup.add(corePlinth);

  const coreCollar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.6, 3.1, 0.45, 14)),
    brushedTrimMat
  );
  coreCollar.position.y = 0.75;
  coreBaseGroup.add(coreCollar);

  const coreRingBase = new THREE.Mesh(
    track(new THREE.RingGeometry(4.5, 4.85, 64)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  coreRingBase.rotation.x = -Math.PI / 2;
  coreRingBase.position.y = 0.06;
  coreBaseGroup.add(coreRingBase);

  const coreLight = new THREE.PointLight(0x22d3ee, 18, 28, 1.5);
  coreLight.position.set(0, 6.2, 0);
  scene.add(coreLight);

  // Energy tether column
  const tether = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.18, 0.48, 3.9, 16)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    )
  );
  tether.position.y = 2.6;
  scene.add(tether);

  // Suspended HeyBrain AI Sphere (custom Fresnel neural shader)
  const orbGroup = new THREE.Group();
  orbGroup.position.set(0, 6.4, 0);
  scene.add(orbGroup);

  const orbUniforms = {
    uTime: { value: 0 },
    uActivity: { value: 0.3 },
    uCoreColor: { value: new THREE.Color(0x06b6d4) },
    uRimColor: { value: new THREE.Color(0xbae6fd) },
  };
  const orbShell = new THREE.Mesh(
    track(new THREE.SphereGeometry(2.15, 42, 42)),
    track(
      new THREE.ShaderMaterial({
        uniforms: orbUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          uniform float uTime;
          uniform float uActivity;
          varying vec3 vNormal;
          varying vec3 vWorldPos;
          void main() {
            float ripple = sin(position.x * 3.4 + uTime * (1.8 + uActivity * 2.2))
                         * cos(position.y * 3.4 - uTime * (1.4 + uActivity * 1.9))
                         * (0.06 + uActivity * 0.11);
            vec3 displaced = position + normal * ripple;
            vNormal = normalize(normalMatrix * normal);
            vec4 world = modelMatrix * vec4(displaced, 1.0);
            vWorldPos = world.xyz;
            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `,
        fragmentShader: `
          uniform vec3 uCoreColor;
          uniform vec3 uRimColor;
          uniform float uActivity;
          varying vec3 vNormal;
          varying vec3 vWorldPos;
          void main() {
            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            float fresnel = pow(1.0 - max(0.0, dot(viewDir, vNormal)), 2.0);
            float alpha = mix(0.22, 0.94, fresnel) * (0.85 + uActivity * 0.2);
            vec3 col = mix(uCoreColor * 0.7, uRimColor, fresnel);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      })
    )
  );
  orbGroup.add(orbShell);

  // Dual neural particle shells inside & around HeyBrain
  const neuralCount = 680;
  const neuralPos = new Float32Array(neuralCount * 3);
  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  for (let i = 0; i < neuralCount; i++) {
    const theta = (2 * Math.PI * i) / goldenRatio;
    const phi = Math.acos(1 - (2 * (i + 0.5)) / neuralCount);
    const r = i % 3 === 0 ? 1.45 : 2.85 + (seededRand(i * 9.3) - 0.5) * 0.45;
    neuralPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    neuralPos[i * 3 + 1] = r * Math.cos(phi);
    neuralPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const neuralGeo = track(new THREE.BufferGeometry());
  neuralGeo.setAttribute('position', new THREE.BufferAttribute(neuralPos, 3));
  const neuralMat = track(
    new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.16,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const neuralCloud = new THREE.Points(neuralGeo, neuralMat);
  orbGroup.add(neuralCloud);

  // 3 concentric precision gimbal rings around HeyBrain
  const gimbalMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
  );
  const gimbal1 = new THREE.Mesh(track(new THREE.TorusGeometry(3.4, 0.04, 8, 72)), gimbalMat);
  const gimbal2 = new THREE.Mesh(track(new THREE.TorusGeometry(3.95, 0.028, 8, 72)), gimbalMat);
  const gimbal3 = new THREE.Mesh(track(new THREE.TorusGeometry(4.45, 0.02, 8, 72)), gimbalMat);
  gimbal1.rotation.x = Math.PI * 0.36;
  gimbal2.rotation.y = Math.PI * 0.25;
  gimbal3.rotation.z = Math.PI * 0.45;
  orbGroup.add(gimbal1, gimbal2, gimbal3);

  // Invisible raycast proxy for central HeyBrain
  const proxyTargets: THREE.Object3D[] = [];
  const coreProxy = new THREE.Mesh(
    track(new THREE.SphereGeometry(4.2, 12, 12)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  coreProxy.position.set(0, 6.2, 0);
  coreProxy.layers.set(1);
  coreProxy.userData.isCore = true;
  scene.add(coreProxy);
  proxyTargets.push(coreProxy);

  // ---------------- 7 Composite Department Hubs ----------------
  const deptVisuals = new Map<DepartmentId, DeptVisual>();
  const plinthGeo = track(new THREE.CylinderGeometry(1.9, 2.35, 0.46, 8));
  const collarGeo = track(new THREE.CylinderGeometry(1.35, 1.55, 0.32, 8));
  const pillarGeo = track(new THREE.CylinderGeometry(0.68, 0.9, 2.6, 6));
  const dishRingGeo = track(new THREE.TorusGeometry(1.45, 0.085, 10, 32));
  const mastGeo = track(new THREE.CylinderGeometry(0.14, 0.26, 1.8, 12));
  const beaconGeo = track(new THREE.OctahedronGeometry(0.56, 1));
  const haloGeo = track(new THREE.RingGeometry(2.55, 2.9, 42));
  const pulseGeo = track(new THREE.RingGeometry(2.75, 3.15, 48));
  const proxyGeo = track(new THREE.CylinderGeometry(3.0, 3.0, 6.8, 8));
  const proxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));
  const subAgentDotGeo = track(new THREE.SphereGeometry(0.13, 8, 8));

  departments.forEach((dept, index) => {
    const angle = (index / departments.length) * Math.PI * 2 - Math.PI / 2;
    const posX = Math.cos(angle) * RING_RADIUS;
    const posZ = Math.sin(angle) * RING_RADIUS;
    const rt = initialRuntime.find((r) => r.id === dept.id);
    const status: ZoneStatus = rt?.status ?? 'healthy';
    const baseColor = CHIEF_COLORS[dept.chiefId] ?? 0x06b6d4;
    const activeColor = status === 'healthy' ? baseColor : STATUS_COLORS[status];

    const group = new THREE.Group();
    group.position.set(posX, 0, posZ);

    // Contact shadow
    const sh = new THREE.Mesh(shadowGeo, shadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.02;
    group.add(sh);

    // 1. Octagonal foundation plinth
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.23;
    plinth.receiveShadow = true;
    plinth.castShadow = !isSoftwareGl;
    group.add(plinth);

    // 2. Stepped brushed metal collar
    const collar = new THREE.Mesh(collarGeo, brushedTrimMat);
    collar.position.y = 0.62;
    group.add(collar);

    // 3. Core department monolith column
    const pillar = new THREE.Mesh(pillarGeo, darkMetalMat);
    pillar.position.y = 2.08;
    pillar.castShadow = !isSoftwareGl;
    group.add(pillar);

    // 4. Orbital rotating ring
    const ringMesh = new THREE.Mesh(dishRingGeo, brushedTrimMat);
    ringMesh.position.y = 3.1;
    ringMesh.rotation.x = Math.PI / 2;
    group.add(ringMesh);

    // 5. Tapered antenna mast
    const mast = new THREE.Mesh(mastGeo, brushedTrimMat);
    mast.position.y = 4.1;
    group.add(mast);

    // 6. Glowing beacon crystal
    const beaconMat = track(
      new THREE.MeshStandardMaterial({
        color: activeColor,
        emissive: activeColor,
        emissiveIntensity: 1.5,
        roughness: 0.16,
        metalness: 0.22,
      })
    );
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.y = 5.35;
    group.add(beacon);

    // 7. Ground holographic halo ring + expanding selection/alert pulse
    const haloMat = track(
      new THREE.MeshBasicMaterial({
        color: activeColor,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.06;
    group.add(halo);

    const pulseMat = track(
      new THREE.MeshBasicMaterial({
        color: activeColor,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 0.08;
    group.add(pulseRing);

    // Orbiting micro-nodes representing the 14-15 sub-agents in this department
    const agentOrbitGroup = new THREE.Group();
    agentOrbitGroup.position.y = 3.15;
    const dotMat = track(new THREE.MeshBasicMaterial({ color: activeColor }));
    for (let s = 0; s < dept.headcount; s++) {
      const sa = (s / dept.headcount) * Math.PI * 2;
      const dot = new THREE.Mesh(subAgentDotGeo, dotMat);
      dot.position.set(
        Math.cos(sa) * 2.15,
        Math.sin(sa * 2) * 0.28,
        Math.sin(sa) * 2.15
      );
      agentOrbitGroup.add(dot);
    }
    group.add(agentOrbitGroup);

    const accentLight = new THREE.PointLight(activeColor, 6, 14, 1.8);
    accentLight.position.set(0, 5.4, 0);
    group.add(accentLight);

    // Layer 1 hit proxy
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.y = 3.2;
    proxy.layers.set(1);
    proxy.userData.deptId = dept.id;
    group.add(proxy);
    proxyTargets.push(proxy);

    scene.add(group);

    deptVisuals.set(dept.id, {
      id: dept.id,
      group,
      position: new THREE.Vector3(posX, 0, posZ),
      beaconMat,
      haloMat,
      pulseRing,
      pulseMat,
      agentOrbitGroup,
      ringMesh,
      accentLight,
      status,
      highlighted: false,
      baseColor,
      labelHeight: 6.45,
    });
  });

  // ---------------- Neural Fiber Links (Core -> 7 Depts + Ring Bridges) ----------------
  const neuralLinks: NeuralLinkVisual[] = [];
  const packetGeo = track(new THREE.SphereGeometry(0.19, 8, 8));

  const addLink = (
    from: THREE.Vector3,
    to: THREE.Vector3,
    toDept: DepartmentId,
    isCoreSpoke: boolean,
    fromDept?: DepartmentId
  ) => {
    const mid = from.clone().lerp(to, 0.5);
    mid.y = isCoreSpoke ? 5.8 : 2.9;
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    const tubeMat = track(
      new THREE.MeshStandardMaterial({
        color: isCoreSpoke ? 0x06b6d4 : 0x1e3a5f,
        emissive: isCoreSpoke ? 0x06b6d4 : 0x0ea5e9,
        emissiveIntensity: isCoreSpoke ? 0.9 : 0.45,
        roughness: 0.25,
        metalness: 0.3,
        transparent: true,
        opacity: isCoreSpoke ? 0.85 : 0.55,
      })
    );
    const tube = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 32, isCoreSpoke ? 0.12 : 0.075, 8, false)),
      tubeMat
    );
    scene.add(tube);

    const packetMat = track(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    const phaseOffsets = isCoreSpoke ? [0.05, 0.38, 0.72] : [0.2, 0.7];
    const packets = phaseOffsets.map(() => {
      const m = new THREE.Mesh(packetGeo, packetMat);
      scene.add(m);
      return m;
    });

    neuralLinks.push({
      curve,
      tubeMat,
      packets,
      packetMat,
      phaseOffsets,
      fromDept,
      toDept,
      isCoreSpoke,
      status: 'healthy',
    });
  };

  // Primary spokes: HeyBrain Core -> all 7 Departments
  departments.forEach((dept) => {
    const vis = deptVisuals.get(dept.id);
    if (!vis) return;
    addLink(
      new THREE.Vector3(0, 4.9, 0),
      vis.position.clone().setY(3.1),
      dept.id,
      true
    );
  });

  // Ring collaboration links between adjacent departments
  departments.forEach((dept, idx) => {
    const next = departments[(idx + 1) % departments.length];
    const vA = deptVisuals.get(dept.id);
    const vB = deptVisuals.get(next.id);
    if (!vA || !vB) return;
    addLink(
      vA.position.clone().setY(1.6),
      vB.position.clone().setY(1.6),
      next.id,
      false,
      dept.id
    );
  });

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Camera transition state
  let transitionActive = false;
  const desiredCamPos = new THREE.Vector3().copy(DEFAULT_CAM_POS);
  const desiredTarget = new THREE.Vector3().copy(DEFAULT_TARGET);
  let selectedDeptId: DepartmentId | null = null;
  let orbActivityTarget: 'idle' | 'thinking' | 'speaking' | 'alert' = 'idle';
  let currentOrbActivity = 0.25;
  let targetVoiceLevel = 0;
  let smoothedVoiceLevel = 0;

  const setVoiceLevel = (level: number) => {
    targetVoiceLevel = Math.max(0, Math.min(1, level));
  };

  const cancelTransition = () => {
    transitionActive = false;
  };
  controls.addEventListener('start', cancelTransition);

  const flyToDepartment = (deptId: DepartmentId | null) => {
    if (!deptId) {
      desiredCamPos.copy(DEFAULT_CAM_POS);
      desiredTarget.copy(DEFAULT_TARGET);
      transitionActive = true;
      return;
    }
    const vis = deptVisuals.get(deptId);
    if (!vis) return;
    const outDir = vis.position.clone().normalize();
    desiredTarget.set(vis.position.x, 2.8, vis.position.z);
    desiredCamPos
      .copy(vis.position)
      .addScaledVector(outDir, 13)
      .setY(10.5);
    transitionActive = true;
  };

  const resetCamera = () => flyToDepartment(null);

  // Raycasting on layer 1
  const raycaster = new THREE.Raycaster();
  raycaster.layers.set(1);
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;
  let lastHover = 0;

  const updatePointer = (ev: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const onPointerDown = (ev: PointerEvent) => {
    downX = ev.clientX;
    downY = ev.clientY;
  };
  const onPointerMove = (ev: PointerEvent) => {
    const now = performance.now();
    if (now - lastHover < 50) return;
    lastHover = now;
    updatePointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(proxyTargets, false);
    renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };
  const onPointerUp = (ev: PointerEvent) => {
    if ((ev.clientX - downX) ** 2 + (ev.clientY - downY) ** 2 > 36) return;
    updatePointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(proxyTargets, false);
    if (hits.length > 0) {
      const obj = hits[0].object;
      if (obj.userData.isCore) {
        onCoreSelect();
      } else if (obj.userData.deptId) {
        const id = obj.userData.deptId as DepartmentId;
        onDepartmentSelect(id);
        flyToDepartment(id);
      }
    }
  };

  const handleContextLost = (ev: Event) => {
    ev.preventDefault();
    onContextLost?.();
  };
  const handleContextRestored = () => onContextRestored?.();

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  });
  resizeObserver.observe(container);

  const updateState: DeptTwinController['updateState'] = ({
    runtime,
    selectedDeptId: nextSelected,
    highlightedDeptIds,
    orbActivity,
  }) => {
    selectedDeptId = nextSelected;
    orbActivityTarget = orbActivity;
    const hlSet = new Set(highlightedDeptIds);

    runtime.forEach((rt) => {
      const vis = deptVisuals.get(rt.id);
      if (!vis) return;
      vis.status = rt.status;
      vis.highlighted = hlSet.has(rt.id);
      const col = rt.status === 'healthy' ? vis.baseColor : STATUS_COLORS[rt.status];
      vis.beaconMat.color.setHex(col);
      vis.beaconMat.emissive.setHex(col);
      vis.haloMat.color.setHex(col);
      vis.pulseMat.color.setHex(col);
      vis.accentLight.color.setHex(col);
      vis.accentLight.intensity =
        rt.status === 'critical' ? 14 : vis.highlighted ? 11 : 6;
    });

    neuralLinks.forEach((lnk) => {
      const targetVis = deptVisuals.get(lnk.toDept);
      const status = targetVis?.status ?? 'healthy';
      lnk.status = status;
      const isActive =
        targetVis?.highlighted || (lnk.fromDept && deptVisuals.get(lnk.fromDept)?.highlighted);
      const col =
        status === 'critical'
          ? STATUS_COLORS.critical
          : status === 'degraded'
            ? STATUS_COLORS.degraded
            : isActive
              ? 0x22d3ee
              : lnk.isCoreSpoke
                ? 0x06b6d4
                : 0x1e3a5f;
      lnk.tubeMat.color.setHex(col);
      lnk.tubeMat.emissive.setHex(col);
      lnk.tubeMat.opacity = isActive || status !== 'healthy' ? 0.95 : lnk.isCoreSpoke ? 0.78 : 0.48;
      lnk.packetMat.color.setHex(
        status === 'healthy' ? (isActive ? 0xe0f2fe : 0x67e8f9) : col
      );
    });
  };

  let disposed = false;
  let frameId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let lastLabelUpdate = 0;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;

    const now = performance.now();
    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += delta;

    if (transitionActive) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 4.2, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 4.2, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 4.2, delta);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, 4.6, delta);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, 4.6, delta);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, 4.6, delta);
      if (
        camera.position.distanceToSquared(desiredCamPos) < 0.04 &&
        controls.target.distanceToSquared(desiredTarget) < 0.02
      ) {
        transitionActive = false;
      }
    }
    controls.update();

    // Animate HeyBrain central orb & neural rings
    const desiredAct =
      orbActivityTarget === 'speaking'
        ? 0.96
        : orbActivityTarget === 'thinking'
          ? 0.8
          : orbActivityTarget === 'alert'
            ? 0.68
            : 0.28;
    smoothedVoiceLevel = THREE.MathUtils.damp(smoothedVoiceLevel, targetVoiceLevel, 10, delta);
    currentOrbActivity = THREE.MathUtils.damp(
      currentOrbActivity,
      Math.max(desiredAct, smoothedVoiceLevel),
      3.8,
      delta
    );
    orbUniforms.uTime.value = elapsed;
    orbUniforms.uActivity.value = currentOrbActivity;
    _color.setHex(orbActivityTarget === 'alert' ? 0xef4444 : 0x06b6d4);
    orbUniforms.uCoreColor.value.lerp(_color, Math.min(1, delta * 3));
    _color.setHex(orbActivityTarget === 'alert' ? 0xfca5a5 : 0xbae6fd);
    orbUniforms.uRimColor.value.lerp(_color, Math.min(1, delta * 3));
    neuralMat.color.copy(orbUniforms.uRimColor.value);
    coreLight.color.copy(orbUniforms.uCoreColor.value);
    coreLight.intensity = 2.6 + smoothedVoiceLevel * 2.4;

    const orbScale = 1 + smoothedVoiceLevel * 0.14;
    orbGroup.scale.setScalar(orbScale);
    orbGroup.position.y = 6.45 + Math.sin(elapsed * 1.05) * 0.26;
    neuralCloud.rotation.y += delta * (0.24 + currentOrbActivity * 0.85);
    neuralCloud.rotation.x += delta * 0.09;
    gimbal1.rotation.z += delta * (0.34 + smoothedVoiceLevel * 0.9);
    gimbal2.rotation.x -= delta * (0.26 + smoothedVoiceLevel * 0.65);
    gimbal3.rotation.y += delta * (0.2 + smoothedVoiceLevel * 0.5);

    dustPoints.rotation.y = elapsed * 0.012;

    // Subtle slow breathing of department hubs & orbiting 99 sub-agents
    deptVisuals.forEach((vis) => {
      vis.ringMesh.rotation.z += delta * (vis.status === 'critical' ? 1.8 : 0.45);
      vis.agentOrbitGroup.rotation.y +=
        delta * (vis.highlighted || vis.status === 'critical' ? 1.15 : 0.38);

      const shouldPulse = vis.id === selectedDeptId || vis.status === 'critical' || vis.highlighted;
      if (shouldPulse) {
        const speed = vis.status === 'critical' ? 1.1 : 0.65;
        const cycle = (elapsed * speed) % 1;
        const s = 1 + cycle * 1.55;
        vis.pulseRing.scale.set(s, s, 1);
        vis.pulseMat.opacity = (1 - cycle) * (vis.status === 'critical' ? 0.7 : 0.45);
      } else {
        vis.pulseMat.opacity = 0;
      }
    });

    // Data packets flowing between HeyBrain Core and all 7 departments
    neuralLinks.forEach((lnk) => {
      const speed = lnk.status === 'critical' ? 0.55 : lnk.isCoreSpoke ? 0.3 : 0.2;
      lnk.packets.forEach((p, idx) => {
        const t = (lnk.phaseOffsets[idx] + elapsed * speed) % 1;
        lnk.curve.getPoint(t, p.position);
      });
    });

    renderer.render(scene, camera);

    if (onLabelPositions && now - lastLabelUpdate > 32) {
      lastLabelUpdate = now;
      const w = container.clientWidth;
      const h = container.clientHeight;
      const items: Array<{ id: string; x: number; y: number; visible: boolean }> = [];

      // Central HeyBrain label
      _vec3.set(0, 11.4, 0);
      _vec3.project(camera);
      items.push({
        id: 'heyb_core',
        x: ((_vec3.x + 1) / 2) * w,
        y: (-(_vec3.y - 1) / 2) * h,
        visible: _vec3.z >= -1 && _vec3.z <= 1,
      });

      // 7 Department hub labels
      deptVisuals.forEach((vis) => {
        _vec3.set(vis.position.x, vis.labelHeight, vis.position.z);
        _vec3.project(camera);
        items.push({
          id: vis.id,
          x: ((_vec3.x + 1) / 2) * w,
          y: (-(_vec3.y - 1) / 2) * h,
          visible: _vec3.z >= -1 && _vec3.z <= 1,
        });
      });

      onLabelPositions(items);
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  }

  tick();

  const dispose = () => {
    disposed = true;
    cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    resizeObserver.disconnect();
    controls.removeEventListener('start', cancelTransition);
    controls.dispose();
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
    disposables.forEach((d) => d.dispose());
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    updateState,
    flyToDepartment,
    setVoiceLevel,
    resetCamera,
    dispose,
  };
}
