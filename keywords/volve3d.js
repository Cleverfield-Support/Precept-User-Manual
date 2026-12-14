// Volve on the welcome page, drawn as the Precept 3D builder draws a grid (its cells, its cell-edge lines), model only.
// volve.bin from volve_mesh.py (Precept's own export). Water Precept blue, oil black, gas cap grey; turns slowly, drag to rotate
(function () {
  var host = document.getElementById("model3d");
  if (!host || !window.THREE) { return; }
  var COLORS = [0x1cbbed, 0x1a1a1c, 0xa9afb5];   // water, oil, gas
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(30, 2, 0.01, 50);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  var sun = new THREE.DirectionalLight(0xffffff, 0.6); sun.position.set(1.2, 3, 1.8); scene.add(sun);
  var sun2 = new THREE.DirectionalLight(0xffffff, 0.25); sun2.position.set(-2, 1, -1.5); scene.add(sun2);
  var yaw = 0.7, pitch = 0.5, drag = null, idle = 0, radius = 1, centre = new THREE.Vector3();

  fetch("volve.bin?" + Date.now()).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
    var n = new DataView(buf).getUint32(0, true);
    var q = new Int16Array(buf, 4, n * 12);
    var cls = new Uint8Array(buf, 4 + n * 24, n);
    var pos = new Float32Array(n * 18), col = new Float32Array(n * 18), fuv = new Float32Array(n * 12);
    var tri = [0, 1, 2, 0, 2, 3], uv = [[0, 0], [1, 0], [1, 1], [0, 1]], c = new THREE.Color();
    var box = new THREE.Box3(), pt = new THREE.Vector3();
    for (var f = 0; f < n; f++) {
      c.setHex(COLORS[cls[f]]);
      for (var t = 0; t < 6; t++) {
        var v = f * 4 + tri[t], o = f * 18 + t * 3;
        pos[o] = q[v * 3] / 32000; pos[o + 1] = q[v * 3 + 1] / 32000; pos[o + 2] = q[v * 3 + 2] / 32000;
        col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
        fuv[f * 12 + t * 2] = uv[tri[t]][0]; fuv[f * 12 + t * 2 + 1] = uv[tri[t]][1];
      }
      box.expandByPoint(pt.set(pos[f * 18], pos[f * 18 + 1], pos[f * 18 + 2]));
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("fuv", new THREE.BufferAttribute(fuv, 2));
    g.computeVertexNormals();
    var mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = function (sh) {
      // the 3D builder's cell edges: ~1 px lines from each face's own UVs, faded where cells get too small on screen
      sh.vertexShader = "attribute vec2 fuv;\nvarying vec2 vFuv;\n" + sh.vertexShader.replace("#include <begin_vertex>", "vFuv = fuv;\n#include <begin_vertex>");
      sh.fragmentShader = "varying vec2 vFuv;\n" + sh.fragmentShader.replace("#include <color_fragment>",
        "#include <color_fragment>\n" +
        "vec2 fw = max(fwidth(vFuv), vec2(1e-6));\n" +
        "vec2 dpx = min(vFuv, 1.0 - vFuv) / fw;\n" +
        "float line = 1.0 - smoothstep(0.35, 0.9, min(dpx.x, dpx.y));\n" +
        "line *= clamp((1.0 / max(fw.x, fw.y) - 3.0) / 6.0, 0.0, 1.0);\n" +
        "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42), line * 0.55);");
    };
    mat.extensions = { derivatives: true };
    scene.add(new THREE.Mesh(g, mat));
    var sph = new THREE.Sphere(); box.getBoundingSphere(sph); radius = sph.radius; centre.copy(sph.center);
    host.classList.add("ready");
  });

  host.addEventListener("pointerdown", function (ev) { drag = [ev.clientX, ev.clientY]; host.setPointerCapture(ev.pointerId); });
  host.addEventListener("pointermove", function (ev) {
    if (!drag) { return; }
    yaw += (ev.clientX - drag[0]) * 0.008;
    pitch = Math.max(0.05, Math.min(1.4, pitch + (ev.clientY - drag[1]) * 0.006));
    drag = [ev.clientX, ev.clientY]; idle = 0;
  });
  host.addEventListener("pointerup", function () { drag = null; });

  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    var w = host.clientWidth, h = host.clientHeight;
    if (renderer.domElement.width !== Math.round(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    if (!drag && !still) { idle++; if (idle > 60) { yaw += 0.002; } }
    var half = THREE.MathUtils.degToRad(camera.fov / 2);
    var fit = Math.min(Math.tan(half), Math.tan(half) * camera.aspect);
    var d = radius / Math.sin(Math.atan(fit)) * 0.62;   // a flat model: the sphere fit is too loose (a lower box, user 2026-12-14: same size, less space)
    camera.position.set(d * Math.cos(pitch) * Math.sin(yaw), d * Math.sin(pitch), d * Math.cos(pitch) * Math.cos(yaw));
    camera.position.add(centre); camera.lookAt(centre);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
})();
