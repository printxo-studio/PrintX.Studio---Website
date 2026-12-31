"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { RotateCcw, Box, Layers, RefreshCw, ZoomIn, ZoomOut } from "lucide-react";
import type { ProductColorConfig } from "@/lib/bambu-colors";

interface ModelViewerProps {
  file?: File | null;
  fileUrl?: string | null;
  fileBuffer?: ArrayBuffer | null;
  defaultColor?: string;
  selectedColorHex?: string | null;
  colorConfig?: ProductColorConfig;
  dimensions?: { x: number; y: number; z: number };
  title?: string;
  onModelLoaded?: (specs: { x: number; y: number; z: number; volumeCm3: number; triangles: number }) => void;
}

export default function ModelViewer({
  file,
  fileUrl,
  fileBuffer,
  defaultColor = "#FFFFFF",
  selectedColorHex,
  colorConfig,
  dimensions: propDimensions = { x: 120, y: 120, z: 140 },
  title = "3D preview",
  onModelLoaded,
}: ModelViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [wireframe, setWireframe] = useState(false);
  const [activeColor, setActiveColor] = useState(selectedColorHex || defaultColor);
  const [isRotating, setIsRotating] = useState(true);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [hasLoadedActualModel, setHasLoadedActualModel] = useState(false);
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
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const rotatingRef = useRef(isRotating);

  useEffect(() => {
    rotatingRef.current = isRotating;
  }, [isRotating]);

  useEffect(() => {
    if (selectedColorHex) {
      setActiveColor(selectedColorHex);
    } else if (defaultColor) {
      setActiveColor(defaultColor);
    }
  }, [selectedColorHex, defaultColor]);

  // Quick Bambu Lab swatches only for standalone viewer (e.g. Custom Print without a fixed colorConfig)
  const fallbackBambuSwatches = [
    { name: "Jade White", hex: "#FFFFFF" },
    { name: "Black", hex: "#000000" },
    { name: "Red", hex: "#C12E1F" },
    { name: "Bambu Green", hex: "#00AE42" },
    { name: "Cobalt Blue", hex: "#0056B8" },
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

    // Matte studio material with zero environment reflections
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(activeColor),
      roughness: 0.68,
      metalness: 0.05,
      envMapIntensity: 0,
      wireframe,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(0, 0, 0);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    scene.add(mesh);
    meshRef.current = mesh;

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
    scene.background = new THREE.Color(0xffffff);
    scene.environment = null;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 2000);
    camera.position.set(45, 35, 90);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setClearColor(0xffffff, 1);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = false;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Balanced neutral white studio lighting for clear model visibility on #FFFFFF
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.95);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(80, 120, 90);
    keyLight.castShadow = false;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf8fafc, 0.65);
    fillLight.position.set(-80, 30, -60);
    fillLight.castShadow = false;
    scene.add(fillLight);

    const bottomFill = new THREE.DirectionalLight(0xf1f5f9, 0.45);
    bottomFill.position.set(0, -80, 40);
    bottomFill.castShadow = false;
    scene.add(bottomFill);

    let isCancelled = false;

    if (file && file.name.toLowerCase().endsWith(".stl")) {
      setIsLoadingModel(true);
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (isCancelled) return;
        try {
          const buffer = ev.target?.result as ArrayBuffer;
          const loader = new STLLoader();
          const geometry = loader.parse(buffer);
          setHasLoadedActualModel(true);
          setupGeometry(geometry, scene, camera);
        } catch (err) {
          console.error("Failed to parse STL file:", err);
        } finally {
          if (!isCancelled) setIsLoadingModel(false);
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (fileBuffer) {
      try {
        const loader = new STLLoader();
        const geometry = loader.parse(fileBuffer);
        setHasLoadedActualModel(true);
        setupGeometry(geometry, scene, camera);
      } catch (err) {
        console.error("Failed to parse buffer:", err);
      }
    } else if (fileUrl) {
      setIsLoadingModel(true);
      const loader = new STLLoader();
      loader.load(
        fileUrl,
        (geometry) => {
          if (isCancelled) return;
          setHasLoadedActualModel(true);
          setupGeometry(geometry, scene, camera);
          setIsLoadingModel(false);
        },
        undefined,
        (err) => {
          if (isCancelled) return;
          console.error("Failed to load remote STL URL:", err);
          setHasLoadedActualModel(false);
          const defaultGeometry = new THREE.TorusKnotGeometry(18, 5.5, 96, 24);
          setupGeometry(defaultGeometry, scene, camera);
          setIsLoadingModel(false);
        }
      );
    } else {
      setHasLoadedActualModel(false);
      const defaultGeometry = new THREE.TorusKnotGeometry(18, 5.5, 96, 24);
      setupGeometry(defaultGeometry, scene, camera);
    }

    let dragMode: "none" | "rotate" | "pan" = "none";
    let previousMousePosition = { x: 0, y: 0 };

    const onMouseDown = (e: MouseEvent) => {
      dragMode = e.button === 2 || e.shiftKey ? "pan" : "rotate";
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (dragMode === "none" || !meshRef.current) return;
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;
      if (dragMode === "rotate") {
        meshRef.current.rotation.y += deltaX * 0.01;
        meshRef.current.rotation.x += deltaY * 0.01;
      } else if (dragMode === "pan" && cameraRef.current) {
        cameraRef.current.position.x -= deltaX * 0.2;
        cameraRef.current.position.y += deltaY * 0.2;
      }
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      dragMode = "none";
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        dragMode = "rotate";
        previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2) {
        dragMode = "pan";
        previousMousePosition = {
          x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
        };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (dragMode === "none" || !meshRef.current) return;
      if (e.touches.length === 1 && dragMode === "rotate") {
        const dx = e.touches[0].clientX - previousMousePosition.x;
        const dy = e.touches[0].clientY - previousMousePosition.y;
        meshRef.current.rotation.y += dx * 0.01;
        meshRef.current.rotation.x += dy * 0.01;
        previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2 && dragMode === "pan" && cameraRef.current) {
        const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        cameraRef.current.position.x -= (cx - previousMousePosition.x) * 0.2;
        cameraRef.current.position.y += (cy - previousMousePosition.y) * 0.2;
        previousMousePosition = { x: cx, y: cy };
      }
    };

    const onTouchEnd = () => {
      dragMode = "none";
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!cameraRef.current) return;
      const cam = cameraRef.current;
      const zoomFactor = e.deltaY * 0.05;
      cam.position.z = Math.max(20, Math.min(cam.position.z + zoomFactor, 350));
    };

    const domElement = renderer.domElement;
    domElement.addEventListener("mousedown", onMouseDown);
    domElement.addEventListener("contextmenu", onContextMenu);
    domElement.addEventListener("wheel", onWheel, { passive: false });
    domElement.addEventListener("touchstart", onTouchStart, { passive: true });
    domElement.addEventListener("touchmove", onTouchMove, { passive: true });
    domElement.addEventListener("touchend", onTouchEnd);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (meshRef.current && rotatingRef.current && dragMode === "none") {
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
      isCancelled = true;
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      domElement.removeEventListener("mousedown", onMouseDown);
      domElement.removeEventListener("contextmenu", onContextMenu);
      domElement.removeEventListener("wheel", onWheel);
      domElement.removeEventListener("touchstart", onTouchStart);
      domElement.removeEventListener("touchmove", onTouchMove);
      domElement.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      renderer.dispose();
    };
  }, [file, fileUrl, fileBuffer]);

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
        Math.min(cameraRef.current.position.z + delta, 350)
      );
    }
  };

  return (
    <div className="relative rounded-[24px] overflow-hidden border border-[var(--border-subtle)] bg-[#FFFFFF] flex flex-col w-full h-[360px] sm:h-[400px]">
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 bg-white/95 backdrop-blur-sm px-3 min-h-[44px] rounded-full border border-[var(--border-subtle)] text-xs text-[var(--ink)] max-w-[42%] sm:max-w-[55%]">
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
            className="w-11 h-11 rounded-full bg-white/95 text-[var(--ink)] border border-[var(--border-subtle)] hover:bg-[var(--bg-canvas)] flex items-center justify-center"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(15)}
            className="w-11 h-11 rounded-full bg-white/95 text-[var(--ink)] border border-[var(--border-subtle)] hover:bg-[var(--bg-canvas)] flex items-center justify-center"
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
                : "bg-white/95 text-[var(--ink)] border-[var(--border-subtle)] hover:bg-[var(--bg-canvas)]"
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
                : "bg-white/95 text-[var(--ink)] border-[var(--border-subtle)] hover:bg-[var(--bg-canvas)]"
            }`}
            title="Toggle rotation"
            aria-label="Toggle auto rotation"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="w-11 h-11 rounded-full bg-white/95 text-[var(--ink)] border border-[var(--border-subtle)] hover:bg-[var(--bg-canvas)] flex items-center justify-center"
            title="Reset view"
            aria-label="Reset camera view"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={mountRef}
        className="flex-1 w-full h-full cursor-grab active:cursor-grabbing min-h-[260px] bg-[#FFFFFF]"
      />

      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 bg-white/95 backdrop-blur-sm px-2.5 py-1.5 rounded-full border border-[var(--border-subtle)] text-xs text-[var(--ink)]">
          {colorConfig?.mode === "SINGLE" ? (
            <span className="inline-flex items-center gap-1.5 px-1 font-medium">
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                style={{ backgroundColor: colorConfig.singleColorHex || activeColor }}
              />
              <span>{colorConfig.singleColorName || "Fixed colour"}</span>
            </span>
          ) : colorConfig?.mode === "MULTICOLOUR" ? (
            <span className="inline-flex items-center gap-1.5 px-1 font-medium">
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                style={{
                  background:
                    "conic-gradient(#C12E1F, #FF6A13, #FEC600, #00AE42, #0086D6, #5E43B7, #C12E1F)",
                }}
              />
              <span>{colorConfig.multicolourLabel || "Multicolour"}</span>
            </span>
          ) : colorConfig?.mode === "CUSTOM" ? (
            <span className="inline-flex items-center gap-1.5 px-1 font-medium">
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/25 shrink-0"
                style={{ backgroundColor: activeColor }}
              />
              <span>Bambu Lab preview</span>
            </span>
          ) : (
            fallbackBambuSwatches.map((c) => (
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
                title={`Bambu ${c.name}`}
                aria-label={`Preview color ${c.name}`}
              />
            ))
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-full border border-[var(--border-subtle)] text-xs text-[var(--ink-muted)]">
          {hasLoadedActualModel || !colorConfig ? (
            <>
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
            </>
          ) : (
            <span>Generic 3D preview • {propDimensions.x}×{propDimensions.y}×{propDimensions.z} mm</span>
          )}
        </div>
      </div>
    </div>
  );
}
