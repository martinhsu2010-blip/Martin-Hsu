"""Blender -b --python-exit-code 1 -P tools/blender/build_kit.py
Requires @gltf-transform/cli 4.5.1 on PATH and gltf-validator in NODE_PATH.
"""
import json
from pathlib import Path
import struct
import subprocess
import tempfile

import bpy

OUT = Path('assets/kit')
cream = (.94, .81, .62)
peach = (.85, .42, .29)
teal = (.03, .26, .27)
glass = (.045, .17, .23)


def piece(name, faces):
    # Local x, height, outward depth. Convert to Blender Z-up.
    vertices, colors, indices = [], [], []
    for points, color in faces:
        start = len(vertices)
        vertices.extend((x, -z, y) for x, y, z in points)
        indices.append(tuple(range(start, start + 4)))
        colors.extend([(*color, 1)] * 4)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], indices)
    attr = mesh.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='POINT')
    for item, color in zip(attr.data, colors):
        item.color = color
    mesh.color_attributes.active_color_index = 0
    bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))


def panel(x, right, y, top, z, color):
    return [(x,y,z), (right,y,z), (right,top,z), (x,top,z)], color


def bay(name, height, width, sill, head, wall):
    w = width / 2
    surround = [panel(-1.8,-w,0,height,0,wall), panel(w,1.8,0,height,0,wall),
                panel(-w,w,0,sill,0,wall), panel(-w,w,head,height,0,wall)]
    corners = [(-w,sill), (w,sill), (w,head), (-w,head)]
    for a,b in zip(corners, corners[1:] + corners[:1]):
        surround.append(( [(*a,0), (*b,0), (*b,-.12), (*a,-.12)], cream))
    piece(name+'Wall', surround)
    piece(name+'Frame', [panel(x,x+.08,sill,head,-.12,teal) for x in (-w,-.04,w-.08)] +
          [panel(-w,w,y,y+.08,-.12,teal) for y in (sill,head-.08)])
    piece(name+'Glass', [panel(-w,w,sill,head,-.145,glass)])


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bay('Bay', 3.3, 2, .8, 2.65, peach)
    bay('Shop', 4.5, 2.8, .12, 3.55, cream)
    piece('ShopLight', [panel(-1.8,1.8,3.9,4.07,.012,(1,.45,.14))])
    piece('Deck', [([(-.5,0,.5),(.5,0,.5),(.5,0,-.5),(-.5,0,-.5)], (.32,.34,.35))])
    piece('Cap', [panel(-.5,.5,0,.42,0,cream), panel(-.5,.5,.42,.52,0,teal)])


def manifest(path):
    data = path.read_bytes()
    doc = json.loads(data[20:20+struct.unpack_from('<I', data, 12)[0]])
    assert doc.get('extensionsRequired') == ['KHR_draco_mesh_compression']
    nodes = {}
    for node in doc['nodes']:
        prim, = doc['meshes'][node['mesh']]['primitives']
        pos = doc['accessors'][prim['attributes']['POSITION']]
        nodes[node['name']] = dict(attributes=sorted(prim['attributes']), vertices=pos['count'],
                                   triangles=doc['accessors'][prim['indices']]['count']//3,
                                   bounds=[pos['min'], pos['max']], material=prim.get('material'))
    return nodes


if __name__ == '__main__':
    build()
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(tmp)/'raw.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_animations=False, export_vertex_color='ACTIVE',
                                  export_active_vertex_color_when_no_material=True)
        subprocess.run(['node', '-e', """
            require('gltf-validator').validateBytes(require('fs').readFileSync(process.argv[1]))
              .then(({issues:i})=>{console.log(i); if(i.numErrors||i.numWarnings) process.exit(1)})
        """, str(raw)], check=True)
        target = OUT/'kit-near.glb'
        subprocess.run(['gltf-transform','optimize',str(raw),str(target),'--compress','draco',
                        '--join','false','--simplify','false','--instance','false'], check=True)
        (OUT/'manifest.json').write_text(json.dumps(manifest(target), indent=2, sort_keys=True)+'\n')
