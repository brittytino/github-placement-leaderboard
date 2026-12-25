// The hero: every participant is a tower, and every solved challenge is a block that lands on it.
import {
  AmbientLight, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFSoftShadowMap,
  PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export interface Block { color: string; points: number; label: string; href: string; order: number }
export interface Tower { name: string; blocks: Block[] }
interface Options {
  host: HTMLElement; labels: HTMLElement[]; towers: Tower[]; calm: boolean
  onHover: (block: Block | null, x: number, y: number) => void
  onPick: (block: Block) => void
}

const GAP = 1.5, SIZE = 1.2, FALL = 0.62

export function createScene({ host, labels, towers, calm, onHover, onPick }: Options) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  host.append(renderer.domElement)

  const scene = new Scene()
  const camera = new PerspectiveCamera(24, 1, 0.1, 100)
  scene.add(new AmbientLight('#fff', 0.55), new HemisphereLight('#ffffff', '#a99bc0', 1.45))
  const sun = new DirectionalLight('#fffaf2', 2.5)
  sun.position.set(-6, 13, 9)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 13, bottom: -8, far: 45 })
  scene.add(sun)

  const world = new Group()
  scene.add(world)
  const floor = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: 0.2 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  world.add(floor)

  const tallest = Math.max(1, ...towers.map(t => t.blocks.reduce((s, b) => s + b.points, 0)))
  const width = (towers.length - 1) * GAP
  // As tall as the space allows once the row fits its width.
  const TALLEST = Math.max(4.5, Math.min(9.5, (width + 3) / (host.clientWidth / Math.max(host.clientHeight, 1)) - 3))
  type Item = { mesh: Mesh<RoundedBoxGeometry, MeshStandardMaterial>; block: Block; y: number; start: number; lift: number; landed: boolean }
  const items: Item[] = []
  const total = towers.reduce((n, t) => n + t.blocks.length, 0)
  const step = Math.min(0.085, 4 / Math.max(total, 1))
  towers.forEach((tower, t) => {
    let y = 0
    for (const block of tower.blocks) {
      const height = Math.max(0.12, (block.points / tallest) * TALLEST)
      const geometry = new RoundedBoxGeometry(SIZE, height - 0.035, SIZE, 4, Math.min(0.1, height / 3))
      geometry.translate(0, height / 2, 0)
      const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: new Color(block.color), roughness: 0.42, metalness: 0.02 }))
      mesh.castShadow = mesh.receiveShadow = true
      mesh.position.set(t * GAP - width / 2, y, 0)
      // A slight twist, like blocks stacked by hand.
      mesh.rotation.y = (((block.order * 37 + t * 11) % 9) - 4) * 0.012
      world.add(mesh)
      items.push({ mesh, block, y, start: 0.25 + block.order * step, lift: 0, landed: false })
      y += height
    }
  })

  const target = new Vector3()
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    renderer.setSize(w, h)
    camera.aspect = w / h
    const half = Math.tan((camera.fov * Math.PI) / 360)
    // Back away until both the row of towers and the tallest one fit.
    const distance = Math.max((width + SIZE + 1.7) / 2 / (half * camera.aspect), (TALLEST + 2.6) / 2 / half) + 1.2
    target.set(0, TALLEST / 2 - 0.45, 0)
    camera.position.set(0, target.y + distance * 0.24, distance * 0.97)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    wake()
  }

  const anchor = new Vector3()
  const place = () => labels.forEach((el, t) => {
    anchor.set(t * GAP - width / 2, 0, SIZE / 2 + 0.25)
    world.localToWorld(anchor).project(camera)
    el.style.transform = `translate(-50%, 0) translate(${((anchor.x + 1) / 2) * host.clientWidth}px, ${((1 - anchor.y) / 2) * host.clientHeight}px)`
  })

  const pointer = new Vector2(9, 9)
  const ray = new Raycaster()
  let look = 0, spin = 0, velocity = 0, drag: { x: number; moved: number } | null = null, hovered: Item | null = null
  let clock = calm ? 99 : 0, last = 0, frame = 0, visible = true, dead = false

  const tick = (now: number) => {
    frame = 0
    if (dead) return
    const dt = last ? Math.min((now - last) / 1000, 0.04) : 0.016
    last = now
    clock += dt
    let busy = false
    for (const item of items) {
      const t = clock - item.start
      const { mesh } = item
      if (t < 0) { mesh.visible = false; busy = true; continue }
      mesh.visible = true
      if (t < FALL) {
        const k = t / FALL
        mesh.position.y = item.y + 10 * (1 - k * k)
        mesh.scale.set(0.96, 1.08, 0.96)
        busy = true
      } else {
        const since = t - FALL
        const wobble = since < 0.7 ? Math.exp(-since * 9) * Math.cos(since * 26) : 0
        mesh.position.y = item.y
        mesh.scale.set(1 + wobble * 0.1, 1 - wobble * 0.3, 1 + wobble * 0.1)
        if (since < 0.7) busy = true
      }
      const lift = item === hovered ? 1 : 0
      if (Math.abs(lift - item.lift) > 0.002) { item.lift += (lift - item.lift) * Math.min(1, dt * 16); busy = true } else item.lift = lift
      mesh.position.z = item.lift * 0.42
      mesh.material.emissive.set(item.block.color).multiplyScalar(item.lift * 0.28)
    }
    if (!drag) {
      spin += velocity * dt
      velocity *= Math.exp(-dt * 3)
      velocity -= spin * dt * 9 // springs back to face you
      if (Math.abs(velocity) > 0.002 || Math.abs(spin) > 0.002) busy = true
    }
    const angle = -0.16 + look + spin
    if (Math.abs(angle - world.rotation.y) > 0.0005) { world.rotation.y += (angle - world.rotation.y) * Math.min(1, dt * 7); busy = true }
    place()
    renderer.render(scene, camera)
    if (busy && visible) wake()
    else last = 0
  }
  // Draws only while something moves.
  function wake() { if (!frame && !dead && visible) frame = requestAnimationFrame(tick) }

  const find = (e: PointerEvent) => {
    const box = renderer.domElement.getBoundingClientRect()
    pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2)
    ray.setFromCamera(pointer, camera)
    const hit = ray.intersectObjects(items.map(i => i.mesh))[0]
    return { item: items.find(i => i.mesh === hit?.object) ?? null, x: e.clientX - box.left, y: e.clientY - box.top }
  }
  const move = (e: PointerEvent) => {
    if (drag) {
      const dx = e.clientX - drag.x
      drag.x = e.clientX
      drag.moved += Math.abs(dx)
      spin = Math.max(-1.1, Math.min(1.1, spin + dx * 0.006))
      velocity = dx * 0.25
    } else if (!calm && e.pointerType === 'mouse') look = (e.clientX / innerWidth - 0.5) * 0.28
    const { item, x, y } = find(e)
    hovered = drag && drag.moved > 6 ? null : item
    renderer.domElement.style.cursor = drag && drag.moved > 6 ? 'grabbing' : hovered ? 'pointer' : 'grab'
    onHover(hovered?.block ?? null, x, y)
    wake()
  }
  const down = (e: PointerEvent) => { drag = { x: e.clientX, moved: 0 }; velocity = 0 }
  const up = (e: PointerEvent) => {
    const clicked = drag && drag.moved < 6 && e.type === 'pointerup' && e.target === renderer.domElement
    drag = null
    if (clicked) { const { item } = find(e); if (item) onPick(item.block) }
    wake()
  }
  const leave = () => { hovered = null; onHover(null, 0, 0); wake() }
  const canvas = renderer.domElement
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointerleave', leave)
  addEventListener('pointermove', move)
  addEventListener('pointerup', up)
  addEventListener('pointercancel', up)
  const sizes = new ResizeObserver(resize)
  sizes.observe(host)
  const views = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake() })
  views.observe(host)
  resize()

  return {
    replay() { clock = calm ? 99 : 0; wake() },
    dispose() {
      dead = true
      cancelAnimationFrame(frame)
      sizes.disconnect(); views.disconnect()
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up)
      for (const { mesh } of items) { mesh.geometry.dispose(); mesh.material.dispose() }
      renderer.dispose()
      canvas.remove()
    },
  }
}
