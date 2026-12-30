import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export const MASCOT_URL = "/mascot/kira.glb";

// Rotation (radians) that makes the model face the camera (+Z).
const FACING_YAW = 0;

let cached: Promise<THREE.Object3D> | null = null;

/**
 * Loads the mascot once and returns a normalized template: feet on y=0,
 * centered on x/z, exactly 1 unit tall. Callers must clone() it.
 */
export function loadMascotTemplate(): Promise<THREE.Object3D> {
  if (cached) return cached;

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  cached = loader
    .loadAsync(MASCOT_URL)
    .then((gltf) => {
      const root = gltf.scene;
      root.rotation.y = FACING_YAW;
      root.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale = 1 / size.y;

      const wrapper = new THREE.Group();
      root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
      root.scale.setScalar(scale);
      wrapper.add(root);

      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.map) {
          mat.map.anisotropy = 4;
          // The texture is hand-painted, so a little self-illumination keeps
          // the colors close to the original artwork under scene lighting.
          mat.emissive = new THREE.Color(0xffffff);
          mat.emissiveMap = mat.map;
          mat.emissiveIntensity = 0.32;
          mat.roughness = 0.9;
          mat.metalness = 0;
          mat.needsUpdate = true;
        }
      });

      return wrapper;
    })
    .catch((err) => {
      cached = null;
      throw err;
    });

  return cached;
}

/** Start downloading the model early without blocking anything. */
export function preloadMascot() {
  if (typeof window === "undefined") return;
  const run = () => void loadMascotTemplate().catch(() => {});
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => number })
    .requestIdleCallback;
  if (ric) ric(run);
  else setTimeout(run, 400);
}
