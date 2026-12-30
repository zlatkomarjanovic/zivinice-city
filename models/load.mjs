import { Box3, Group, Vector3, AnimationMixer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Copy this module together with the files you want to load. Pass a replacement
// base when a bundler serves the assets from a different static directory.
export async function loadModel(path, { base = new URL('./', import.meta.url), local = false, loader = new GLTFLoader() } = {}) {
  if (!/^(city|forest|library)\/[\w./-]+\.glb$/.test(path) || path.split('/').includes('..')) {
    throw new Error('Choose a relative model path from catalog.json')
  }
  const url = new URL(path, new URL(base, import.meta.url))
  const { scene, animations } = await loader.loadAsync(url.href)
  const root = new Group()
  root.name = path.slice(path.lastIndexOf('/') + 1, -4)
  root.add(scene)
  if (local) {
    const box = new Box3().setFromObject(scene)
    if (!box.isEmpty()) {
      const center = box.getCenter(new Vector3())
      scene.position.sub(center.setY(box.min.y))
      scene.updateMatrixWorld(true)
    }
  }
  const mixer = animations.length ? new AnimationMixer(scene) : null
  return { root, animations, mixer }
}
