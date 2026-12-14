# T-025 S0 · Blender feasibility

**S1 feasible in this sandbox? Yes**, using the preinstalled Blender 4.3.2
and its bundled bpy. This result depends on that installation. A fresh
sandbox without Blender would need another installation path. S0 ends here.

## Environment and reproduction

Base `ec09f7ae27d2af68982fe77ece6b3ac75b590716`, Linux x86-64.
PyPI returned HTTP 200 and `npm ping` returned PONG. Python 3.12.14,
pip 25.0.1, Node v24.22.3, npm 11.19.1. Run from the repository root.

```sh
blender -v
python3 -V
node -v
npm -v
work=$(mktemp -d)
python3 -m venv "$work/env"
"$work/env/bin/pip" install --only-binary=:all: bpy
curl -fL https://download.blender.org/release/Blender4.3/blender-4.3.2-linux-x64.tar.xz -o "$work/blender.tar.xz"
```

Neither install worked. PyPI offered no compatible cp312 wheel and the
official portable download returned HTTP 403. The existing /usr/bin/blender
ran the script headlessly. It reported a read-only extension cache and
missing libextern_draco.so. The raw export succeeded, with Draco handled
separately by the CLI. npm's default cache was unwritable, so use a local cache.

```sh
time blender -b --python-exit-code 1 -P tools/blender/probe.py | tee "$work/export.log"
BAY=$(awk '/bay.glb .*COLOR_0/ {print $1}' "$work/export.log")
cp "$BAY" "$work/bay.glb"
cd "$work"
npm i --cache "$work/cache" @gltf-transform/cli@4.5.1 gltf-validator@2.0.0-dev.3.10 playwright-core@1.66.0
for mode in draco false; do
  time node_modules/.bin/gltf-transform optimize bay.glb "$mode.glb" --compress "$mode"
done
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
import validator from 'gltf-validator'
for (const name of ['bay','draco','false']) {
  const b = readFileSync(name+'.glb')
  const doc = JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
  const result = await validator.validateBytes(b)
  console.log(name, b.length, doc.extensionsRequired ?? [],
    doc.meshes[0].primitives[0].attributes, result.info.totalTriangleCount, result.issues)
}
JS
```

## Output and loader verification

One mesh with a recessed pane, frame and sill. The raw export contained
only the Bay node. All three files retained COLOR_0 and 120 triangles.

| GLB | Bytes | Required extensions | Errors / warnings / infos / hints | Loaded colours / positions |
| --- | ---: | --- | --- | ---: |
| bay | 9,352 | none | 0 / 0 / 0 / 0 | 240 / 240 |
| draco | 1,600 | KHR_draco_mesh_compression | 0 / 0 / 2 / 0 | 240 / 240 |
| false | 8,276 | none | 0 / 0 / 0 / 0 | 208 / 208 |

Khronos npm validator reported UNSUPPORTED_EXTENSION at /extensionsUsed/0
and UNUSED_OBJECT at /bufferViews/0 for Draco. It cannot check the compressed
payload. No output required meshopt or any unsupported game extension.

For an independent decode check, served the repo with
`python3 -m http.server 8123 --bind 127.0.0.1`. Playwright Core drove
headless Chromium 156.0.8078.79 with SwiftShader. A temporary page on that
origin used the index.html import map and the vendored three/addons loaders.
For each file, passed the bytes from Node to the browser and ran
`await new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('./libs/draco/')).parseAsync(bytes.buffer, '')`.
Each scene returned one mesh, 120 indexed triangles and material.vertexColors
enabled. No game integration, phone FPS, offline or visual quality test.

## Build-time estimate for 40 comparable pieces

- One cold process took 1.50 s wall time including reset/build (0.122 s)
  and first export/check (0.217 s). Allow about 1.4 s once for process
  overhead and first-use costs, including shutdown.
- Five further calls to probe.main() in one Blender process took 33–72 ms
  each including a scene reset and export (median 65 ms). At that median,
  40 pieces cost about 2.6 s plus startup, roughly 4 s total before optimization.
- One CLI invocation took 0.46 s for Draco or 0.34 s uncompressed.
  At five category files and one mode, budget roughly 6 s overall if
  similar costs hold. This extrapolation excludes installation, authoring,
  validation and browser testing. More complex geometry, textures and CPU
  contention can increase it. No full kit was built.
