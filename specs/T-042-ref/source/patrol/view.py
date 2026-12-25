import bpy, numpy as np, math, os
from mathutils import Vector
MATS = {}
def material(name, col, rough=.4, metal=0, coat=0, emit=0, alpha=1, trans=0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; I = b.inputs; I['Base Color'].default_value = (*col, 1); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal
    I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .04; I['Alpha'].default_value = alpha; I['Transmission Weight'].default_value = trans
    if emit: I['Emission Color'].default_value = (*col, 1); I['Emission Strength'].default_value = emit
    MATS[name] = m; return m
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
def add(M, name, pal):
    me = bpy.data.meshes.new(name); me.vertices.add(len(M.v)); me.vertices.foreach_set('co', M.v.astype(np.float32).ravel()); k = len(M.f)
    me.loops.add(k*3); me.loops.foreach_set('vertex_index', M.f.ravel().astype(np.int32)); me.polygons.add(k); me.polygons.foreach_set('loop_start', np.arange(0, k*3, 3, dtype=np.int32))
    names = sorted(set(M.m.tolist()))
    for n in names: me.materials.append(material(n, **pal[n]))
    me.polygons.foreach_set('material_index', np.array([names.index(q) for q in M.m], np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(k, bool))
    me.normals_split_custom_set(M.n[M.f.ravel()].astype(np.float32).tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def add_decal(M, img):
    k = len(M.f); me = bpy.data.meshes.new('dec'); me.from_pydata(M.v.tolist(), [], M.f.tolist()); me.update(); l = me.uv_layers.new(name='u'); u = M.uv[M.f.ravel()].copy(); u[:, 1] = 1-u[:, 1]; l.data.foreach_set('uv', u.astype(np.float32).ravel())
    if 'decal_' not in MATS:
        m = material('decal_', (1, 1, 1), .45); nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(img)); b = nt.nodes['Principled BSDF']; nt.links.new(t.outputs[0], b.inputs['Base Color']); nt.links.new(t.outputs[1], b.inputs['Alpha'])
    me.materials.append(MATS['decal_']); me.polygons.foreach_set('use_smooth', np.ones(k, bool)); me.normals_split_custom_set(M.n[M.f.ravel()].astype(np.float32).tolist()); o = bpy.data.objects.new('dec', me); bpy.context.scene.collection.objects.link(o)
def studio(dark=False):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .57, .60, 1) if not dark else (.02, .025, .035, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    def area(loc, size, e, tgt=(0, 0, .5)):
        l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = e; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    if not dark: area((0, 0, 5), (7, 1.6), 520); area((2, 6, 2.6), (7, 1.0), 260); area((6.5, 1, 2.4), (4, 1), 170); area((-6.5, 1, 2.6), (4, 1), 150); area((0, -6, 2.6), (7, 1), 200)
    bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(material('floor', (.42, .43, .44), .55))
def render(path, cam, tgt, lens=70, res=(1100, 560), spp=40):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); o.location = cam; o.rotation_euler = (Vector(tgt)-Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o
    s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.max_bounces = 8; s.render.resolution_x, s.render.resolution_y = res; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.filepath = path; bpy.ops.render.render(write_still=True)
VIEWS = {'mL': ((2.4, 2.3, 1.35), (.38, .92, 1.03), 105), 'mR': ((2.4, -2.3, 1.35), (.38, -.92, 1.03), 105), 'mB': ((-2.2, 2.2, 1.45), (.32, .95, 1.03), 105), 'mF': ((6, 0, 1.2), (.4, 0, 1.0), 95), 'side': ((0, 14, 1.0), (0, 0, .62), 100), 'front': ((13, 0, 1.1), (0, 0, .72), 135), 'rear': ((-13, 0, 1.15), (0, 0, .62), 150), 'q': ((6.2, 4.6, 1.35), (.05, 0, .55), 56), 'rq': ((-6.2, 4.6, 1.7), (-.05, 0, .55), 56), 'lamp': ((4.2, 1.9, .95), (1.9, .55, .50), 85), 'tail': ((-4.6, 1.7, 1.0), (-2.0, .45, .55), 75), 'flank': ((1.6, 5.2, .95), (.55, .6, .62), 70), 'whl': ((1.9, 3.6, .55), (1.36, .9, .36), 100), 'cab': ((2.6, 2.8, 1.9), (.1, .2, .95), 75), 'top': ((0, .01, 14), (0, 0, 0), 90)}
def views(pre, names, **kw):
    for n in names: c, t, l = VIEWS[n]; render(os.path.abspath(f'{pre}_{n}.png'), c, t, l, **kw)
def sheet(out, files, cols=2, w=900):
    from PIL import Image
    im = [Image.open(f).convert('RGB') for f in files]; h = int(w*im[0].height/im[0].width); im = [i.resize((w, h)) for i in im]; r = (len(im)+cols-1)//cols; S = Image.new('RGB', (cols*w, r*h))
    for i, q in enumerate(im): S.paste(q, ((i % cols)*w, i//cols*h))
    S.save(out, quality=90)
