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
glass = (.018, .073, .105)


def piece(name, faces):
    # Local x, height, outward depth. Convert to Blender Z-up.
    vertices, colors, indices = [], [], []
    for points, color in faces:
        start = len(vertices)
        vertices.extend((x, -z, y) for x, y, z in points)
        indices.append(tuple(range(start, start + len(points))))
        colors.extend([(*color, 1)] * len(points))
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
    piece(name+'Glass', [panel(a,b,sill+.08,head-.08,-.13,glass)
                         for a,b in [(-w+.08,-.04),(.04,w-.08)]])
    if name.startswith('Bay'):
        piece(name+'Sill', block(-w-.09,w+.09,sill-.09,sill,-.03,.12,cream))


def block(x, right, y, top, z, front, color):
    # A closed box, including underside for views from street level.
    corners = [(x,front), (right,front), (right,z), (x,z)]
    faces = []
    for a,b in zip(corners, corners[1:] + corners[:1]):
        faces.append(([(a[0],y,a[1]),(b[0],y,b[1]),(b[0],top,b[1]),(a[0],top,a[1])],color))
    for row, h in [(corners,top),(corners[::-1],y)]:
        faces.append(([(a,h,b) for a,b in row],color))
    return faces


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i in range(6):
        bay('Bay'+str(i), 3.3, [2,2.4,1.6][i%3], [.8,.52,.94][i%3],
            [2.65,2.8,2.5][i%3], [peach,cream,teal,(.5,.24,.16),(.65,.74,.76),(.95,.72,.43)][i])
        # Roof plant on a shared plinth. Different profiles for each roof.
        base = block(-2,2,0,.22,-1.5,1.5,teal)
        if i == 0:
            for x in (-1.8,.2):
                base += block(x,x+1.6,.22,1.3,-1,1,cream)
                for y in (.5,.7,.9):
                    base.append(panel(x+.1,x+1.5,y,y+.09,1.01,teal))
        elif i == 1:
            import math
            ring = [(1.36*math.cos(j*math.pi/6),-1.36*math.sin(j*math.pi/6)) for j in range(12)]
            for a,b in zip(ring,ring[1:]+ring[:1]):
                base.append(([(a[0],.22,a[1]),(b[0],.22,b[1]),(b[0],3,b[1]),(a[0],3,a[1])],peach))
            base.append(([(x,3,z) for x,z in ring],cream))
        elif i == 2:
            base += block(-2,2,.22,2.9,-1.5,1.5,cream)+[panel(-.6,.6,.22,2.5,1.51,teal)]
        elif i == 3:
            for x in (-.8,.8):
                base += block(x,x+.12,.22,5+x,-.1,.1,cream)
        elif i == 4:
            for x in (-1.9,-.6,.7):
                base += block(x,x+1.2,.22,.46,-1.4,1.4,glass)
        else:
            base += block(-1.6,1.6,.22,1.2,-1,1,cream)+block(-.8,.8,1.2,2,-.6,.6,teal)
        piece('Roof'+str(i),base)
    for i in range(4):
        bay('Shop'+str(i),4.5,2.45+.1*i,.09,3.32+.12*i,[cream,teal,peach,cream][i])
        cloth = [teal,peach,(.72,.18,.09),(.16,.33,.52)][i]
        piece('Shade'+str(i),block(-1.39,1.39,3.32,3.48,-.02,.72+.22*i,cloth)
              +block(-1.39,1.39,3.12,3.32,.66+.22*i,.72+.22*i,cloth))
        piece('Cap'+str(i),[panel(-.5,.5,0,.31+.12*i,0,cream),
                            panel(-.5,.5,.31+.12*i,.44+.14*i,0,cloth)])
    for i in range(3):
        rail = block(-1.22,1.22,0,.15,-.02,1.08,cream)
        for j in range(i+2):
            x = -1.2+j*2.34/(i+1)
            rail += block(x,x+.06,.15,1.04,.98,1.05,teal)
        piece('Balcony'+str(i),rail+block(-1.23,1.23,1.04,1.12,.96,1.07,teal))
    # Crown skylines: spire, twin towers, gate, staircase, comb, cross, sail, lantern.
    shapes = [
        [(0,7,3),(0,3,7),(0,.4,12)],
        [(-2,3,8),(2,3,8)],
        [(-3,1,7),(3,1,7),(0,7,1,7)],
        [(-3,2,3),(-1,2,5),(1,2,7),(3,2,9)],
        [(j,1,8 if j==0 else 5) for j in (-4,-2,0,2,4)],
        [(0,2,10),(0,8,2,5)],
        [(j,1,10-j*j*.28) for j in range(-5,1)],
        [(0,3,5),(0,7,2,5),(0,2,2,7)]]
    for i,shape in enumerate(shapes):
        faces = []
        for x,w,h,*offset in shape:
            y = offset[0] if offset else 0
            faces += block(x-w/2,x+w/2,y,y+h,-2,2,teal if y==0 else cream)
        piece('Crown'+str(i),faces)
    # Deep transom and fluted entrance jambs.
    piece('Portal',block(-.72,-.55,0,2.75,-.12,.08,cream)
          +block(.55,.72,0,2.75,-.12,.08,cream)+block(-.55,.55,2.58,2.75,-.12,.08,cream))
    piece('Door', [panel(-.55,.55,.09,2.58,-.1,teal),panel(-.44,.44,.27,2.47,-.085,glass),
                   panel(.32,.37,.95,1.4,-.069,cream)])
    piece('Porch',block(-1.2,1.2,0,.09,-.15,.58,cream))
    piece('Light', [panel(-.5,.5,0,1,0,(1,.56,.21))])
    piece('Deck', [([(-.5,0,.5),(.5,0,.5),(.5,0,-.5),(-.5,0,-.5)], (.32,.34,.35))])
    piece('Pier', [panel(-.5,.5,0,1,0,cream)])
    piece('Ribbon', [panel(-.5,.5,0,1,0,glass)])
    piece('Card', [panel(-.5,.5,0,1,0,(.016,.028,.043))])
    piece('Corner',block(-.09,.09,0,1,-.09,.09,cream))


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
