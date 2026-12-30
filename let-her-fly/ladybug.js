// The original Pufleg ladybug. Never redraw her.
import * as THREE from 'three'
// soft warm heart-sparkle texture for the trailing particles
function heartTexture() {
  const s = 64
  const cvs = document.createElement('canvas')
  cvs.width = s
  cvs.height = s
  const g = cvs.getContext('2d')
  const glow = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2)
  glow.addColorStop(0, 'rgba(255,220,170,0.95)')
  glow.addColorStop(0.4, 'rgba(233,60,66,0.55)')
  glow.addColorStop(1, 'rgba(233,60,66,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, s, s)
  g.translate(s / 2, s / 2 + 4)
  g.scale(1.5, 1.5)
  g.fillStyle = 'rgba(255,90,96,0.95)'
  g.beginPath()
  g.moveTo(0, 6)
  g.bezierCurveTo(-9, -3, -7, -12, 0, -7)
  g.bezierCurveTo(7, -12, 9, -3, 0, 6)
  g.closePath()
  g.fill()
  const tex = new THREE.CanvasTexture(cvs)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// big glossy love-heart that pops up between the couple at the reunion
function loveHeartTexture() {
  const s = 256
  const cvs = document.createElement('canvas')
  cvs.width = s
  cvs.height = s
  const g = cvs.getContext('2d')
  // warm halo behind the heart
  const halo = g.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s / 2)
  halo.addColorStop(0, 'rgba(255,226,196,0.9)')
  halo.addColorStop(0.45, 'rgba(255,150,140,0.35)')
  halo.addColorStop(1, 'rgba(233,80,70,0)')
  g.fillStyle = halo
  g.fillRect(0, 0, s, s)
  // the heart body, with a vertical garnet gradient + glossy top
  g.save()
  g.translate(s / 2, s / 2 + 18)
  const k = 7.6
  const grd = g.createLinearGradient(0, -k * 10, 0, k * 10)
  grd.addColorStop(0, '#ff6a72')
  grd.addColorStop(0.5, '#e21d2b')
  grd.addColorStop(1, '#b3122a')
  g.fillStyle = grd
  g.shadowColor = 'rgba(150,10,20,0.4)'
  g.shadowBlur = 22
  g.beginPath()
  g.moveTo(0, k * 8)
  g.bezierCurveTo(-k * 11, -k * 4, -k * 8, -k * 13, 0, -k * 6)
  g.bezierCurveTo(k * 8, -k * 13, k * 11, -k * 4, 0, k * 8)
  g.closePath()
  g.fill()
  // glossy highlight
  g.shadowColor = 'transparent'
  g.fillStyle = 'rgba(255,255,255,0.5)'
  g.beginPath()
  g.ellipse(-k * 3.2, -k * 4.4, k * 2.6, k * 1.7, -0.5, 0, Math.PI * 2)
  g.fill()
  g.restore()
  const tex = new THREE.CanvasTexture(cvs)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// build the 3D ladybug; returns { group, wings, legs, heart }
// opts.female adds a little bow + eyelashes so the mate reads clearly as "her partner"
function buildLadybug(opts = {}) {
  const group = new THREE.Group()

  const red = new THREE.MeshStandardMaterial({ color: opts.female ? 0xff3d6a : 0xdf1f27, roughness: 0.28, metalness: 0.15 })
  const black = new THREE.MeshStandardMaterial({ color: 0x140d0c, roughness: 0.45, metalness: 0.1 })
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
  const face = new THREE.MeshStandardMaterial({ color: 0xf7b829, roughness: 0.5 })

  const SX = 1.18
  const SY = 1.02
  const SZ = 0.74

  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 36), red)
  body.scale.set(SX, SY, SZ)
  group.add(body)

  const seam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2 * SX * 0.96, 12), black)
  seam.rotation.z = Math.PI / 2
  seam.position.z = SZ * 0.62
  group.add(seam)

  const spotGeo = new THREE.SphereGeometry(0.17, 20, 16)
  const spotDirs = [
    [0.34, 0.42, 0.86], [0.34, -0.42, 0.86],
    [-0.16, 0.6, 0.78], [-0.16, -0.6, 0.78],
    [-0.62, 0.32, 0.72], [-0.62, -0.32, 0.72],
    [-0.02, 0.0, 1.0],
  ]
  spotDirs.forEach(([x, y, z]) => {
    const p = new THREE.Vector3(x * SX, y * SY, z * SZ).multiplyScalar(0.985)
    const spot = new THREE.Mesh(spotGeo, black)
    spot.position.copy(p)
    spot.scale.set(1, 1, 0.5)
    group.add(spot)
  })

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 24), black)
  head.scale.set(0.9, 1.05, 0.9)
  head.position.set(SX * 0.92, 0, SZ * 0.5)
  group.add(head)

  const facePatch = new THREE.Mesh(new THREE.SphereGeometry(0.4, 28, 20), face)
  facePatch.scale.set(0.7, 1, 0.7)
  facePatch.position.set(SX * 1.16, 0, SZ * 0.62)
  group.add(facePatch)

  const eyeGeo = new THREE.SphereGeometry(0.17, 20, 16)
  const pupilGeo = new THREE.SphereGeometry(0.1, 16, 12)
  const glintGeo = new THREE.SphereGeometry(0.04, 8, 8)
  ;[-1, 1].forEach((s) => {
    const eye = new THREE.Mesh(eyeGeo, white)
    eye.position.set(SX * 1.24, 0.2 * s, SZ * 0.78)
    group.add(eye)
    const pupil = new THREE.Mesh(pupilGeo, black)
    pupil.position.set(SX * 1.32, 0.21 * s, SZ * 0.86)
    group.add(pupil)
    const glint = new THREE.Mesh(glintGeo, white)
    glint.position.set(SX * 1.37, 0.17 * s, SZ * 0.95)
    group.add(glint)
  })

  const tipMat = new THREE.MeshStandardMaterial({ color: 0xff5a60, roughness: 0.3, emissive: 0x571013, emissiveIntensity: 0.5 })
  ;[-1, 1].forEach((s) => {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.75, 10), black)
    ant.position.set(SX * 1.1, 0.22 * s, SZ * 1.15)
    ant.rotation.set(-0.5, 0, -0.5 * s)
    group.add(ant)
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), tipMat)
    tip.position.set(SX * 1.02, 0.42 * s, SZ * 1.5)
    group.add(tip)
  })

  const legs = []
  const legGeo = new THREE.CylinderGeometry(0.05, 0.02, 0.9, 8)
  const legRows = [SX * 0.5, 0, -SX * 0.55]
  legRows.forEach((lx, r) => {
    ;[-1, 1].forEach((s) => {
      const pivot = new THREE.Group()
      pivot.position.set(lx, SY * 0.5 * s, -SZ * 0.1)
      const leg = new THREE.Mesh(legGeo, black)
      leg.position.y = -0.35
      leg.rotation.x = -0.5 * s
      pivot.add(leg)
      pivot.rotation.z = (0.35 + r * 0.05) * s
      pivot.userData.phase = r * 0.9 + (s > 0 ? 0 : Math.PI)
      group.add(pivot)
      legs.push(pivot)
    })
  })

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xfff4f5, roughness: 0.15, metalness: 0.1,
    transparent: true, opacity: 0.4, side: THREE.DoubleSide,
  })
  const wings = []
  ;[-1, 1].forEach((s) => {
    const hinge = new THREE.Group()
    hinge.position.set(-0.1, 0, SZ * 0.3)
    const wing = new THREE.Mesh(new THREE.CircleGeometry(1.05, 28), wingMat)
    wing.scale.set(0.8, 0.55, 1)
    wing.position.set(-0.25, 0.95 * s, 0)
    hinge.add(wing)
    group.add(hinge)
    wings.push({ hinge, s })
  })

  const heartMat = new THREE.SpriteMaterial({ map: heartTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const heart = new THREE.Sprite(heartMat)
  heart.scale.setScalar(0.9)
  heart.position.set(SX * 0.7, 0, -SZ * 0.7)
  group.add(heart)

  // female mate gets a bow on top of the head + long eyelashes, so the couple reads instantly
  if (opts.female) {
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.35, metalness: 0.1 })
    const bow = new THREE.Group()
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), bowMat)
    bow.add(knot)
    ;[-1, 1].forEach((s) => {
      const loop = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 16), bowMat)
      loop.rotation.z = Math.PI / 2 * s
      loop.position.set(0.26 * s, 0, 0)
      loop.scale.set(1, 1, 0.6)
      bow.add(loop)
    })
    bow.position.set(SX * 0.62, 0.34, SZ * 1.02)
    bow.rotation.x = -0.3
    group.add(bow)

    const lashMat = new THREE.MeshStandardMaterial({ color: 0x140d0c, roughness: 0.5 })
    ;[-1, 1].forEach((s) => {
      for (let i = 0; i < 3; i += 1) {
        const lash = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.18, 6), lashMat)
        lash.position.set(SX * 1.3, 0.2 * s + (i - 1) * 0.02 * s, SZ * 0.92)
        lash.rotation.set(0, 0, -0.5 - i * 0.4)
        group.add(lash)
      }
    })
  }

  return { group, wings, legs, heart }
}

export { buildLadybug, loveHeartTexture, heartTexture }
