"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { RotateCcw, Box, Layers, RefreshCw, ZoomIn, ZoomOut } from "lucide-react";
import { useTheme } from "@/lib/theme-context";

interface ModelViewerProps {
  file?: File | null;
  fileUrl?: string | null;
  fileBuffer?: ArrayBuffer | null;
  defaultColor?: string;
  dimensions?: { x: number; y: number; z: number };
  title?: string;
  onModelLoaded?: (specs: { x: number; y: number; z: number; volumeCm3: number; triangles: number }) => void;
}

export default function ModelViewer({
  file,
  fileBuffer,
  defaultColor = "#DC143C",
  dimensions: propDimensions = { x: 120, y: 120, z: 140 },
  title = "3D preview",
  onModelLoaded,
}: ModelViewerProps) {
  const { theme } = useTheme();
  const mountRef = useRef<HTMLDivElement>(null);
  const [wireframe, setWireframe] = useState(false);
  const [activeColor, setActiveColor] = useState(defaultColor);
  const [isRotating, setIsRotating] = useState(true);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [modelSpecs, setModelSpecs] = useState({
    x: propDimensions.x,
    y: propDimensions.y,
    z: propDimensions.z,
    triangles: 24580,
    volumeCm3: 185.4,
  });

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  const colors = [
    { name: "Crimson Red", hex: "#DC143C" },
    { name: "Obsidian Black", hex: "#171617" },
    { name: "Studio Slate", hex: "#4B5563" },
    { name: "Off-White", hex: "#F5F5F5" },
    { name: "Cobalt Blue", hex: "#2563EB" },
  ];

  const setupGeometry = (
    geometry: THREE.BufferGeometry,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera
  ) => {
    if (meshRef.current) {
      scene.remove(meshRef.current);
      meshRef.current.geometry.dispose();
      (meshRef.current.material as THREE.Material).dispose();
      meshRef.current = null;
    }

    geometry.computeVertexNormals();
    geometry.center();
    geometry.computeBoundingBox();

    const box = geometry.boundingBox || new THREE.Box3();
    const size = new THREE.Vector3();
    box.getSize(size);

    const dimX = Math.round(size.x) || 120;
    const dimY = Math.round(size.y) || 120;
    const dimZ = Math.round(size.z) || 140;
    const triangleCount = geometry.attributes.position
      ? Math.round(geometry.attributes.position.count / 3)
      : 24000;
    const estVol = Math.round(((dimX * dimY * dimZ) / 1000) * 0.38 * 10) / 10;

    const specs = {
      x: dimX,
      y: dimY,
      z: dimZ,
      triangles: triangleCount,
      volumeCm3: estVol,
    };
    setModelSpecs(specs);
    if (onModelLoaded) onModelLoaded(specs);

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(activeColor),
      roughness: 0.35,
      metalness: 0.25,
      wireframe: wireframe,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(0, 0, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    meshRef.current = mesh;

    if (gridRef.current) {
      gridRef.current.position.y = -size.y / 2;
    }

    const maxDim = Math.max(size.x, size.y, size.z, 50);
    camera.position.set(maxDim * 0.9, maxDim * 0.7, maxDim * 1.5);
    camera.lookAt(0, 0, 0);
  };

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || 420;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(theme === "dark" ? 0x1b1a1c : 0xf8f8f8);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 2000);
    camera.position.set(45, 35, 90);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1.4);
    mainLight.position.set(80, 120, 80);
    mainLight.castShadow = true;
    scene.add(mainLight);

    const rimLight = new THREE.DirectionalLight(0xdc143c, 1.0);
    rimLight.position.set(-80, 40, -60);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x94a3b8, 0.6);
    fillLight.position.set(0, -60, 40);
    scene.add(fillLight);

    const gridHelper = new THREE.GridHelper(
      160,
      16,
      0xdc143c,
      theme === "dark" ? 0x2f2e32 : 0xdedee0
    );
    gridHelper.position.y = -22;
    scene.add(gridHelper);
    gridRef.current = gridHelper;

    if (file && file.name.toLowerCase().endsWith(".stl")) {
      setIsLoadingModel(true);
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const buffer = ev.target?.result as ArrayBuffer;
          const loader = new STLLoader();
          const geometry = loader.parse(buffer);
          setupGeometry(geometry, scene, camera);
        } catch (err) {
          console.error("Failed to parse STL file:", err);
        } finally {
          setIsLoadingModel(false);
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (fileBuffer) {
      try {
        const loader = new STLLoader();
        const geometry = loader.parse(fileBuffer);
        setupGeometry(geometry, scene, camera);
      } catch (err) {
        console.error("Failed to parse buffer:", err);
      }
    } else {
      const defaultGeometry = new THREE.TorusKnotGeometry(18, 5.5, 96, 24);
      setupGeometry(defaultGeometry, scene, camera);
    }

    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging || !meshRef.current) return;
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;
      meshRef.current.rotation.y += deltaX * 0.01;
      meshRef.current.rotation.x += deltaY * 0.01;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!cameraRef.current) return;
      const cam = cameraRef.current;
      const zoomFactor = e.deltaY * 0.05;
      cam.position.z = Math.max(20, Math.min(cam.position.z + zoomFactor, 300));
    };

    const domElement = renderer.domElement;
    domElement.addEventListener("mousedown", onMouseDown);
    domElement.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (meshRef.current && isRotating && !isDragging) {
        meshRef.current.rotation.y += 0.007;
      }
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!mountRef.current) return;
      const newWidth = mountRef.current.clientWidth;
      const newHeight = mountRef.current.clientHeight;
      if (newWidth > 0 && newHeight > 0) {
        camera.aspect = newWidth / newHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(newWidth, newHeight);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      domElement.removeEventListener("mousedown", onMouseDown);
      domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      renderer.dispose();
    };
  }, [file, fileBuffer]);

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(
        theme === "dark" ? 0x1b1a1c : 0xf8f8f8
      );
    }
  }, [theme]);

  useEffect(() => {
    if (meshRef.current) {
      const mat = meshRef.current.material as THREE.MeshStandardMaterial;
      mat.color.set(activeColor);
      mat.wireframe = wireframe;
    }
  }, [activeColor, wireframe]);

  const handleReset = () => {
    if (meshRef.current) {
      meshRef.current.rotation.set(0, 0, 0);
    }
    if (cameraRef.current) {
      const maxDim = Math.max(modelSpecs.x, modelSpecs.y, modelSpecs.z, 50);
      cameraRef.current.position.set(maxDim * 0.9, maxDim * 0.7, maxDim * 1.5);
      cameraRef.current.lookAt(0, 0, 0);
    }
  };

  const handleZoom = (delta: number) => {
    if (cameraRef.current) {
      cameraRef.current.position.z = Math.max(
        20,
        Math.min(cameraRef.current.position.z + delta, 300)
      );
    }
  };

  return (
    <div className="relative rounded-[24px] overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-input)] flex flex-col w-full h-[360px] sm:h-[400px]">
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 bg-[var(--bg-surface)]/95 backdrop-blur-sm px-3 min-h-[44px] rounded-full border border-[var(--border-subtle)] text-xs text-[var(--ink)] max-w-[42%] sm:max-w-[55%]">
          <Box className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <span className="hidden sm:inline font-semibold truncate">{title}</span>
          {isLoadingModel && (
            <span className="text-[11px] text-[var(--ink-muted)] animate-pulse shrink-0">
              Reading...
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleZoom(-15)}
            className="w-11 h-11 rounded-full bg-[var(--bg-surface)]/95 text-[var(--ink)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] flex items-center justify-center"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(15)}
            className="w-11 h-11 rounded-full bg-[var(--bg-surface)]/95 text-[var(--ink)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] flex items-center justify-center"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setWireframe(!wireframe)}
            className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${
              wireframe
                ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                : "bg-[var(--bg-surface)]/95 text-[var(--ink)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]"
            }`}
            title="Wireframe view"
            aria-label="Toggle wireframe"
          >
            <Layers className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsRotating(!isRotating)}
            className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${
              isRotating
                ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                : "bg-[var(--bg-surface)]/95 text-[var(--ink)] border-[var(--border-subtle)]"
            }`}
            title="Toggle rotation"
            aria-label="Toggle auto rotation"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="w-11 h-11 rounded-full bg-[var(--bg-surface)]/95 text-[var(--ink)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] flex items-center justify-center"
            title="Reset view"
            aria-label="Reset camera view"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={mountRef}
        className="flex-1 w-full h-full cursor-grab active:cursor-grabbing min-h-[260px]"
      />

      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 bg-[var(--bg-surface)]/95 backdrop-blur-sm px-2.5 py-1.5 rounded-full border border-[var(--border-subtle)]">
          {colors.map((c) => (
            <button
              key={c.hex}
              type="button"
              onClick={() => setActiveColor(c.hex)}
              className={`w-5 h-5 rounded-full border transition-transform ${
                activeColor === c.hex
                  ? "scale-110 border-[var(--accent)] ring-2 ring-[var(--accent)]/30"
                  : "border-[var(--border-strong)] hover:scale-105"
              }`}
              style={{ backgroundColor: c.hex }}
              title={c.name}
              aria-label={`Preview color ${c.name}`}
            />
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-2 bg-[var(--bg-surface)]/95 backdrop-blur-sm px-3 py-1.5 rounded-full border border-[var(--border-subtle)] text-xs text-[var(--ink-muted)]">
          <span>
            <strong className="text-[var(--ink)]">
              {modelSpecs.x}×{modelSpecs.y}×{modelSpecs.z}
            </strong>{" "}
            mm
          </span>
          <span>•</span>
          <span>
            <strong className="text-[var(--ink)]">{modelSpecs.volumeCm3}</strong> cm³
          </span>
        </div>
      </div>
    </div>
  );
}
