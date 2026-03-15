import {
  ArcRotateCamera,
  Color3,
  Color4,
  DirectionalLight,
  Engine,
  HemisphericLight,
  Scene,
  Vector3,
} from "@babylonjs/core";

export interface MedicalSceneContext {
  engine: Engine;
  scene: Scene;
  camera: ArcRotateCamera;
  hemiLight: HemisphericLight;
  keyLight: DirectionalLight;
  dispose: () => void;
}

export function createMedicalScene(
  canvas: HTMLCanvasElement,
  options?: { showInspector?: boolean },
): MedicalSceneContext {
  const engine = new Engine(canvas, true, {
    preserveDrawingBuffer: true,
    stencil: true,
    antialias: true,
  });

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.95, 0.955, 0.97, 1);
  scene.imageProcessingConfiguration.contrast = 1.15;
  scene.imageProcessingConfiguration.exposure = 1.08;

  const camera = new ArcRotateCamera(
    "medical-camera",
    -Math.PI / 2,
    Math.PI / 2.4,
    6,
    Vector3.Zero(),
    scene,
  );

  camera.lowerRadiusLimit = 1.8;
  camera.upperRadiusLimit = 12;
  camera.wheelDeltaPercentage = 0.01;
  camera.panningSensibility = 120;
  camera.minZ = 0.1;
  camera.maxZ = 100;
  camera.attachControl(canvas, true);

  const hemiLight = new HemisphericLight("hemi-light", new Vector3(0, 1, 0), scene);
  hemiLight.intensity = 0.9;
  hemiLight.groundColor = new Color3(0.88, 0.9, 0.94);

  const keyLight = new DirectionalLight("key-light", new Vector3(-0.6, -1, -0.35), scene);
  keyLight.position = new Vector3(12, 14, 6);
  keyLight.intensity = 0.6;

  void options;

  engine.runRenderLoop(() => {
    scene.render();
  });

  const handleResize = () => engine.resize();
  window.addEventListener("resize", handleResize);

  return {
    engine,
    scene,
    camera,
    hemiLight,
    keyLight,
    dispose: () => {
      window.removeEventListener("resize", handleResize);
      scene.dispose();
      engine.dispose();
    },
  };
}
