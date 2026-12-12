// Volve reservoir on the welcome page: smooth top and base surfaces (volve.bin from volve_mesh.py), fluids by depth:
// water Precept blue, oil black, gas cap grey; grid lines on top; turns slowly, drag to rotate
(function () {
  var host = document.getElementById("model3d");
  if (!host || !window.THREE) { return; }
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(30, 2, 0.01, 50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b7177, 0.8));
  var sun = new THREE.DirectionalLight(0xffffff, 0.7); sun.position.set(1.2, 3, 1.8); scene.add(sun);
  var model = new THREE.Group(); scene.add(model);

  function fluidMaterial(goc, owc) {
    // colour from the depth of each pixel: sharp contacts, smooth lighting
    var m = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.05, side: THREE.DoubleSide });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uGoc = { value: goc }; sh.uniforms.uOwc = { value: owc };
      sh.vertexShader = "varying float vH;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvH = position.y;");
      sh.fragmentShader = "varying float vH;\nuniform float uGoc;\nuniform float uOwc;\n" + sh.fragmentShader.replace(
        "vec4 diffuseColor = vec4( diffuse, opacity );",
        "vec3 cW = vec3(0.110, 0.733, 0.929), cO = vec3(0.075, 0.075, 0.08), cG = vec3(0.62, 0.65, 0.68);\n" +
        "float w = fwidth(vH) * 1.2;\n" +
        "vec3 fc = mix(cW, cO, smoothstep(uOwc - w, uOwc + w, vH));\n" +
        "fc = mix(fc, cG, smoothstep(uGoc - w, uGoc + w, vH));\n" +
        "vec4 diffuseColor = vec4( fc, opacity );");
    };
    m.extensions = { derivatives: true };
    return m;
  }

  fetch("volve.bin?" + Date.now()).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
    var dv = new DataView(buf), NI = dv.getInt32(0, true), NJ = dv.getInt32(4, true);
    var goc = dv.getFloat32(8, true), owc = dv.getFloat32(12, true);
    var N = new Float32Array(buf, 16, (NI + 1) * (NJ + 1) * 4);
    var M = new Uint8Array(buf, 16 + N.byteLength, NI * NJ);
    var nn = (NI + 1) * (NJ + 1);
    function on(j, i) { return j >= 0 && j < NJ && i >= 0 && i < NI && M[j * NI + i] === 1; }
    function node(j, i) { return j * (NI + 1) + i; }
    // top and base: shared vertices (smooth normals)
    var p = new Float32Array(nn * 6);
    for (var n = 0; n < nn; n++) {
      p[n * 3] = N[n * 4]; p[n * 3 + 1] = N[n * 4 + 2]; p[n * 3 + 2] = N[n * 4 + 1];
      p[(nn + n) * 3] = N[n * 4]; p[(nn + n) * 3 + 1] = N[n * 4 + 3]; p[(nn + n) * 3 + 2] = N[n * 4 + 1];
    }
    var idx = [], wall = [];
    function v(o, k) { return [p[(o + k) * 3], p[(o + k) * 3 + 1], p[(o + k) * 3 + 2]]; }
    function quad(a, b) {
      var t0 = v(0, a), t1 = v(0, b), b0 = v(nn, a), b1 = v(nn, b);
      wall.push.apply(wall, t0.concat(b0, t1, t1, b0, b1));
    }
    for (var j = 0; j < NJ; j++) {
      for (var i = 0; i < NI; i++) {
        if (!on(j, i)) { continue; }
        var a = node(j, i), b = node(j, i + 1), c = node(j + 1, i + 1), d = node(j + 1, i);
        idx.push(a, d, c, a, c, b);
        idx.push(nn + a, nn + b, nn + c, nn + a, nn + c, nn + d);
        if (!on(j - 1, i)) { quad(b, a); }
        if (!on(j + 1, i)) { quad(d, c); }
        if (!on(j, i - 1)) { quad(a, d); }
        if (!on(j, i + 1)) { quad(c, b); }
      }
    }
    var mat = fluidMaterial(goc, owc);
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setIndex(idx); g.computeVertexNormals();
    model.add(new THREE.Mesh(g, mat));
    var gw = new THREE.BufferGeometry();
    gw.setAttribute("position", new THREE.Float32BufferAttribute(wall, 3));
    gw.computeVertexNormals();
    model.add(new THREE.Mesh(gw, mat));
    // grid lines on the top surface, every 3 cells
    var L = [], lift = 0.002;
    for (var jj = 0; jj <= NJ; jj += 3) {
      for (var ii = 0; ii < NI; ii++) {
        if (on(jj, ii) || on(jj - 1, ii)) { var s = node(jj, ii), e = node(jj, ii + 1); L.push(p[s*3], p[s*3+1] + lift, p[s*3+2], p[e*3], p[e*3+1] + lift, p[e*3+2]); }
      }
    }
    for (var i2 = 0; i2 <= NI; i2 += 3) {
      for (var j2 = 0; j2 < NJ; j2++) {
        if (on(j2, i2) || on(j2, i2 - 1)) { var s2 = node(j2, i2), e2 = node(j2 + 1, i2); L.push(p[s2*3], p[s2*3+1] + lift, p[s2*3+2], p[e2*3], p[e2*3+1] + lift, p[e2*3+2]); }
      }
    }
    var gl = new THREE.BufferGeometry();
    gl.setAttribute("position", new THREE.Float32BufferAttribute(L, 3));
    model.add(new THREE.LineSegments(gl, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 })));
    // the camera distance that keeps the whole model in the frame from any angle
    // (from the vertices the surfaces use: the unused grid nodes hold no depth)
    var box = new THREE.Box3(), pt = new THREE.Vector3();
    for (var u = 0; u < idx.length; u++) { box.expandByPoint(pt.set(p[idx[u] * 3], p[idx[u] * 3 + 1], p[idx[u] * 3 + 2])); }
    var sph = new THREE.Sphere(); box.getBoundingSphere(sph); radius = sph.radius; centre.copy(sph.center);
    host.classList.add("ready");
  });

  var yaw = 0.7, pitch = 0.45, drag = null, idle = 0, radius = 1, centre = new THREE.Vector3();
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
    var d = radius / Math.sin(Math.atan(fit)) * 0.72;   // a flat slab: the sphere fit is too loose
    camera.position.set(d * Math.cos(pitch) * Math.sin(yaw), d * Math.sin(pitch), d * Math.cos(pitch) * Math.cos(yaw));
    camera.position.add(centre); camera.lookAt(centre);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
})();
