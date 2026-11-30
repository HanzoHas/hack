import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { feature, mesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Geometry, MultiPolygon, Polygon, Position } from 'geojson';
import countriesAtlasRaw from 'world-atlas/countries-50m.json';
import { AnimatePresence, motion } from 'motion/react';
import {
  Layers,
  Pause,
  Play,
  Plus,
  Minus,
  RotateCcw,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Globe2,
  ArrowRight,
} from 'lucide-react';
import type {
  CountryCode,
  CountryRecord,
  LayerKey,
  RedistributionMatch,
  SchoolRecord,
} from '../data/types';
import { LAYER_META } from '../data/types';
import { iso3Lookup } from '../lib/geo/iso3';
import { enabledLayersForData } from '../lib/indicators/toCountryRecords';

interface GlobeViewportProps {
  currentLayer: LayerKey;
  onChangeLayer: (layer: LayerKey) => void;
  countryFilter: CountryCode | 'all';
  onChangeCountryFilter: (country: CountryCode | 'all') => void;
  riskFilter: 'all' | 'high' | 'medium';
  onChangeRiskFilter: (risk: 'all' | 'high' | 'medium') => void;
  countries: CountryRecord[];
  schools: SchoolRecord[];
  matches?: RedistributionMatch[];
  selectedCountry: CountryRecord | null;
  selectedSchool: SchoolRecord | null;
  onSelectCountry: (country: CountryRecord) => void;
  onSelectSchool: (school: SchoolRecord) => void;
  onExploreCountrySchools: (code: CountryCode) => void;
  onOpenInterventions?: (schoolId: string) => void;
}

interface HoverInfo {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  metric: string;
}

interface SonarRipple {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  phase: number;
  speed: number;
  maxScale: number;
}

interface BeaconHeadAnim {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  normal: THREE.Vector3;
  phase: number;
  isSelected: boolean;
}

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function getMarkerColor(school: SchoolRecord, layer: LayerKey): number {
  switch (layer) {
    case 'dropout_risk':
      return school.risk === 'high' ? 0xef4444 : school.risk === 'medium' ? 0xf59e0b : 0x10b981;
    case 'attendance':
      return school.attendance > 92 ? 0x10b981 : school.attendance >= 86 ? 0x06b6d4 : 0xf59e0b;
    case 'performance':
      return school.performance > 82 ? 0x10b981 : school.performance >= 75 ? 0x06b6d4 : 0xf59e0b;
    case 'resource_availability':
      return school.resourceAvailability > 80
        ? 0x06b6d4
        : school.resourceAvailability >= 65
        ? 0xf59e0b
        : 0xef4444;
    case 'reusable_materials':
      return school.materials > 600 ? 0x06b6d4 : school.materials >= 250 ? 0x10b981 : 0xf59e0b;
    case 'resource_shortages':
      return school.shortages === 'None reported'
        ? 0x10b981
        : school.risk === 'high'
        ? 0xef4444
        : 0xf59e0b;
    case 'intervention_coverage':
      return school.interventions >= 2 ? 0x06b6d4 : school.interventions === 1 ? 0x10b981 : 0x64748b;
    case 'sustainability_coverage':
      return school.sustainabilityCoverage > 75 ? 0x10b981 : 0x06b6d4;
    default:
      return 0x06b6d4;
  }
}

function getLayerMetricSummary(school: SchoolRecord, layer: LayerKey): string {
  switch (layer) {
    case 'dropout_risk':
      return `${school.risk.toUpperCase()} RISK · ${school.attendance}% att.`;
    case 'attendance':
      return `Attendance: ${school.attendance}%`;
    case 'performance':
      return `Performance Index: ${school.performance}/100`;
    case 'resource_availability':
      return `Resource Readiness: ${school.resourceAvailability}%`;
    case 'reusable_materials':
      return `${school.materials.toLocaleString()} reusable items`;
    case 'resource_shortages':
      return school.shortages === 'None reported' ? 'Balanced Stock' : `Need: ${school.shortages}`;
    case 'intervention_coverage':
      return `${school.interventions} active cases`;
    case 'sustainability_coverage':
      return `Sustainability: ${school.sustainabilityCoverage}%`;
  }
}

function traceRingOnCanvas(
  ctx: CanvasRenderingContext2D,
  ring: Position[],
  width: number,
  height: number
) {
  if (ring.length === 0) return;
  let prevLon = ring[0][0];
  let started = false;
  for (let i = 0; i < ring.length; i++) {
    const [lon, lat] = ring[i];
    const x = ((lon + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    if (!started || Math.abs(lon - prevLon) > 180) {
      ctx.moveTo(x, y);
      started = true;
    } else {
      ctx.lineTo(x, y);
    }
    prevLon = lon;
  }
}

function traceGeometry(
  ctx: CanvasRenderingContext2D,
  geom: Geometry,
  width: number,
  height: number
) {
  if (geom.type === 'Polygon') {
    (geom as Polygon).coordinates.forEach((ring) => traceRingOnCanvas(ctx, ring, width, height));
  } else if (geom.type === 'MultiPolygon') {
    (geom as MultiPolygon).coordinates.forEach((poly) =>
      poly.forEach((ring) => traceRingOnCanvas(ctx, ring, width, height))
    );
  }
}

function createCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Soft swirling atmospheric bands
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const rx = 24 + Math.random() * 90;
    const ry = 8 + Math.random() * 22;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, rx);
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.22)');
    grad.addColorStop(0.5, 'rgba(186, 230, 253, 0.08)');
    grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createEarthTextures(
  monitoredIsoCodes: Set<string>,
  schoolPins: SchoolRecord[]
): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const topology = countriesAtlasRaw as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
    land: GeometryCollection;
  }>;

  const countriesGeo = feature(topology, topology.objects.countries);
  const landGeo = feature(topology, topology.objects.land);
  const bordersMesh = mesh(topology, topology.objects.countries, (a, b) => a !== b);

  const W = 4096;
  const H = 2048;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const cCtx = colorCanvas.getContext('2d')!;

  const oceanGrad = cCtx.createLinearGradient(0, 0, 0, H);
  oceanGrad.addColorStop(0, '#040B18');
  oceanGrad.addColorStop(0.25, '#071429');
  oceanGrad.addColorStop(0.5, '#091B36');
  oceanGrad.addColorStop(0.75, '#071429');
  oceanGrad.addColorStop(1, '#040B18');
  cCtx.fillStyle = oceanGrad;
  cCtx.fillRect(0, 0, W, H);

  cCtx.strokeStyle = 'rgba(56, 189, 248, 0.075)';
  cCtx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * W;
    cCtx.beginPath();
    cCtx.moveTo(x, 0);
    cCtx.lineTo(x, H);
    cCtx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * H;
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(W, y);
    cCtx.stroke();
  }

  cCtx.strokeStyle = 'rgba(6, 182, 212, 0.16)';
  cCtx.lineWidth = 1.5;
  cCtx.beginPath();
  cCtx.moveTo(0, H / 2);
  cCtx.lineTo(W, H / 2);
  cCtx.stroke();

  cCtx.save();
  cCtx.beginPath();
  if (landGeo.type === 'FeatureCollection') {
    landGeo.features.forEach((f) => traceGeometry(cCtx, f.geometry, W, H));
  }
  cCtx.shadowColor = 'rgba(6, 182, 212, 0.35)';
  cCtx.shadowBlur = 14;
  cCtx.fillStyle = '#12243F';
  cCtx.fill();
  cCtx.restore();

  cCtx.beginPath();
  if (landGeo.type === 'FeatureCollection') {
    landGeo.features.forEach((f) => traceGeometry(cCtx, f.geometry, W, H));
  }
  const landGrad = cCtx.createLinearGradient(0, 0, 0, H);
  landGrad.addColorStop(0, '#1C314F');
  landGrad.addColorStop(0.5, '#152A47');
  landGrad.addColorStop(1, '#1A2D49');
  cCtx.fillStyle = landGrad;
  cCtx.fill();

  cCtx.save();
  cCtx.beginPath();
  if (landGeo.type === 'FeatureCollection') {
    landGeo.features.forEach((f) => traceGeometry(cCtx, f.geometry, W, H));
  }
  cCtx.clip();
  cCtx.fillStyle = 'rgba(148, 189, 232, 0.08)';
  for (let gx = 0; gx < W; gx += 12) {
    for (let gy = 0; gy < H; gy += 12) {
      cCtx.fillRect(gx, gy, 2, 2);
    }
  }
  cCtx.restore();

  if (countriesGeo.type === 'FeatureCollection') {
    countriesGeo.features.forEach((feat) => {
      const idStr = String(feat.id ?? '').padStart(3, '0');
      if (!monitoredIsoCodes.has(idStr)) return;
      cCtx.beginPath();
      traceGeometry(cCtx, feat.geometry, W, H);
      cCtx.fillStyle = '#144B6E';
      cCtx.fill();
      cCtx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      cCtx.lineWidth = 2.4;
      cCtx.stroke();
    });
  }

  cCtx.beginPath();
  if (bordersMesh.type === 'MultiLineString') {
    bordersMesh.coordinates.forEach((line) => traceRingOnCanvas(cCtx, line, W, H));
  }
  cCtx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  cCtx.lineWidth = 1.1;
  cCtx.stroke();

  cCtx.beginPath();
  if (landGeo.type === 'FeatureCollection') {
    landGeo.features.forEach((f) => traceGeometry(cCtx, f.geometry, W, H));
  }
  cCtx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
  cCtx.lineWidth = 1.6;
  cCtx.stroke();

  schoolPins.forEach((s) => {
    const x = ((s.lon + 180) / 360) * W;
    const y = ((90 - s.lat) / 180) * H;
    const rad = cCtx.createRadialGradient(x, y, 0, x, y, 18);
    rad.addColorStop(0, 'rgba(34, 211, 238, 0.45)');
    rad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    cCtx.fillStyle = rad;
    cCtx.beginPath();
    cCtx.arc(x, y, 18, 0, Math.PI * 2);
    cCtx.fill();
  });

  const RW = 2048;
  const RH = 1024;
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = RW;
  roughCanvas.height = RH;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#4A4A4A';
  rCtx.fillRect(0, 0, RW, RH);
  rCtx.beginPath();
  if (landGeo.type === 'FeatureCollection') {
    landGeo.features.forEach((f) => traceGeometry(rCtx, f.geometry, RW, RH));
  }
  rCtx.fillStyle = '#E2E2E2';
  rCtx.fill();

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = RW;
  bumpCanvas.height = RH;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, RW, RH);
  bCtx.beginPath();
  if (landGeo.type === 'FeatureCollection') {
    landGeo.features.forEach((f) => traceGeometry(bCtx, f.geometry, RW, RH));
  }
  bCtx.fillStyle = '#9A9A9A';
  bCtx.fill();
  bCtx.strokeStyle = '#FFFFFF';
  bCtx.lineWidth = 2;
  bCtx.stroke();

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);

  return { colorMap, roughnessMap, bumpMap };
}

export const GlobeViewport: React.FC<GlobeViewportProps> = ({
  currentLayer,
  onChangeLayer,
  countryFilter,
  onChangeCountryFilter,
  riskFilter,
  onChangeRiskFilter,
  countries,
  schools,
  matches = [],
  selectedCountry,
  selectedSchool,
  onSelectCountry,
  onSelectSchool,
  onExploreCountrySchools,
  onOpenInterventions,
}) => {
  const enabledLayers = enabledLayersForData({
    countries,
    schoolsCount: schools.length,
  });
  const effectiveLayer: LayerKey = enabledLayers.has(currentLayer)
    ? currentLayer
    : (([...enabledLayers][0] as LayerKey | undefined) ?? 'dropout_risk');
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [webglError, setWebglError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [isAutoRotating, setIsAutoRotating] = useState(() =>
    typeof window !== 'undefined'
      ? !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : true
  );

  const autoRotateRef = useRef(isAutoRotating);
  const targetRotXRef = useRef(0.25);
  const targetRotYRef = useRef(-0.65);
  const targetZoomRef = useRef(2.65);
  const markersGroupRef = useRef<THREE.Group | null>(null);
  const markerMeshesRef = useRef<THREE.Object3D[]>([]);
  const sonarRipplesRef = useRef<SonarRipple[]>([]);
  const beaconAnimsRef = useRef<BeaconHeadAnim[]>([]);
  const hoveredMeshRef = useRef<THREE.Object3D | null>(null);
  const currentLayerRef = useRef<LayerKey>(effectiveLayer);
  const onSelectCountryRef = useRef(onSelectCountry);
  const onSelectSchoolRef = useRef(onSelectSchool);
  const countriesRef = useRef(countries);
  const schoolsRef = useRef(schools);
  const matchesRef = useRef(matches);
  const arcsGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    autoRotateRef.current = isAutoRotating;
  }, [isAutoRotating]);

  useEffect(() => {
    currentLayerRef.current = effectiveLayer;
  }, [effectiveLayer]);

  useEffect(() => {
    countriesRef.current = countries;
    schoolsRef.current = schools;
    matchesRef.current = matches;
  }, [countries, schools, matches]);

  useEffect(() => {
    onSelectCountryRef.current = onSelectCountry;
    onSelectSchoolRef.current = onSelectSchool;
  }, [onSelectCountry, onSelectSchool]);

  useEffect(() => {
    const target = selectedSchool ?? selectedCountry;
    if (!target) return;
    targetRotXRef.current = (target.lat * Math.PI) / 180;
    targetRotYRef.current = -((target.lon + 90) * Math.PI) / 180;
    targetZoomRef.current = selectedSchool ? 2.08 : 2.32;
  }, [selectedCountry, selectedSchool]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    let animationId = 0;

    try {
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 560;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
      camera.position.z = targetZoomRef.current;

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      // Drifting Starfield
      const starGeo = new THREE.BufferGeometry();
      const starVerts: number[] = [];
      for (let i = 0; i < 750; i++) {
        const r = 7 + Math.random() * 10;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        starVerts.push(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi)
        );
      }
      starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
      const starMat = new THREE.PointsMaterial({
        color: 0x94a3b8,
        size: 0.028,
        transparent: true,
        opacity: 0.65,
      });
      const starPoints = new THREE.Points(starGeo, starMat);
      scene.add(starPoints);

      // Three-Point Orbital Studio Lighting
      scene.add(new THREE.AmbientLight(0x94a3b8, 0.9));
      const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.85);
      keyLight.position.set(4.5, 2.5, 4.5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x06b6d4, 0.85);
      rimLight.position.set(-4, -1.5, -3.5);
      scene.add(rimLight);

      const globeGroup = new THREE.Group();
      scene.add(globeGroup);

      // Earth Sphere
      const monitored = new Set(
        countriesRef.current
          .map((c) => iso3Lookup(c.code)?.numeric)
          .filter((n): n is string => Boolean(n))
      );
      const { colorMap, roughnessMap, bumpMap } = createEarthTextures(
        monitored,
        schoolsRef.current
      );
      const earthGeo = new THREE.SphereGeometry(1, 96, 96);
      const earthMat = new THREE.MeshStandardMaterial({
        map: colorMap,
        roughnessMap,
        bumpMap,
        bumpScale: 0.012,
        metalness: 0.14,
        roughness: 0.85,
      });
      globeGroup.add(new THREE.Mesh(earthGeo, earthMat));

      // Subtle Drifting Atmospheric Cloud Layer
      const cloudTex = createCloudTexture();
      const cloudGeo = new THREE.SphereGeometry(1.014, 64, 64);
      const cloudMat = new THREE.MeshStandardMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        roughness: 1,
      });
      const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
      globeGroup.add(cloudMesh);

      // Dual Orbital Telemetry Rings + Orbiting Satellites
      const orbitGroup1 = new THREE.Group();
      const orbitRingGeo1 = new THREE.TorusGeometry(1.13, 0.0018, 8, 128);
      const orbitRingMat1 = new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.2,
      });
      const orbitRing1 = new THREE.Mesh(orbitRingGeo1, orbitRingMat1);
      orbitRing1.rotation.x = Math.PI / 2;
      orbitGroup1.add(orbitRing1);

      const satGeo = new THREE.SphereGeometry(0.012, 10, 10);
      const satMat1 = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const sat1 = new THREE.Mesh(satGeo, satMat1);
      sat1.position.set(1.13, 0, 0);
      orbitGroup1.add(sat1);
      orbitGroup1.rotation.z = 0.22;
      globeGroup.add(orbitGroup1);

      const orbitGroup2 = new THREE.Group();
      const orbitRingGeo2 = new THREE.TorusGeometry(1.18, 0.0014, 8, 128);
      const orbitRingMat2 = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.14,
      });
      const orbitRing2 = new THREE.Mesh(orbitRingGeo2, orbitRingMat2);
      orbitRing2.rotation.x = Math.PI / 2;
      orbitGroup2.add(orbitRing2);

      const satMat2 = new THREE.MeshBasicMaterial({ color: 0x34d399 });
      const sat2 = new THREE.Mesh(satGeo, satMat2);
      sat2.position.set(-1.18, 0, 0);
      orbitGroup2.add(sat2);
      orbitGroup2.rotation.z = -0.35;
      orbitGroup2.rotation.x = 0.48;
      globeGroup.add(orbitGroup2);

      // Atmospheric Fresnel Rim Glow
      const atmosGeo = new THREE.SphereGeometry(1.065, 64, 64);
      const atmosMat = new THREE.ShaderMaterial({
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          void main() {
            float intensity = pow(0.64 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
            gl_FragColor = vec4(0.024, 0.714, 0.831, 1.0) * intensity * 0.85;
          }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      });
      globeGroup.add(new THREE.Mesh(atmosGeo, atmosMat));

      const markersGroup = new THREE.Group();
      globeGroup.add(markersGroup);
      markersGroupRef.current = markersGroup;

      const arcsGroup = new THREE.Group();
      globeGroup.add(arcsGroup);
      arcsGroupRef.current = arcsGroup;

      const animatedPackets: {
        curve: THREE.QuadraticBezierCurve3;
        mesh: THREE.Mesh;
        trailMesh: THREE.Mesh;
        offset: number;
        speed: number;
      }[] = [];

      const buildArcs = () => {
        while (arcsGroup.children.length > 0) {
          arcsGroup.remove(arcsGroup.children[0]);
        }
        animatedPackets.length = 0;
        const schoolByName = new Map(schoolsRef.current.map((s) => [s.name, s]));
        matchesRef.current.forEach((m, idx) => {
          const from = schoolByName.get(m.fromSchool);
          const to = schoolByName.get(m.toSchool);
          if (!from || !to) return;
          const start = latLonToVec3(from.lat, from.lon, 1.008);
          const end = latLonToVec3(to.lat, to.lon, 1.008);
          const dist = start.distanceTo(end);
          const midHeight = 1.06 + Math.min(0.32, dist * 0.25);
          const mid = start
            .clone()
            .add(end)
            .multiplyScalar(0.5)
            .normalize()
            .multiplyScalar(midHeight);
          const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

          const arcGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(56));
          const arcMat = new THREE.LineBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.5,
          });
          arcsGroup.add(new THREE.Line(arcGeo, arcMat));

          for (let pIdx = 0; pIdx < 2; pIdx++) {
            const packetGeo = new THREE.SphereGeometry(0.011, 10, 10);
            const packetMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const packet = new THREE.Mesh(packetGeo, packetMat);

            const trailGeo = new THREE.SphereGeometry(0.016, 10, 10);
            const trailMat = new THREE.MeshBasicMaterial({
              color: 0x22d3ee,
              transparent: true,
              opacity: 0.45,
            });
            const trail = new THREE.Mesh(trailGeo, trailMat);

            arcsGroup.add(packet);
            arcsGroup.add(trail);
            animatedPackets.push({
              curve,
              mesh: packet,
              trailMesh: trail,
              offset: idx * 0.21 + pIdx * 0.5,
              speed: 0.19 + idx * 0.018,
            });
          }
        });
      };
      buildArcs();

      let currentRotX = targetRotXRef.current;
      let currentRotY = targetRotYRef.current;
      let currentZoom = targetZoomRef.current;
      let isDragging = false;
      let prevX = 0;
      let prevY = 0;
      let dragDistance = 0;

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();

      const onPointerDown = (e: PointerEvent) => {
        isDragging = true;
        prevX = e.clientX;
        prevY = e.clientY;
        dragDistance = 0;
      };

      const onPointerMove = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        if (isDragging) {
          const dx = e.clientX - prevX;
          const dy = e.clientY - prevY;
          dragDistance += Math.abs(dx) + Math.abs(dy);
          targetRotYRef.current += dx * 0.0055;
          targetRotXRef.current = Math.max(-1.1, Math.min(1.1, targetRotXRef.current + dy * 0.0055));
          prevX = e.clientX;
          prevY = e.clientY;
          setHoverInfo(null);
          hoveredMeshRef.current = null;
          return;
        }

        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, camera);
          const hits = raycaster.intersectObjects(markerMeshesRef.current, false);
          if (hits.length > 0) {
            const hitObj = hits[0].object;
            hoveredMeshRef.current = hitObj;
            const hit = hitObj.userData as
              | { type: 'country'; data: CountryRecord }
              | { type: 'school'; data: SchoolRecord };
            canvas.style.cursor = 'pointer';
            if (hit.type === 'school') {
              setHoverInfo({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                title: hit.data.name,
                subtitle: `${hit.data.region}, ${hit.data.country}`,
                metric: getLayerMetricSummary(hit.data, currentLayerRef.current),
              });
            } else {
              setHoverInfo({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                title: hit.data.name,
                subtitle: `${hit.data.schoolsCount} partner schools`,
                metric: `${hit.data.studentsMonitored.toLocaleString()} students · ${hit.data.retentionEst}% retention`,
              });
            }
          } else {
            hoveredMeshRef.current = null;
            canvas.style.cursor = 'grab';
            setHoverInfo(null);
          }
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        if (!isDragging) return;
        isDragging = false;
        if (dragDistance < 6) {
          const rect = canvas.getBoundingClientRect();
          pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, camera);
          const hits = raycaster.intersectObjects(markerMeshesRef.current, false);
          if (hits.length > 0) {
            const hit = hits[0].object.userData as
              | { type: 'country'; data: CountryRecord }
              | { type: 'school'; data: SchoolRecord };
            if (hit.type === 'country') onSelectCountryRef.current(hit.data);
            else if (hit.type === 'school') onSelectSchoolRef.current(hit.data);
          }
        }
      };

      const onPointerLeave = () => {
        setHoverInfo(null);
        hoveredMeshRef.current = null;
      };

      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        targetZoomRef.current = Math.max(
          1.72,
          Math.min(4.0, targetZoomRef.current + e.deltaY * 0.0015)
        );
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setWebglError(true);
      };

      const onContextRestored = () => {
        setWebglError(false);
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointerleave', onPointerLeave);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('wheel', onWheel, { passive: false });
      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);

      const resizeObserver = new ResizeObserver(() => {
        const nw = container.clientWidth;
        const nh = container.clientHeight;
        if (nw > 0 && nh > 0) {
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
        }
      });
      resizeObserver.observe(container);

      const clock = new THREE.Clock();

      const animate = () => {
        animationId = requestAnimationFrame(animate);
        const elapsed = clock.getElapsedTime();

        if (autoRotateRef.current && !isDragging) {
          targetRotYRef.current += 0.00095;
        }
        currentRotX += (targetRotXRef.current - currentRotX) * 0.085;
        currentRotY += (targetRotYRef.current - currentRotY) * 0.085;
        currentZoom += (targetZoomRef.current - currentZoom) * 0.1;

        globeGroup.rotation.x = currentRotX;
        globeGroup.rotation.y = currentRotY;
        camera.position.z = currentZoom;

        if (autoRotateRef.current) {
          // Drifting cloud shell & background star parallax
          cloudMesh.rotation.y += 0.00032;
          starPoints.rotation.y += 0.00012;

          // Orbital satellites gliding along telemetry rings
          orbitGroup1.rotation.y = elapsed * 0.22;
          orbitGroup2.rotation.y = -elapsed * 0.17;

          // Traveling multi-packet streams along redistribution arcs
          animatedPackets.forEach((p) => {
            const t = (elapsed * p.speed + p.offset) % 1;
            const trailT = Math.max(0, t - 0.025);
            p.mesh.position.copy(p.curve.getPoint(t));
            p.trailMesh.position.copy(p.curve.getPoint(trailT));
          });

          // Expanding staggered sonar ripples
          sonarRipplesRef.current.forEach((r) => {
            const cycle = (elapsed * r.speed + r.phase) % 1;
            const s = 1 + cycle * (r.maxScale - 1);
            r.mesh.scale.set(s, s, 1);
            r.material.opacity = (1 - cycle) * 0.85;
          });

          // Gentle beacon head breathing + hover enlargement
          beaconAnimsRef.current.forEach((b) => {
            const isHovered = hoveredMeshRef.current === b.mesh;
            const bob = Math.sin(elapsed * 2.4 + b.phase) * 0.0028;
            b.mesh.position.copy(b.basePos).addScaledVector(b.normal, bob);
            const targetScale = isHovered ? 1.45 : b.isSelected ? 1.18 + Math.sin(elapsed * 4) * 0.08 : 1;
            b.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.16);
          });
        }

        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(animationId);
        resizeObserver.disconnect();
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointerleave', onPointerLeave);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('wheel', onWheel);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        colorMap.dispose();
        roughnessMap.dispose();
        bumpMap.dispose();
        cloudTex.dispose();
        cloudGeo.dispose();
        cloudMat.dispose();
        earthGeo.dispose();
        earthMat.dispose();
        orbitRingGeo1.dispose();
        orbitRingMat1.dispose();
        orbitRingGeo2.dispose();
        orbitRingMat2.dispose();
        satGeo.dispose();
        satMat1.dispose();
        satMat2.dispose();
        atmosGeo.dispose();
        atmosMat.dispose();
        starGeo.dispose();
        starMat.dispose();
        renderer.dispose();
      };
    } catch {
      setWebglError(true);
      return undefined;
    }
  }, []);

  // Rebuild 3D Elevated Pin Beacons & Sonar Ripples
  useEffect(() => {
    const markersGroup = markersGroupRef.current;
    if (!markersGroup) return;

    while (markersGroup.children.length > 0) {
      markersGroup.remove(markersGroup.children[0]);
    }
    markerMeshesRef.current = [];
    sonarRipplesRef.current = [];
    beaconAnimsRef.current = [];

    // Country Anchor Rings + Expanding Sonar Waves
    countries.forEach((c, idx) => {
      if (countryFilter !== 'all' && c.code !== countryFilter) return;
      const pos = latLonToVec3(c.lat, c.lon, 1.006);
      const isSelected = !selectedSchool && selectedCountry?.code === c.code;
      const ringGeo = new THREE.RingGeometry(
        isSelected ? 0.032 : 0.025,
        isSelected ? 0.048 : 0.038,
        36
      );
      const ringMat = new THREE.MeshBasicMaterial({
        color: isSelected ? 0xffffff : 0x22d3ee,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isSelected ? 0.95 : 0.72,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(pos);
      ring.lookAt(pos.clone().multiplyScalar(2));
      ring.userData = { type: 'country', data: c };
      markersGroup.add(ring);
      markerMeshesRef.current.push(ring);

      if (isSelected) {
        for (let r = 0; r < 2; r++) {
          const waveGeo = new THREE.RingGeometry(0.034, 0.042, 36);
          const waveMat = new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.75,
          });
          const wave = new THREE.Mesh(waveGeo, waveMat);
          wave.position.copy(pos);
          wave.lookAt(pos.clone().multiplyScalar(2));
          markersGroup.add(wave);
          sonarRipplesRef.current.push({
            mesh: wave,
            material: waveMat,
            phase: r * 0.5 + idx * 0.1,
            speed: 0.65,
            maxScale: 2.35,
          });
        }
      }
    });

    // Elevated 3D School Beacon Pins
    schools.forEach((s, idx) => {
      if (countryFilter !== 'all' && s.country !== countryFilter) return;
      if (riskFilter === 'high' && s.risk !== 'high') return;
      if (riskFilter === 'medium' && s.risk === 'low') return;

      const isSelected = selectedSchool?.id === s.id;
      const colorHex = isSelected ? 0xffffff : getMarkerColor(s, currentLayer);
      const stemHeight = isSelected ? 0.056 : s.risk === 'high' ? 0.042 : 0.028;

      const basePos = latLonToVec3(s.lat, s.lon, 1.003);
      const topPos = latLonToVec3(s.lat, s.lon, 1.003 + stemHeight);
      const normal = topPos.clone().normalize();

      const stemGeo = new THREE.CylinderGeometry(0.0028, 0.0028, stemHeight, 8);
      const stemMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.85,
      });
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.copy(basePos.clone().add(topPos).multiplyScalar(0.5));
      stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      markersGroup.add(stem);

      const headGeo = new THREE.SphereGeometry(isSelected ? 0.019 : 0.014, 16, 16);
      const headMat = new THREE.MeshBasicMaterial({ color: colorHex });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.copy(topPos);
      head.userData = { type: 'school', data: s };
      markersGroup.add(head);
      markerMeshesRef.current.push(head);
      beaconAnimsRef.current.push({
        mesh: head,
        basePos: topPos.clone(),
        normal,
        phase: idx * 0.45,
        isSelected,
      });

      if (isSelected || s.risk === 'high') {
        const rippleCount = isSelected ? 2 : 1;
        for (let r = 0; r < rippleCount; r++) {
          const haloGeo = new THREE.RingGeometry(
            isSelected ? 0.018 : 0.012,
            isSelected ? 0.026 : 0.018,
            28
          );
          const haloMat = new THREE.MeshBasicMaterial({
            color: isSelected ? 0x22d3ee : colorHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.75,
          });
          const halo = new THREE.Mesh(haloGeo, haloMat);
          halo.position.copy(latLonToVec3(s.lat, s.lon, 1.006));
          halo.lookAt(halo.position.clone().multiplyScalar(2));
          markersGroup.add(halo);
          sonarRipplesRef.current.push({
            mesh: halo,
            material: haloMat,
            phase: idx * 0.17 + r * 0.5,
            speed: isSelected ? 0.75 : 0.52,
            maxScale: isSelected ? 2.4 : 1.95,
          });
        }
      }
    });
  }, [currentLayer, countryFilter, riskFilter, selectedCountry, selectedSchool]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      targetRotYRef.current -= 0.12;
      e.preventDefault();
    } else if (e.key === 'ArrowRight') {
      targetRotYRef.current += 0.12;
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      targetRotXRef.current = Math.max(-1.1, targetRotXRef.current - 0.1);
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      targetRotXRef.current = Math.min(1.1, targetRotXRef.current + 0.1);
      e.preventDefault();
    } else if (e.key === '+' || e.key === '=') {
      targetZoomRef.current = Math.max(1.72, targetZoomRef.current - 0.2);
    } else if (e.key === '-') {
      targetZoomRef.current = Math.min(4.0, targetZoomRef.current + 0.2);
    }
  };

  const toggleFullscreen = () => {
    const el = sectionRef.current;
    if (!el) return;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const activeLayerMeta = LAYER_META[currentLayer];

  return (
    <section
      ref={sectionRef}
      id="globe-section"
      aria-label="Interactive 3D Global Education Intelligence Map"
      className="bg-navy-rail border border-navy-rail-border rounded-lg overflow-hidden flex flex-col"
    >
      {/* Map Top Control Bar */}
      <div className="px-4 py-3 border-b border-navy-rail-border bg-navy-rail-elevated flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-cyan-glow shrink-0" aria-hidden="true" />
            <label
              htmlFor="layer-selector"
              className="text-xs font-medium text-dark-on-surface-variant whitespace-nowrap"
            >
              Data Layer:
            </label>
          </div>

          <select
            id="layer-selector"
            value={currentLayer}
            onChange={(e) => onChangeLayer(e.target.value as LayerKey)}
            className="bg-navy-rail border border-navy-rail-border rounded-sm px-2.5 py-1 text-xs font-medium text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-cyan-glow"
          >
            {(Object.keys(LAYER_META) as LayerKey[]).map((key) => (
              <option key={key} value={key}>
                {LAYER_META[key].selectLabel}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by country"
            value={countryFilter}
            onChange={(e) => onChangeCountryFilter(e.target.value as CountryCode | 'all')}
            className="bg-navy-rail border border-navy-rail-border rounded-sm px-2.5 py-1 text-xs font-medium text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-cyan-glow"
          >
            <option value="all">All 5 Countries</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by risk intensity"
            value={riskFilter}
            onChange={(e) => onChangeRiskFilter(e.target.value as 'all' | 'high' | 'medium')}
            className="bg-navy-rail border border-navy-rail-border rounded-sm px-2.5 py-1 text-xs font-medium text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-cyan-glow"
          >
            <option value="all">All Risk Levels</option>
            <option value="high">High Risk Only</option>
            <option value="medium">Medium &amp; High</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsAutoRotating((prev) => !prev)}
            title="Toggle reduced motion / auto-rotation"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-navy-rail border border-navy-rail-border text-[11px] font-medium text-dark-on-surface-variant hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow whitespace-nowrap"
          >
            {isAutoRotating ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isAutoRotating ? 'Pause Motion' : 'Resume Motion'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              targetZoomRef.current = Math.max(1.72, targetZoomRef.current - 0.25);
            }}
            aria-label="Zoom in globe"
            title="Zoom in"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm bg-navy-rail border border-navy-rail-border text-dark-on-surface-variant hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              targetZoomRef.current = Math.min(4.0, targetZoomRef.current + 0.25);
            }}
            aria-label="Zoom out globe"
            title="Zoom out"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm bg-navy-rail border border-navy-rail-border text-dark-on-surface-variant hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow"
          >
            <Minus className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              targetRotXRef.current = 0.25;
              targetRotYRef.current = -0.65;
              targetZoomRef.current = 2.65;
            }}
            aria-label="Reset camera view"
            title="Reset camera"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-navy-rail border border-navy-rail-border text-[11px] font-medium text-dark-on-surface-variant hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen map"
            title="Fullscreen"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm bg-navy-rail border border-navy-rail-border text-dark-on-surface-variant hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* 3D Globe Viewport + Inspector Panel */}
      <div className="relative grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        <div
          ref={containerRef}
          tabIndex={0}
          role="application"
          onKeyDown={handleKeyDown}
          aria-label="Interactive 3D World Map. Use arrow keys to rotate, plus and minus keys to zoom, or use the accessible country and school directory below."
          className="lg:col-span-8 relative min-h-[420px] lg:min-h-[560px] bg-dark-background overflow-hidden focus:outline-none focus:ring-2 focus:ring-inset focus:ring-cyan-glow"
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full block cursor-grab active:cursor-grabbing"
          />

          <AnimatePresence>
            {hoverInfo && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.14 }}
                className="pointer-events-none absolute z-20 px-3 py-2 rounded-sm bg-navy-rail/95 backdrop-blur-md border border-cyan-glow/40 shadow-lg max-w-[230px]"
                style={{
                  left: Math.min(hoverInfo.x + 14, (containerRef.current?.clientWidth || 600) - 240),
                  top: Math.max(12, hoverInfo.y - 54),
                }}
              >
                <p className="text-xs font-semibold text-dark-on-surface truncate">
                  {hoverInfo.title}
                </p>
                <p className="text-[11px] text-dark-on-surface-variant truncate">
                  {hoverInfo.subtitle}
                </p>
                <p className="font-mono text-[11px] text-cyan-glow mt-0.5 truncate">
                  {hoverInfo.metric}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {webglError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-navy-rail">
              <Globe2 className="w-10 h-10 text-cyan-glow mb-3" aria-hidden="true" />
              <p className="text-[15px] font-semibold text-dark-on-surface">
                3D WebGL view unavailable on this device
              </p>
              <p className="text-xs text-dark-on-surface-variant mt-1 max-w-md">
                Use the accessible Country &amp; School Intelligence Directory below to inspect all 5 countries and 30 schools.
              </p>
            </div>
          )}

          {/* Top-Left Interaction Hint */}
          <div className="hidden sm:flex absolute top-4 left-4 items-center gap-1.5 px-2.5 py-1 rounded-sm bg-navy-rail/80 backdrop-blur-md border border-navy-rail-border text-xs text-dark-on-surface-variant pointer-events-none">
            <MousePointerClick className="w-3.5 h-3.5 text-cyan-glow" aria-hidden="true" />
            <span>Drag to rotate · Scroll to zoom · Click a country or school beacon</span>
          </div>

          {/* Bottom-Left Floating Map Legend */}
          <div className="absolute bottom-4 left-4 bg-navy-rail/85 backdrop-blur-md border border-navy-rail-border rounded p-3 max-w-xs pointer-events-auto">
            <div className="flex items-center justify-between gap-4 mb-1.5">
              <span className="text-xs font-medium text-dark-on-surface">
                {activeLayerMeta.title}
              </span>
              <span className="font-mono text-[11px] font-medium text-cyan-glow">DEMO</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-dark-on-surface-variant">
              {activeLayerMeta.legend.map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className={`w-2.5 h-2.5 rounded-full ${item.colorClass}`} />
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Contextual Country / School Inspector Panel */}
        <aside
          aria-label="Selected Location Intelligence"
          className="lg:col-span-4 bg-navy-rail-elevated border-t lg:border-t-0 lg:border-l border-navy-rail-border p-5 flex flex-col justify-between gap-5"
        >
          <AnimatePresence mode="wait">
            {selectedSchool ? (
              <motion.div
                key={`school-${selectedSchool.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs text-cyan-glow">
                      {selectedSchool.id} · School Pin
                    </span>
                    <h2 className="text-lg font-semibold text-dark-on-surface mt-0.5 leading-snug">
                      {selectedSchool.name}
                    </h2>
                    <p className="text-xs text-dark-on-surface-variant">
                      {selectedSchool.region}, {selectedSchool.country}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const parent =
                        countries.find((c) => c.code === selectedSchool.country) || countries[0];
                      if (parent) onSelectCountry(parent);
                    }}
                    className="px-2.5 py-1 rounded-sm bg-navy-rail border border-navy-rail-border text-[11px] font-medium text-dark-on-surface hover:border-cyan-glow whitespace-nowrap shrink-0 transition-colors"
                  >
                    Country
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-navy-rail border border-navy-rail-border rounded-sm p-3">
                    <p className="text-[11px] font-medium text-dark-on-surface-variant">
                      Student Population
                    </p>
                    <p className="text-lg font-semibold text-dark-on-surface tabular-nums mt-0.5">
                      {selectedSchool.students.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-navy-rail border border-navy-rail-border rounded-sm p-3">
                    <p className="text-[11px] font-medium text-dark-on-surface-variant">
                      Attendance Rate
                    </p>
                    <p className="text-lg font-semibold text-cyan-glow tabular-nums mt-0.5">
                      {selectedSchool.attendance}%
                    </p>
                  </div>
                  <div className="bg-navy-rail border border-navy-rail-border rounded-sm p-3">
                    <p className="text-[11px] font-medium text-dark-on-surface-variant">
                      Reusable Materials
                    </p>
                    <p className="text-lg font-semibold text-dark-on-surface tabular-nums mt-0.5">
                      {selectedSchool.materials}
                    </p>
                  </div>
                  <div className="bg-navy-rail border border-navy-rail-border rounded-sm p-3">
                    <p className="text-[11px] font-medium text-dark-on-surface-variant">
                      Active Interventions
                    </p>
                    <p className="text-lg font-semibold text-dark-on-surface tabular-nums mt-0.5">
                      {selectedSchool.interventions}
                    </p>
                  </div>
                </div>

                <div className="bg-navy-rail border border-navy-rail-border rounded-sm p-3 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-dark-on-surface-variant">
                      Risk Classification
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-xs text-[11px] font-semibold uppercase ${
                        selectedSchool.risk === 'high'
                          ? 'bg-light-error-container text-light-on-error-container'
                          : selectedSchool.risk === 'medium'
                          ? 'bg-light-warning-container text-light-on-warning-container'
                          : 'bg-light-tertiary-container text-light-on-tertiary-container'
                      }`}
                    >
                      {selectedSchool.risk} risk
                    </span>
                  </div>
                  <p className="text-xs text-dark-on-surface">
                    Shortages:{' '}
                    <span
                      className={
                        selectedSchool.shortages === 'None reported'
                          ? 'text-emerald-signal'
                          : 'text-amber-signal'
                      }
                    >
                      {selectedSchool.shortages}
                    </span>
                  </p>
                </div>

                {onOpenInterventions && (
                  <button
                    type="button"
                    onClick={() => onOpenInterventions(selectedSchool.id)}
                    className="w-full py-2 px-3 rounded-sm bg-cyan-glow text-navy-rail text-[13px] font-semibold hover:opacity-90 flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow transition-opacity"
                  >
                    <span>Inspect School Cases</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </motion.div>
            ) : selectedCountry ? (
              <motion.div
                key={`country-${selectedCountry.code}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs text-cyan-glow">
                      COUNTRY TELEMETRY · DEMO
                    </span>
                    <h2 className="text-2xl font-semibold text-dark-on-surface mt-0.5">
                      {selectedCountry.name}
                    </h2>
                  </div>
                  <span className="px-2 py-0.5 rounded-xs bg-cyan-glow/15 border border-cyan-glow/30 font-mono text-xs text-cyan-glow whitespace-nowrap shrink-0">
                    {selectedCountry.schoolsCount} Schools
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-navy-rail border border-navy-rail-border rounded-sm p-3">
                    <p className="text-[11px] font-medium text-dark-on-surface-variant">
                      Students Monitored
                    </p>
                    <p className="text-lg font-semibold text-dark-on-surface tabular-nums mt-0.5">
                      {selectedCountry.studentsMonitored.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-navy-rail border border-navy-rail-border rounded-sm p-3">
                    <p className="text-[11px] font-medium text-dark-on-surface-variant">
                      Est. Retention
                    </p>
                    <p className="text-lg font-semibold text-emerald-signal tabular-nums mt-0.5">
                      {selectedCountry.retentionEst}%
                    </p>
                  </div>
                  <div className="bg-navy-rail border border-navy-rail-border rounded-sm p-3">
                    <p className="text-[11px] font-medium text-dark-on-surface-variant">
                      Flagged for Review
                    </p>
                    <p className="text-lg font-semibold text-amber-signal tabular-nums mt-0.5">
                      {selectedCountry.flaggedCount}
                    </p>
                  </div>
                  <div className="bg-navy-rail border border-navy-rail-border rounded-sm p-3">
                    <p className="text-[11px] font-medium text-dark-on-surface-variant">
                      Reusable Materials
                    </p>
                    <p className="text-lg font-semibold text-cyan-glow tabular-nums mt-0.5">
                      {selectedCountry.reusableMaterials.toLocaleString()}
                    </p>
                  </div>
                </div>

                <dl className="bg-navy-rail border border-navy-rail-border rounded-sm p-3 flex flex-col gap-1.5 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-dark-on-surface-variant">Resource availability</dt>
                    <dd className="text-dark-on-surface tabular-nums">
                      {selectedCountry.resourceAvailability}%
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-dark-on-surface-variant">Active resource requests</dt>
                    <dd className="text-dark-on-surface tabular-nums">
                      {selectedCountry.activeRequests}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-dark-on-surface-variant">Active interventions</dt>
                    <dd className="text-dark-on-surface tabular-nums">
                      {selectedCountry.activeInterventions}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-dark-on-surface-variant">Sustainability coverage</dt>
                    <dd className="text-emerald-signal tabular-nums">
                      {selectedCountry.sustainabilityCoverage}%
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => onExploreCountrySchools(selectedCountry.code)}
                  className="w-full py-2 px-3 rounded-sm bg-cyan-glow text-navy-rail text-[13px] font-semibold hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow transition-opacity"
                >
                  Explore {selectedCountry.name} Intelligence
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Compact Map Activity Timeline */}
          <div className="pt-4 border-t border-navy-rail-border">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-dark-on-surface-variant mb-2">
              Recent Network Activity (Demo)
            </h3>
            <ul className="flex flex-col gap-2 text-xs text-dark-on-surface-variant">
              <li>
                <span className="text-emerald-signal font-medium">Confirmed</span> · Transfer #TR-09 at Cebu Coastal High (35 tablets)
              </li>
              <li>
                <span className="text-cyan-glow font-medium">Matched</span> · #RM-12 proposed: 420 Science Textbooks in Rift Valley
              </li>
              <li>
                <span className="text-amber-signal font-medium">Reviewed</span> · Attendance alert at Nakuru Horizon Secondary
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
};
