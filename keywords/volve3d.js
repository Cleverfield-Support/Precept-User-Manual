// Volve grid on the welcome page: water Precept blue, oil black, gas cap grey; turns slowly, drag to rotate
(function () {
  var host = document.getElementById("model3d");
  if (!host || !window.THREE) { return; }
  var COLORS = [0x1cbbed, 0x1d1d1f, 0x8e959c];   // water, oil, gas
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(30, 2, 0.01, 50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9096, 0.75));
  var sun = new THREE.DirectionalLight(0xffffff, 0.75); sun.position.set(1.5, 3, 2); scene.add(sun);
  var model = new THREE.Group(); scene.add(model);

  fetch("volve.bin").then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
    var n = new DataView(buf).getUint32(0, true);
    var q = new Int16Array(buf, 4, n * 12);
    var cls = new Uint8Array(buf, 4 + n * 24, n);
    var pos = new Float32Array(n * 18), col = new Float32Array(n * 18), edge = new Float32Array(n * 24);
    var order = [0, 1, 2, 0, 2, 3], c = new THREE.Color();
    for (var f = 0; f < n; f++) {
      c.setHex(COLORS[cls[f]]);
      for (var t = 0; t < 6; t++) {
        var v = f * 4 + order[t];
        for (var a = 0; a < 3; a++) { pos[f * 18 + t * 3 + a] = q[v * 3 + a] / 32000; }
        col[f * 18 + t * 3] = c.r; col[f * 18 + t * 3 + 1] = c.g; col[f * 18 + t * 3 + 2] = c.b;
      }
      for (var e = 0; e < 4; e++) {
        var v0 = f * 4 + e, v1 = f * 4 + (e + 1) % 4;
        for (var b = 0; b < 3; b++) {
          edge[f * 24 + e * 6 + b] = q[v0 * 3 + b] / 32000;
          edge[f * 24 + e * 6 + 3 + b] = q[v1 * 3 + b] / 32000;
        }
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    model.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide })));
    var ge = new THREE.BufferGeometry();
    ge.setAttribute("position", new THREE.BufferAttribute(edge, 3));
    model.add(new THREE.LineSegments(ge, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07 })));
    host.classList.add("ready");
  });

  var yaw = 0.6, pitch = 0.62, drag = null, idle = 0;
  host.addEventListener("pointerdown", function (ev) { drag = [ev.clientX, ev.clientY]; host.setPointerCapture(ev.pointerId); });
  host.addEventListener("pointermove", function (ev) {
    if (!drag) { return; }
    yaw += (ev.clientX - drag[0]) * 0.008;
    pitch = Math.max(0.05, Math.min(1.3, pitch + (ev.clientY - drag[1]) * 0.006));
    drag = [ev.clientX, ev.clientY]; idle = 0;
  });
  host.addEventListener("pointerup", function () { drag = null; });

  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    var w = host.clientWidth, h = host.clientHeight;
    if (renderer.domElement.width !== Math.round(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    if (!drag && !still) { idle++; if (idle > 60) { yaw += 0.0025; } }
    var d = 2.2;
    camera.position.set(d * Math.cos(pitch) * Math.sin(yaw), d * Math.sin(pitch), d * Math.cos(pitch) * Math.cos(yaw));
    camera.lookAt(0, -0.05, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
})();
