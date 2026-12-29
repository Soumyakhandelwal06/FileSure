import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import CorporateNetworkFallback from './CorporateNetworkFallback.jsx';

function detectWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

// Deterministic seeded PRNG so the constellation always looks balanced & refined.
function createRng(seed = 2026) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

/**
 * Seamless, transparent-background Three.js WebGL corporate-network constellation.
 * Engineered specifically for light pale-blue/white hero canvases (no opaque widget box).
 */
export default function CorporateNetwork3D({
  isSearching = false,
  className = '',
}) {
  const containerRef = useRef(null);
  const searchingRef = useRef(isSearching);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    searchingRef.current = isSearching;
  }, [isSearching]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !detectWebGL()) {
      setFallback(true);
      return undefined;
    }

    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      setFallback(true);
      return undefined;
    }

    const disposables = [];
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    container.appendChild(renderer.domElement);

    const handleContextLost = (event) => {
      event.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    // Scene & camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 0.2, 6.4);

    // Soft daylight-balanced corporate lighting for pale hero background
    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0x315fce, 1.9);
    keyLight.position.set(4, 3.5, 4.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x07885e, 1.35);
    fillLight.position.set(-4, -1.5, 3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xeff5fd, 1.4);
    rimLight.position.set(0, 4, -3);
    scene.add(rimLight);

    const root = new THREE.Group();
    scene.add(root);

    // 1. Subtle architectural central polyhedron (translucent royal blue glass + navy edges)
    const coreGeo = new THREE.IcosahedronGeometry(0.72, 0);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x315fce,
      metalness: 0.08,
      roughness: 0.16,
      transparent: true,
      opacity: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.14,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    root.add(coreMesh);
    disposables.push(coreGeo, coreMat);

    const coreEdgesGeo = new THREE.EdgesGeometry(coreGeo);
    const coreEdgesMat = new THREE.LineBasicMaterial({
      color: 0x10243a,
      transparent: true,
      opacity: 0.42,
    });
    const coreEdges = new THREE.LineSegments(coreEdgesGeo, coreEdgesMat);
    coreEdges.scale.setScalar(1.01);
    root.add(coreEdges);
    disposables.push(coreEdgesGeo, coreEdgesMat);

    // Secondary crisp emerald inner nucleus
    const innerGeo = new THREE.OctahedronGeometry(0.24, 0);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x07885e,
      metalness: 0.15,
      roughness: 0.25,
      transparent: true,
      opacity: 0.9,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    root.add(innerMesh);
    disposables.push(innerGeo, innerMat);

    // 2. Two delicate orbital rings (royal blue & emerald)
    const ringGeo1 = new THREE.TorusGeometry(1.78, 0.0085, 8, 96);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0x315fce,
      transparent: true,
      opacity: 0.24,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.set(Math.PI * 0.44, Math.PI * 0.1, -0.22);
    root.add(ring1);
    disposables.push(ringGeo1, ringMat1);

    const ringGeo2 = new THREE.TorusGeometry(2.28, 0.007, 8, 96);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0x07885e,
      transparent: true,
      opacity: 0.22,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.set(Math.PI * 0.36, -Math.PI * 0.24, 0.3);
    root.add(ring2);
    disposables.push(ringGeo2, ringMat2);

    // 3. Instanced entity nodes (varied sizes, navy/blue/emerald palette)
    const rng = createRng(1337);
    const nodeCount = 28;
    const nodeData = [];

    for (let i = 0; i < nodeCount; i += 1) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = 1.38 + rng() * 1.25;

      const x = radius * Math.sin(phi) * Math.cos(theta) * 1.38;
      const y = radius * Math.cos(phi) * 0.78;
      const z = radius * Math.sin(phi) * Math.sin(theta) * 0.88;
      const scale = i % 6 === 0 ? 1.35 : i % 3 === 0 ? 0.96 : 0.62 + rng() * 0.32;
      const role = i % 4 === 0 ? 'emerald' : i % 5 === 0 ? 'navy' : 'blue';

      nodeData.push({
        base: new THREE.Vector3(x, y, z),
        pos: new THREE.Vector3(x, y, z),
        phase: rng() * Math.PI * 2,
        speed: 0.28 + rng() * 0.38,
        scale,
        role,
      });
    }

    const nodeGeo = new THREE.SphereGeometry(0.08, 16, 16);
    const nodeMat = new THREE.MeshStandardMaterial({
      roughness: 0.28,
      metalness: 0.14,
    });
    const nodeInstances = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);

    const navyColor = new THREE.Color(0x10243a);
    const blueColor = new THREE.Color(0x315fce);
    const emeraldColor = new THREE.Color(0x07885e);
    const dummy = new THREE.Object3D();

    nodeData.forEach((node, index) => {
      dummy.position.copy(node.base);
      dummy.scale.setScalar(node.scale);
      dummy.updateMatrix();
      nodeInstances.setMatrixAt(index, dummy.matrix);
      nodeInstances.setColorAt(
        index,
        node.role === 'emerald'
          ? emeraldColor
          : node.role === 'navy'
            ? navyColor
            : blueColor
      );
    });
    nodeInstances.instanceMatrix.needsUpdate = true;
    if (nodeInstances.instanceColor) nodeInstances.instanceColor.needsUpdate = true;
    root.add(nodeInstances);
    disposables.push(nodeGeo, nodeMat);

    // 4. Thin connecting graph edges (NormalBlending so lines stay crisp on light bg!)
    const edgePairs = [];
    for (let i = 0; i < nodeCount; i += 1) {
      if (nodeData[i].base.length() < 2.2) {
        edgePairs.push({ a: -1, b: i, isEmerald: nodeData[i].role === 'emerald' });
      }
      for (let j = i + 1; j < nodeCount; j += 1) {
        const dist = nodeData[i].base.distanceTo(nodeData[j].base);
        if (dist < 1.72) {
          edgePairs.push({
            a: i,
            b: j,
            isEmerald: nodeData[i].role === 'emerald' && nodeData[j].role !== 'blue',
          });
        }
      }
    }

    const linePositions = new Float32Array(edgePairs.length * 6);
    const lineColors = new Float32Array(edgePairs.length * 6);
    const edgeBlue = new THREE.Color(0x315fce);
    const edgeEmerald = new THREE.Color(0x07885e);

    edgePairs.forEach((edge, idx) => {
      const c = edge.isEmerald ? edgeEmerald : edgeBlue;
      for (let v = 0; v < 2; v += 1) {
        const offset = idx * 6 + v * 3;
        lineColors[offset] = c.r;
        lineColors[offset + 1] = c.g;
        lineColors[offset + 2] = c.b;
      }
    });

    const linesGeo = new THREE.BufferGeometry();
    linesGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    linesGeo.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));
    const linesMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const lineSegments = new THREE.LineSegments(linesGeo, linesMat);
    root.add(lineSegments);
    disposables.push(linesGeo, linesMat);

    // 5. Delicate subtle particles
    const particleCount = 48;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const r = 2.0 + rng() * 1.9;
      const theta = rng() * Math.PI * 2;
      const y = (rng() - 0.5) * 2.6;
      particlePositions[i * 3] = Math.cos(theta) * r;
      particlePositions[i * 3 + 1] = y;
      particlePositions[i * 3 + 2] = Math.sin(theta) * r * 0.6;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x315fce,
      size: 0.036,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    root.add(particles);
    disposables.push(particleGeo, particleMat);

    // Smooth pointer-responsive parallax
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const onPointerMove = (event) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.targetX = THREE.MathUtils.clamp(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -1,
        1
      );
      pointer.targetY = THREE.MathUtils.clamp(
        ((event.clientY - rect.top) / rect.height) * 2 - 1,
        -1,
        1
      );
    };
    const onPointerLeave = () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    let isVisible = true;
    let isTabActive = !document.hidden;
    let frameId = null;
    let elapsed = 0;
    let lastTime = performance.now();

    const updateEdges = () => {
      const posAttr = linesGeo.getAttribute('position');
      for (let i = 0; i < edgePairs.length; i += 1) {
        const { a, b } = edgePairs[i];
        const pa = a === -1 ? { x: 0, y: 0, z: 0 } : nodeData[a].pos;
        const pb = nodeData[b].pos;
        const offset = i * 6;
        linePositions[offset] = pa.x;
        linePositions[offset + 1] = pa.y;
        linePositions[offset + 2] = pa.z;
        linePositions[offset + 3] = pb.x;
        linePositions[offset + 4] = pb.y;
        linePositions[offset + 5] = pb.z;
      }
      posAttr.needsUpdate = true;
    };

    const renderFrame = (now) => {
      frameId = null;
      if (!isVisible || !isTabActive) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt * (searchingRef.current ? 1.45 : 1.0);

      pointer.x += (pointer.targetX - pointer.x) * 0.05;
      pointer.y += (pointer.targetY - pointer.y) * 0.05;

      root.rotation.y = elapsed * 0.11 + pointer.x * 0.28;
      root.rotation.x = Math.sin(elapsed * 0.16) * 0.06 + pointer.y * 0.16;

      coreMesh.rotation.y = -elapsed * 0.18;
      coreMesh.rotation.x = elapsed * 0.11;
      coreEdges.rotation.copy(coreMesh.rotation);
      innerMesh.rotation.y = elapsed * 0.35;
      innerMesh.rotation.z = elapsed * 0.2;

      ring1.rotation.z = -0.22 + elapsed * 0.06;
      ring2.rotation.z = 0.3 - elapsed * 0.045;
      particles.rotation.y = -elapsed * 0.03;

      nodeData.forEach((node, index) => {
        const drift = Math.sin(elapsed * node.speed + node.phase) * 0.06;
        node.pos.set(
          node.base.x + drift * 0.5,
          node.base.y + Math.cos(elapsed * node.speed * 0.8 + node.phase) * 0.055,
          node.base.z + drift * 0.35
        );
        dummy.position.copy(node.pos);
        const pulse =
          searchingRef.current && node.role === 'emerald'
            ? node.scale * (1 + Math.sin(elapsed * 2.8 + node.phase) * 0.1)
            : node.scale;
        dummy.scale.setScalar(pulse);
        dummy.updateMatrix();
        nodeInstances.setMatrixAt(index, dummy.matrix);
      });
      nodeInstances.instanceMatrix.needsUpdate = true;

      linesMat.opacity = searchingRef.current ? 0.34 : 0.24;
      updateEdges();

      camera.position.x = pointer.x * 0.22;
      camera.position.y = 0.2 - pointer.y * 0.16;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(renderFrame);
    };

    const startLoop = () => {
      if (frameId === null && isVisible && isTabActive) {
        lastTime = performance.now();
        frameId = requestAnimationFrame(renderFrame);
      }
    };
    const stopLoop = () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    const onVisibilityChange = () => {
      isTabActive = !document.hidden;
      if (isTabActive) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    startLoop();

    return () => {
      stopLoop();
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      disposables.forEach((item) => item.dispose?.());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return <CorporateNetworkFallback className={className} />;
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full cursor-grab select-none active:cursor-grabbing ${className}`}
      aria-hidden="true"
    />
  );
}
