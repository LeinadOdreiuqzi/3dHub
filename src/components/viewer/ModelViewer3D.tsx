import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  AlertTriangle,
  Camera,
  Grid3x3,
  Layers,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { disposeObject3D, loadModelFromBlob } from '../../lib/model3d';
import type { ModelDimensions, ModelFile, PrinterProfile } from '../../types/models';

interface ModelViewer3DProps {
  file: ModelFile;
  printer?: PrinterProfile;
  onDimensionsComputed?: (dimensions: ModelDimensions) => void;
  onCaptureCover?: (dataUrl: string) => void;
}

const MODEL_COLORS = [
  { label: 'Naranja 3DHub', hex: '#f97316' },
  { label: 'Azul Técnico', hex: '#3b82f6' },
  { label: 'Esmeralda', hex: '#10b981' },
  { label: 'Gris Mate', hex: '#94a3b8' },
  { label: 'Rojo Coral', hex: '#ef4444' },
  { label: 'Blanco PLA', hex: '#e2e8f0' },
];

export function ModelViewer3D({
  file,
  printer,
  onDimensionsComputed,
  onCaptureCover,
}: ModelViewer3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const gridGroupRef = useRef<THREE.Group | null>(null);
  const defaultCameraPosRef = useRef<THREE.Vector3>(new THREE.Vector3(140, 110, 140));
  const defaultTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 20, 0));

  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [colorHex, setColorHex] = useState('#f97316');
  const [dimensions, setDimensions] = useState<ModelDimensions | null>(file.dimensions ?? null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const bedX = printer?.bedXMm ?? 220;
  const bedY = printer?.bedYMm ?? 220;
  const bedZ = printer?.bedZMm ?? 250;

  const exceedsBed =
    dimensions != null &&
    (dimensions.x > bedX || dimensions.y > bedY || dimensions.z > bedZ);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let rafId = 0;

    setLoading(true);
    setError(null);

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#121621');

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 5000);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controlsRef.current = controls;

    // Studio 3-point lighting inspired by Printventory preview studio
    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.6);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(180, 260, 190);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    fillLight.position.set(-160, 110, -140);
    scene.add(fillLight);

    // Print bed grid synced to PrinterProfile
    const bedGroup = new THREE.Group();
    const maxBed = Math.max(bedX, bedY);
    const divisions = Math.max(8, Math.round(maxBed / 10));
    const gridHelper = new THREE.GridHelper(maxBed, divisions, 0x475569, 0x262d3d);
    gridHelper.scale.set(bedX / maxBed, 1, bedY / maxBed);
    bedGroup.add(gridHelper);

    // Bed outline rectangle
    const bedEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(bedX, 0.4, bedY));
    const bedBorder = new THREE.LineSegments(
      bedEdges,
      new THREE.LineBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.65 })
    );
    bedBorder.position.y = 0.2;
    bedGroup.add(bedBorder);
    scene.add(bedGroup);
    gridGroupRef.current = bedGroup;

    // Load STL or 3MF model
    loadModelFromBlob(file.blob, file.format, colorHex, wireframe)
      .then(({ group, dimensions: dims }) => {
        if (cancelled) {
          disposeObject3D(group);
          return;
        }
        scene.add(group);
        modelGroupRef.current = group;
        setDimensions(dims);
        onDimensionsComputed?.(dims);

        const maxDim = Math.max(dims.x, dims.y, dims.z, 25);
        const dist = maxDim * 1.9;
        const target = new THREE.Vector3(0, dims.z * 0.45, 0);
        const camPos = new THREE.Vector3(dist * 0.85, dist * 0.65, dist * 0.95);
        defaultCameraPosRef.current.copy(camPos);
        defaultTargetRef.current.copy(target);

        camera.position.copy(camPos);
        controls.target.copy(target);
        controls.update();
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'No se pudo cargar el archivo 3D.');
        setLoading(false);
      });

    const resizeObserver = new ResizeObserver(() => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    });
    resizeObserver.observe(container);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (modelGroupRef.current) {
        disposeObject3D(modelGroupRef.current);
        modelGroupRef.current = null;
      }
      disposeObject3D(bedGroup);
      controls.dispose();
      renderer.dispose();
      rendererRef.current = null;
      controlsRef.current = null;
      cameraRef.current = null;
    };
    // Re-initialize only when file or bed dimensions change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.id, bedX, bedY]);

  // Live material updates without reloading the mesh
  useEffect(() => {
    const group = modelGroupRef.current;
    if (!group) return;
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.color.set(colorHex);
          m.wireframe = wireframe;
          m.needsUpdate = true;
        }
      });
    });
  }, [colorHex, wireframe]);

  useEffect(() => {
    if (gridGroupRef.current) {
      gridGroupRef.current.visible = showGrid;
    }
  }, [showGrid]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
      controlsRef.current.autoRotateSpeed = 2.2;
    }
  }, [autoRotate]);

  const handleResetView = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.copy(defaultCameraPosRef.current);
    controlsRef.current.target.copy(defaultTargetRef.current);
    controlsRef.current.update();
  };

  const handleSnapshot = () => {
    const renderer = rendererRef.current;
    if (!renderer || !onCaptureCover) return;
    const dataUrl = renderer.domElement.toDataURL('image/webp', 0.88);
    onCaptureCover(dataUrl.startsWith('data:image/webp') ? dataUrl : renderer.domElement.toDataURL('image/jpeg', 0.88));
  };

  return (
    <div className="rounded-2xl border border-surface-200 dark:border-surface-700 overflow-hidden bg-[#121621]">
      {/* Viewport */}
      <div className="relative h-72 sm:h-80 w-full">
        <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#121621]/90 text-xs text-ink-300 gap-2">
            <div className="h-6 w-6 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
            Cargando malla 3D...
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#121621]/95 text-center p-4 gap-2">
            <AlertTriangle className="h-6 w-6 text-rose-400" />
            <p className="text-xs text-rose-300 max-w-xs">{error}</p>
          </div>
        )}

        {/* Dimensions HUD */}
        {dimensions && !loading && !error && (
          <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 pointer-events-none">
            <span className="rounded-lg bg-black/70 backdrop-blur-xs border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-white">
              {dimensions.x} × {dimensions.y} × {dimensions.z} mm
            </span>
            {dimensions.volumeCm3 && (
              <span className="rounded-lg bg-black/70 backdrop-blur-xs border border-white/10 px-2 py-1 text-[11px] text-ink-200">
                ~{dimensions.volumeCm3} cm³
              </span>
            )}
            {exceedsBed && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-500/90 px-2 py-1 text-[11px] font-semibold text-white">
                <AlertTriangle className="h-3 w-3" />
                Excede cama ({bedX}×{bedY}×{bedZ})
              </span>
            )}
          </div>
        )}
      </div>

      {/* Studio Controls */}
      <div className="border-t border-white/10 bg-[#0d1018] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-300">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWireframe((w) => !w)}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 border text-[11px] cursor-pointer transition ${
              wireframe
                ? 'border-brand-500 bg-brand-500/20 text-brand-300'
                : 'border-white/10 hover:border-white/25 text-ink-300'
            }`}
            title="Alternar modo wireframe"
          >
            <Layers className="h-3.5 w-3.5" />
            Wireframe
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 border text-[11px] cursor-pointer transition ${
              showGrid
                ? 'border-brand-500 bg-brand-500/20 text-brand-300'
                : 'border-white/10 hover:border-white/25 text-ink-300'
            }`}
            title={`Cama de referencia (${bedX}×${bedY} mm)`}
          >
            <Grid3x3 className="h-3.5 w-3.5" />
            Cama {bedX}×{bedY}
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((r) => !r)}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 border text-[11px] cursor-pointer transition ${
              autoRotate
                ? 'border-brand-500 bg-brand-500/20 text-brand-300'
                : 'border-white/10 hover:border-white/25 text-ink-300'
            }`}
            title="Auto-rotación"
          >
            <RotateCw className="h-3.5 w-3.5" />
            Girar
          </button>

          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 border border-white/10 hover:border-white/25 text-[11px] text-ink-300 cursor-pointer"
            title="Centrar vista"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Centrar
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {MODEL_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setColorHex(c.hex)}
                className={`h-4 w-4 rounded-full cursor-pointer transition ${
                  colorHex === c.hex ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.hex }}
                title={c.label}
              />
            ))}
          </div>

          {onCaptureCover && !loading && !error && (
            <button
              type="button"
              onClick={handleSnapshot}
              className="inline-flex items-center gap-1 rounded-lg bg-brand-500 hover:bg-brand-600 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer transition"
              title="Guardar esta vista 3D como portada del proyecto"
            >
              <Camera className="h-3.5 w-3.5" />
              Usar como portada
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
