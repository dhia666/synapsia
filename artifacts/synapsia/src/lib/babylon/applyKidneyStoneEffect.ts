import {
  Color3,
  HighlightLayer,
  Mesh,
  MeshBuilder,
  Observer,
  Scene,
  StandardMaterial,
} from "@babylonjs/core";
import type { AbstractMesh, Mesh, TransformNode } from "@babylonjs/core";
import type { MedicalEffectController } from "@/lib/babylon/applyHeartAttackEffect";

function pickTargetMesh(meshes: AbstractMesh[]): AbstractMesh | undefined {
  return (
    meshes.find((mesh) => /ureter|stone|kidney/i.test(mesh.name)) ||
    meshes.find((mesh) => mesh.name !== "__root__")
  );
}

export function applyKidneyStoneEffect(
  scene: Scene,
  root: TransformNode,
  meshes: AbstractMesh[],
): MedicalEffectController {
  const highlight = new HighlightLayer("kidney-stone-highlight", scene);
  const target = pickTargetMesh(meshes);

  if (target) {
    highlight.addMesh(target as Mesh, new Color3(0.66, 0.31, 0.93));
  }

  const marker = MeshBuilder.CreateSphere("stone-marker", { diameter: 0.18 }, scene);
  marker.parent = root;
  marker.position.set(0.32, -0.15, 0.12);

  const markerMaterial = new StandardMaterial("stone-marker-mat", scene);
  markerMaterial.emissiveColor = new Color3(0.84, 0.29, 0.93);
  markerMaterial.diffuseColor = new Color3(0.84, 0.29, 0.93);
  marker.material = markerMaterial;

  const pulseTarget = marker as Mesh;
  const observer: Observer<Scene> = scene.onBeforeRenderObservable.add(() => {
    const intensity = 0.6 + (Math.sin(performance.now() * 0.004) + 1) * 0.2;
    markerMaterial.emissiveColor.set(intensity, 0.2, 0.95);
    pulseTarget.scaling.setAll(0.9 + intensity * 0.25);
  })!;

  return {
    label: "Stone obstruction",
    cleanup: () => {
      if (observer) {
        scene.onBeforeRenderObservable.remove(observer);
      }
      marker.dispose();
      markerMaterial.dispose();
      highlight.dispose();
    },
  };
}
