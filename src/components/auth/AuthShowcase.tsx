"use client";

import { useEffect, useRef } from "react";

/**
 * The sign-in page's Three.js scene: two interlocking machined gears turning
 * at their true ratio, ringed by drifting particles, tilting towards the
 * pointer. Decorative only (aria-hidden).
 *
 * - Three.js is loaded in the browser after the page is up, so it never
 *   delays the form or other pages.
 * - Colours come from the design tokens (CSS variables), not literals.
 * - Reduced motion: one still frame. Hidden tab: the loop stops.
 * - No WebGL: nothing is drawn and the CSS gradient behind stays.
 */
export function AuthShowcase({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    void import("three").then((THREE) => {
      if (disposed) return;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        return; // No WebGL: the gradient stays.
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.style.display = "block";
      element.appendChild(renderer.domElement);

      const css = getComputedStyle(document.documentElement);
      const token = (name: string) => new THREE.Color(css.getPropertyValue(name).trim());
      const brand = token("--color-brand");
      const accent = token("--color-accent");
      const surface = token("--color-surface");
      const info = token("--color-info");

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.set(0, 0, 11);

      scene.add(new THREE.HemisphereLight(surface, brand, 0.7));
      const key = new THREE.DirectionalLight(surface, 1.5);
      key.position.set(4, 6, 8);
      scene.add(key);
      const rim = new THREE.PointLight(accent, 40, 30);
      rim.position.set(-5, -3, 4);
      scene.add(rim);
      const fill = new THREE.PointLight(info, 25, 30);
      fill.position.set(6, -4, -2);
      scene.add(fill);

      const rig = new THREE.Group();
      scene.add(rig);

      const steel = new THREE.MeshStandardMaterial({ color: surface.clone().lerp(brand, 0.5), metalness: 0.9, roughness: 0.34 });
      const darkSteel = new THREE.MeshStandardMaterial({ color: brand.clone().lerp(surface, 0.25), metalness: 0.8, roughness: 0.35 });
      const accentEdge = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.55 });

      /** A gear outline: `teeth` trapezoid teeth around a disc, with a bore and lightening holes. */
      function gearGeometry(teeth: number, radius: number, depth: number) {
        const toothDepth = 0.28;
        const outer = radius + toothDepth / 2;
        const root = radius - toothDepth / 2;
        const shape = new THREE.Shape();
        const step = (Math.PI * 2) / teeth;
        for (let i = 0; i < teeth; i += 1) {
          const a = i * step;
          const points: Array<[number, number]> = [
            [root, a],
            [outer, a + step * 0.18],
            [outer, a + step * 0.42],
            [root, a + step * 0.6],
          ];
          points.forEach(([r, angle], j) => {
            const x = Math.cos(angle) * r;
            const y = Math.sin(angle) * r;
            if (i === 0 && j === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
          });
          shape.absarc(0, 0, root, a + step * 0.6, a + step, false);
        }
        const bore = new THREE.Path();
        bore.absarc(0, 0, radius * 0.18, 0, Math.PI * 2, true);
        shape.holes.push(bore);
        const holes = 5;
        for (let i = 0; i < holes; i += 1) {
          const angle = (i / holes) * Math.PI * 2;
          const hole = new THREE.Path();
          hole.absarc(Math.cos(angle) * radius * 0.55, Math.sin(angle) * radius * 0.55, radius * 0.16, 0, Math.PI * 2, true);
          shape.holes.push(hole);
        }
        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: true,
          bevelThickness: 0.06,
          bevelSize: 0.04,
          bevelSegments: 2,
          curveSegments: 10,
        });
        geometry.center();
        return geometry;
      }

      // Same tooth size on both gears, so they mesh: radius ∝ teeth.
      const bigTeeth = 24;
      const smallTeeth = 14;
      const toothSize = 0.1;
      const bigRadius = bigTeeth * toothSize;
      const smallRadius = smallTeeth * toothSize;
      const bigGeometry = gearGeometry(bigTeeth, bigRadius, 0.5);
      const smallGeometry = gearGeometry(smallTeeth, smallRadius, 0.42);

      const big = new THREE.Mesh(bigGeometry, steel);
      const small = new THREE.Mesh(smallGeometry, darkSteel);
      const bigEdges = new THREE.LineSegments(new THREE.EdgesGeometry(bigGeometry, 30), accentEdge);
      const smallEdges = new THREE.LineSegments(new THREE.EdgesGeometry(smallGeometry, 30), accentEdge);
      big.add(bigEdges);
      small.add(smallEdges);
      const centreDistance = bigRadius + smallRadius;
      const pairAngle = -0.6;
      big.position.set(-centreDistance * 0.38, 0.35, 0);
      small.position.set(
        big.position.x + Math.cos(pairAngle) * centreDistance,
        big.position.y + Math.sin(pairAngle) * centreDistance,
        0.05,
      );
      // Offset the small gear by half a tooth so the teeth interlock.
      const smallPhase = Math.PI / smallTeeth;
      rig.add(big, small);

      // A ring of particles, drifting around the pair.
      const count = 900;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 3.6 + Math.random() * 2.4;
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = Math.sin(angle) * radius * 0.55 + (Math.random() - 0.5) * 0.8;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 3;
      }
      const dustGeometry = new THREE.BufferGeometry();
      dustGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const dustMaterial = new THREE.PointsMaterial({
        color: accent,
        size: 0.045,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const dust = new THREE.Points(dustGeometry, dustMaterial);
      dust.rotation.x = -0.35;
      scene.add(dust);

      // The gears sit towards the reading end, away from the text at the reading start.
      const endSide = document.documentElement.dir === "rtl" ? -1 : 1;
      const base = { x: 0, y: 0 };

      const pointer = { x: 0, y: 0 };
      const onPointer = (event: PointerEvent) => {
        const box = element.getBoundingClientRect();
        pointer.x = ((event.clientX - box.left) / box.width - 0.5) * 2;
        pointer.y = ((event.clientY - box.top) / box.height - 0.5) * 2;
      };

      const resize = () => {
        const { width, height } = element.getBoundingClientRect();
        if (width === 0 || height === 0) return;
        renderer.setSize(width, height, false);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        camera.aspect = width / height;
        camera.position.z = camera.aspect < 1 ? 11 / Math.max(camera.aspect, 0.55) : 11;
        camera.updateProjectionMatrix();
        // Tall desktop panel: upper end corner, above the headline. Wide phone band: the end side.
        const tall = camera.aspect < 1.1;
        rig.scale.setScalar(tall ? 0.6 : 0.68);
        base.x = endSide * (tall ? 0.45 : 1.9);
        base.y = tall ? 1.15 : 0.45;
        rig.position.x = base.x;
      };

      const ratio = bigTeeth / smallTeeth;
      const pose = (seconds: number) => {
        const turn = seconds * 0.22;
        big.rotation.z = turn;
        small.rotation.z = -turn * ratio + smallPhase;
        dust.rotation.z = seconds * 0.03;
        rig.rotation.x += (pointer.y * 0.25 - 0.18 - rig.rotation.x) * 0.05;
        rig.rotation.y += (pointer.x * 0.35 + 0.35 - rig.rotation.y) * 0.05;
        rig.position.y = base.y + Math.sin(seconds * 0.6) * 0.08;
      };

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
      const clock = new THREE.Timer();
      const frame = (time?: number) => {
        clock.update(time);
        pose(clock.getElapsed());
        renderer.render(scene, camera);
      };
      const start = () => {
        if (reduced.matches || document.hidden) {
          renderer.setAnimationLoop(null);
          rig.rotation.set(-0.18, 0.35, 0);
          pose(0);
          renderer.render(scene, camera);
        } else {
          renderer.setAnimationLoop(frame);
        }
      };

      const observer = new ResizeObserver(() => {
        resize();
        if (reduced.matches) renderer.render(scene, camera);
      });
      observer.observe(element);
      resize();
      start();
      window.addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("visibilitychange", start);
      reduced.addEventListener("change", start);

      cleanup = () => {
        renderer.setAnimationLoop(null);
        observer.disconnect();
        window.removeEventListener("pointermove", onPointer);
        document.removeEventListener("visibilitychange", start);
        reduced.removeEventListener("change", start);
        for (const geometry of [bigGeometry, smallGeometry, bigEdges.geometry, smallEdges.geometry, dustGeometry]) geometry.dispose();
        for (const material of [steel, darkSteel, accentEdge, dustMaterial]) material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return <div ref={host} aria-hidden="true" className={className} />;
}
