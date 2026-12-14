"""Run with blender -b --python-exit-code 1 -P tools/blender/probe.py."""

import json
import struct
import tempfile
from pathlib import Path
from time import perf_counter

import bmesh
import bpy


def build_bay():
    # Metres, Z up. The street faces the negative Y side of the wall.
    bm = bmesh.new()
    colors = bm.verts.layers.float_color.new("Color")

    def box(x0, x1, y0, y1, z0, z1, rgb):
        for vert in bmesh.ops.create_cube(bm, size=2)["verts"]:
            vert.co = tuple(hi if value > 0 else lo for value, (lo, hi) in
                            zip(vert.co, ((x0, x1), (y0, y1), (z0, z1))))
            vert[colors] = (*rgb, 1.0)

    wall = (0.75, 0.52, 0.34)
    trim = (0.95, 0.88, 0.73)
    for left, right in [(-1.5, -1), (1, 1.5)]:
        box(left, right, -0.2, 0.2, 0, 3, wall)
    for bottom, top in [(0, 0.8), (2.4, 3)]:
        box(-1, 1, -0.2, 0.2, bottom, top, wall)
    for left, right in [(-1, -0.9), (0.9, 1)]:
        box(left, right, -0.10, 0, 0.8, 2.4, trim)
    for bottom, top in [(0.8, 0.9), (2.3, 2.4)]:
        box(-0.9, 0.9, -0.10, 0, bottom, top, trim)
    box(-0.9, 0.9, -0.06, -0.02, 0.9, 2.3, (0.03, 0.12, 0.22))
    box(-1.1, 1.1, -0.34, -0.2, 0.7, 0.8, trim)

    mesh = bpy.data.meshes.new("Bay")
    bm.to_mesh(mesh)
    bm.free()
    mesh.color_attributes.active_color_index = 0
    bpy.context.collection.objects.link(bpy.data.objects.new("Bay", mesh))


def inspect_glb(path):
    data = path.read_bytes()
    magic, version, size, length, kind = struct.unpack_from("<4sIII4s", data)
    if (magic, version, size, kind) != (b"glTF", 2, len(data), b"JSON"):
        raise ValueError("Invalid GLB header")
    doc = json.loads(data[20:20 + length])
    if len(doc["nodes"]) != 1 or doc["nodes"][0].get("name") != "Bay":
        raise ValueError("Expected only the bay")
    triangles = 0
    for prim in doc["meshes"][0]["primitives"]:
        attrs = prim["attributes"]
        if "COLOR_0" not in attrs or prim.get("mode", 4) != 4:
            raise ValueError("Expected vertex-coloured triangles")
        triangles += doc["accessors"][prim.get("indices", attrs["POSITION"])]["count"] // 3
    print(f"{path} | {size} bytes | COLOR_0 | {triangles} triangles")


def main():
    start = perf_counter()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_bay()
    built = perf_counter()
    path = Path(tempfile.mkdtemp(prefix="t025-")) / "bay.glb"
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB",
                              export_apply=True, export_yup=True, export_animations=False,
                              export_vertex_color="ACTIVE",
                              export_active_vertex_color_when_no_material=True)
    inspect_glb(path)
    print(f"Reset + build {built-start:.4f}s, export + check {perf_counter()-built:.4f}s")


if __name__ == "__main__":
    main()
