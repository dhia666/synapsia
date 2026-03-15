import {
  Color3,
  MeshBuilder,
  Nullable,
  Observer,
  Scene,
  StandardMaterial,
  Vector3,
} from "@babylonjs/core";
import type { AbstractMesh, TransformNode } from "@babylonjs/core";

export interface MedicalEffectController {
  label: string;
  cleanup: () => void;
}

function pickTargetMesh(meshes: AbstractMesh[]): Nullable<AbstractMesh> {
  return (
    meshes.find((mesh) => /coronary|artery/i.test(mesh.name)) ||
    meshes.find((mesh) => /heart/i.test(mesh.name)) ||
    meshes.find((mesh) => mesh.name !== "__root__") ||
    null
  );
}

export function applyHeartAttackEffect(
  scene: Scene,
  root: TransformNode,
  meshes: AbstractMesh[],
): MedicalEffectController {
  const target = pickTargetMesh(meshes);
  const defaultWorld = new Vector3(0, 0, 0);
  let worldCenter = defaultWorld.clone();
  if (target) {
    target.computeWorldMatrix(true);
    const bounds = target.getHierarchyBoundingVectors(true);
    worldCenter = bounds.min.add(bounds.max).scale(0.5);
  } else {
    root.computeWorldMatrix(true);
    const bounds = root.getHierarchyBoundingVectors(true);
    worldCenter = bounds.min.add(bounds.max).scale(0.5);
  }

  // Explicit visual anchors so pathology focus remains visible even on generic heart meshes.
  const blockedArteryMarker = MeshBuilder.CreateSphere(
    "blocked-artery-marker",
    { diameter: 0.18 },
    scene,
  );
  blockedArteryMarker.position = worldCenter.clone();

  const blockedMat = new StandardMaterial("blocked-artery-mat", scene);
  blockedMat.diffuseColor = new Color3(0.9, 0.1, 0.1);
  blockedMat.emissiveColor = new Color3(0.9, 0.1, 0.1);
  blockedArteryMarker.material = blockedMat;

  const blockageRing = MeshBuilder.CreateTorus("blocked-artery-ring", { diameter: 0.34, thickness: 0.02 }, scene);
  blockageRing.position = blockedArteryMarker.position.clone();
  blockageRing.rotation.x = Math.PI / 2;

  const ringMat = new StandardMaterial("blocked-artery-ring-mat", scene);
  ringMat.diffuseColor = new Color3(0.95, 0.05, 0.05);
  ringMat.emissiveColor = new Color3(0.95, 0.05, 0.05);
  blockageRing.material = ringMat;

  const anatomyMarker = MeshBuilder.CreateSphere("coronary-anatomy-marker", { diameter: 0.12 }, scene);
  anatomyMarker.position = worldCenter.add(new Vector3(0.08, 0.06, -0.05));

  const anatomyMat = new StandardMaterial("coronary-anatomy-mat", scene);
  anatomyMat.diffuseColor = new Color3(0.16, 0.45, 0.96);
  anatomyMat.emissiveColor = new Color3(0.16, 0.45, 0.96);
  anatomyMarker.material = anatomyMat;

  if (target && target.material && "emissiveColor" in target.material) {
    const mat = target.material as StandardMaterial;
    mat.emissiveColor = new Color3(0.2, 0.2, 0.2);
  }

  const observer: Observer<Scene> = scene.onBeforeRenderObservable.add(() => {
    const pulse = 0.85 + (Math.sin(performance.now() * 0.006) + 1) * 0.2;
    blockedArteryMarker.scaling.setAll(pulse);
    blockageRing.scaling.setAll(0.9 + pulse * 0.2);
  })!;

  return {
    label: "Blocked artery",
    cleanup: () => {
      if (observer) {
        scene.onBeforeRenderObservable.remove(observer);
      }
      blockedArteryMarker.dispose();
      blockageRing.dispose();
      anatomyMarker.dispose();
      blockedMat.dispose();
      ringMat.dispose();
      anatomyMat.dispose();
    },
  };
}
