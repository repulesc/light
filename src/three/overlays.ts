import * as THREE from 'three';
import { getReflectorPosition } from '../lib/physics/radiosity';
import type { SceneConfig } from '../types/lighting';
import type { SceneEvaluation } from '../types/physics';
import { createCameraTripodProp } from './studioProps';

export interface OverlaysHandle {
  group: THREE.Group;
  update: (sceneCfg: SceneConfig, evalRes: SceneEvaluation, visible: boolean) => void;
  dispose: () => void;
}

function makeCircleRing(radius: number, segments = 64): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0.008, Math.sin(a) * radius));
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

export function createOverlays(): OverlaysHandle {
  const group = new THREE.Group();
  group.name = 'StudioOverlays';

  // Floor distance rings (0.5 m, 1.0 m, 2.0 m, 3.0 m)
  const ringMat = new THREE.LineBasicMaterial({
    color: 0x3a3a42,
    transparent: true,
    opacity: 0.28,
  });
  const rings: THREE.Line[] = [];
  [0.5, 1.0, 2.0, 3.0].forEach((r) => {
    const line = new THREE.Line(makeCircleRing(r), ringMat);
    group.add(line);
    rings.push(line);
  });

  // Detailed mirrorless camera + 24–70 mm f/4 lens + 3-leg studio tripod
  const cameraProp = createCameraTripodProp();
  group.add(cameraProp.root);

  // Reflector / Negative-Fill board
  const reflGeom = new THREE.CircleGeometry(0.5, 32);
  const reflMat = new THREE.MeshStandardMaterial({
    color: 0xf0f0f2,
    roughness: 0.6,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const reflMesh = new THREE.Mesh(reflGeom, reflMat);
  const reflRim = new THREE.LineSegments(
    new THREE.EdgesGeometry(reflGeom),
    new THREE.LineBasicMaterial({ color: 0x6e6e73 }),
  );
  reflMesh.add(reflRim);
  reflMesh.visible = false;
  group.add(reflMesh);

  // Bounce / aim ray lines (up to 2 strobes)
  const makeRayPair = () => {
    const matA = new THREE.LineDashedMaterial({
      color: 0x5cc994,
      dashSize: 0.07,
      gapSize: 0.06,
      transparent: true,
      opacity: 0.52,
    });
    const matB = new THREE.LineDashedMaterial({
      color: 0xe09f5a,
      dashSize: 0.07,
      gapSize: 0.06,
      transparent: true,
      opacity: 0.55,
    });
    const line1 = new THREE.Line(new THREE.BufferGeometry(), matA);
    const line2 = new THREE.Line(new THREE.BufferGeometry(), matB);
    group.add(line1, line2);
    return { line1, line2, matA, matB };
  };
  const rays = [makeRayPair(), makeRayPair()];

  const update = (sceneCfg: SceneConfig, evalRes: SceneEvaluation, visible: boolean) => {
    group.visible = visible;
    if (!visible) return;

    // Position detailed camera + tripod aimed cleanly at face
    cameraProp.setPositionAndTarget(
      new THREE.Vector3(evalRes.cameraPos.x, evalRes.cameraPos.y, evalRes.cameraPos.z),
      new THREE.Vector3(evalRes.headPos.x, evalRes.headPos.y - 0.03, evalRes.headPos.z),
    );

    // Reflector board
    if (sceneCfg.reflector.enabled) {
      const keyAz = evalRes.primaryKey ? evalRes.primaryKey.effectiveAzimuthDeg : evalRes.window?.azimuthDeg ?? 0;
      const rp = getReflectorPosition(sceneCfg.reflector, evalRes.headPos, keyAz);
      reflMesh.visible = true;
      reflMesh.position.set(rp.x, rp.y, rp.z);
      reflMesh.scale.set(sceneCfg.reflector.diameterM, sceneCfg.reflector.diameterM, 1);
      reflMesh.lookAt(evalRes.headPos.x, evalRes.headPos.y, evalRes.headPos.z);
      const col =
        sceneCfg.reflector.type === 'black-negative'
          ? 0x101012
          : sceneCfg.reflector.type === 'gold'
            ? 0xe8b95c
            : sceneCfg.reflector.type === 'silver'
              ? 0xd6d9df
              : 0xf0f0f2;
      reflMat.color.setHex(col);
      reflMat.roughness =
        sceneCfg.reflector.type === 'silver' ? 0.2 : sceneCfg.reflector.type === 'black-negative' ? 0.96 : 0.7;
      reflMat.metalness =
        sceneCfg.reflector.type === 'silver' ? 0.75 : sceneCfg.reflector.type === 'gold' ? 0.45 : 0.0;
    } else {
      reflMesh.visible = false;
    }

    // Ray paths
    const head = new THREE.Vector3(evalRes.headPos.x, evalRes.headPos.y, evalRes.headPos.z);
    rays.forEach((pair, idx) => {
      const lt = evalRes.lights[idx];
      if (!lt || !lt.enabled) {
        pair.line1.visible = false;
        pair.line2.visible = false;
        return;
      }
      const src = new THREE.Vector3(lt.sourcePos.x, lt.sourcePos.y, lt.sourcePos.z);
      const target =
        lt.role === 'background' ? new THREE.Vector3(0, head.y, evalRes.backWallZ) : head;

      pair.line1.visible = true;
      if (lt.bounce) {
        const hit = new THREE.Vector3(lt.bounce.hitPoint.x, lt.bounce.hitPoint.y, lt.bounce.hitPoint.z);
        pair.matA.color.set(lt.colorHex);
        pair.line1.geometry.dispose();
        pair.line1.geometry = new THREE.BufferGeometry().setFromPoints([src, hit]);
        pair.line1.computeLineDistances();

        pair.line2.visible = true;
        pair.matB.color.set(lt.bounce.steepOverhead ? 0xe06c65 : 0x5cc994);
        pair.line2.geometry.dispose();
        pair.line2.geometry = new THREE.BufferGeometry().setFromPoints([hit, target]);
        pair.line2.computeLineDistances();
      } else {
        pair.matA.color.set(lt.colorHex);
        pair.line1.geometry.dispose();
        pair.line1.geometry = new THREE.BufferGeometry().setFromPoints([src, target]);
        pair.line1.computeLineDistances();
        pair.line2.visible = false;
      }
    });
  };

  const dispose = () => {
    rings.forEach((r) => r.geometry.dispose());
    ringMat.dispose();
    cameraProp.dispose();
    reflGeom.dispose();
    reflMat.dispose();
    reflRim.geometry.dispose();
    (reflRim.material as THREE.Material).dispose();
    rays.forEach((p) => {
      p.line1.geometry.dispose();
      p.line2.geometry.dispose();
      p.matA.dispose();
      p.matB.dispose();
    });
  };

  return { group, update, dispose };
}
