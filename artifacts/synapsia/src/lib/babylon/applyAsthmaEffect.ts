import {
  Color3,
  HighlightLayer,
  Mesh,
  Observer,
  Scene,
  Vector3,
} from "@babylonjs/core";
import type { AbstractMesh, TransformNode } from "@babylonjs/core";
import type { MedicalEffectController } from "@/lib/babylon/applyHeartAttackEffect";

function pickTargetMesh(meshes: AbstractMesh[]): AbstractMesh | undefined {
  return (
    meshes.find((mesh) => /airway|bronch|trachea/i.test(mesh.name)) ||
    meshes.find((mesh) => /lung/i.test(mesh.name)) ||
    meshes.find((mesh) => mesh.name !== "__root__")
  );
}

export function applyAsthmaEffect(
  scene: Scene,
  root: TransformNode,
  meshes: AbstractMesh[],
): MedicalEffectController {
  const baseScale = root.scaling.clone();
  const highlight = new HighlightLayer("asthma-highlight", scene);
  const target = pickTargetMesh(meshes);

  if (target) {
    highlight.addMesh(target as Mesh, new Color3(0.92, 0.39, 0.08));
  }

  const observer: Observer<Scene> = scene.onBeforeRenderObservable.add(() => {
    const t = performance.now() * 0.0015;
    const pulse = 1 + Math.sin(t) * 0.03;
    root.scaling = new Vector3(baseScale.x * pulse, baseScale.y * pulse, baseScale.z * pulse);
  })!;

  return {
    label: "Airway narrowing",
    cleanup: () => {
      if (observer) {
        scene.onBeforeRenderObservable.remove(observer);
      }
      root.scaling = baseScale;
      highlight.dispose();
    },
  };
}
