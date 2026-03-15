import {
  AbstractMesh,
  Scene,
  SceneLoader,
  TransformNode,
  Vector3,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";

export interface LoadedMedicalModel {
  root: TransformNode;
  meshes: AbstractMesh[];
  dispose: () => void;
}

function splitAssetPath(assetPath: string): { rootUrl: string; fileName: string } {
  const normalized = assetPath.startsWith("/") ? assetPath : `/${assetPath}`;
  const lastSlash = normalized.lastIndexOf("/");
  return {
    rootUrl: normalized.slice(0, lastSlash + 1),
    fileName: normalized.slice(lastSlash + 1),
  };
}

export async function loadMedicalModel(
  scene: Scene,
  assetPath: string,
): Promise<LoadedMedicalModel> {
  const { rootUrl, fileName } = splitAssetPath(assetPath);

  const result = await SceneLoader.ImportMeshAsync("", rootUrl, fileName, scene);

  const root = new TransformNode("medical-model-root", scene);
  const glbRoot = result.meshes.find((mesh) => mesh.name === "__root__");

  if (glbRoot) {
    glbRoot.parent = root;
  } else {
    result.meshes.forEach((mesh) => {
      if (!mesh.parent) {
        mesh.parent = root;
      }
    });
  }

  const visibleMeshCount = result.meshes.filter((mesh) => mesh.getTotalVertices() > 0).length;
  if (visibleMeshCount === 0) {
    throw new Error(`No renderable meshes found in ${assetPath}`);
  }

  const boundsNode = glbRoot ?? root;
  const { min, max } = boundsNode.getHierarchyBoundingVectors(true);
  const size = max.subtract(min);
  const longest = Math.max(size.x, size.y, size.z) || 1;
  const fitScale = 2.4 / longest;

  root.scaling = new Vector3(fitScale, fitScale, fitScale);

  const centered = boundsNode.getHierarchyBoundingVectors(true);
  const center = centered.min.add(centered.max).scale(0.5);
  root.position = root.position.subtract(center);

  return {
    root,
    meshes: result.meshes,
    dispose: () => {
      for (const animationGroup of result.animationGroups) {
        animationGroup.stop();
        animationGroup.dispose();
      }
      for (const mesh of result.meshes) {
        if (!mesh.isDisposed()) mesh.dispose();
      }
      if (!root.isDisposed()) root.dispose();
    },
  };
}
