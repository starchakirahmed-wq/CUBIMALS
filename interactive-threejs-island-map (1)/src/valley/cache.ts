import * as THREE from 'three'

export function usesSoftwareGL(renderer: THREE.WebGLRenderer) {
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  return info && /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
}

// In software WebGL, reuse the shading of the fixed scenery between frames.
// Orthographic projection lets a cached island translate and zoom exactly. Its
// depth texture keeps the animated props properly occluded. Orbiting always
// switches back to the original 3D meshes, which are also used for picking.
export function islandCache(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.OrthographicCamera, nodes: THREE.Group[]) {
  const radius = 4.55, depth = 12
  const capture = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 52 - depth / 2, 52 + depth / 2)
  const forward = new THREE.Vector3()
  const rotation = new THREE.Quaternion()
  const plane = new THREE.PlaneGeometry(2 * radius, 2 * radius)
  scene.children.forEach(obj => { if (obj instanceof THREE.Light) obj.layers.enableAll() })
  const cache = nodes.map((node, i) => {
    const geometry: THREE.Mesh[] = []
    node.traverse(obj => {
      if (!(obj instanceof THREE.Mesh) || !(obj.parent === node || obj.parent?.userData.scenery)) return
      geometry.push(obj)
      obj.layers.enable(i + 1)
    })
    const size = 512
    const target = new THREE.WebGLRenderTarget(size, size, {
      depthTexture: new THREE.DepthTexture(size, size), samples: 4,
    })
    const quad = new THREE.Mesh(plane, new THREE.ShaderMaterial({
      uniforms: {
        image: { value: target.texture }, distances: { value: target.depthTexture },
        depthRange: { value: depth / (camera.far - camera.near) }, opacity: { value: 1 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 center = modelViewMatrix[3];
          gl_Position = projectionMatrix * (center + vec4(position.xy, 0.0, 0.0));
        }`,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D image, distances;
        uniform float depthRange, opacity;
        void main() {
          vec4 c = texture2D(image, vUv);
          if (c.a < 0.008) discard;
          gl_FragDepth = gl_FragCoord.z + (texture2D(distances,vUv).x - 0.5) * depthRange;
          gl_FragColor = vec4(c.rgb / c.a, c.a * opacity);
          #include <colorspace_fragment>
          gl_FragColor.rgb *= gl_FragColor.a;
        }`,
    }))
    quad.visible = false
    quad.renderOrder = -5
    node.add(quad)
    return { node, geometry, target, quad }
  })
  let valid = false
  return {
    refresh() { valid = false },
    update(opacity: number[], overview: boolean) {
      if (overview && !valid && !renderer.shadowMap.needsUpdate) {
        rotation.copy(camera.quaternion)
        camera.getWorldDirection(forward)
        capture.quaternion.copy(rotation)
        cache.forEach(({ node, target }, i) => {
          capture.layers.set(i + 1)
          capture.position.copy(node.position).addScaledVector(forward, -52)
          renderer.setRenderTarget(target)
          renderer.render(scene, capture)
        })
        renderer.setRenderTarget(null)
        valid = true
      }
      const use = valid && Math.abs(camera.quaternion.dot(rotation)) > 0.999999 && camera.zoom <= 1.68
      cache.forEach(({ quad, geometry }, index) => {
        quad.material.uniforms.opacity.value = opacity[index]
        quad.visible = use
        geometry.forEach(mesh => { mesh.layers[use ? 'disable' : 'enable'](0) })
      })
    },
    dispose() {
      cache.forEach(item => item.target.dispose())
    },
  }
}