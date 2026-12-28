"""Blender: detailed stylised assembly hall in a clean 2D-cartoon look (owner style test 2026-12-28).

Run:  blender -b -P tools/blender/assembly_env.py -- <tex_dir> <out_png> [shot] [res_x]
Cartoon system: every material is Diffuse -> Shader to RGB -> constant ColorRamp bands x base colour -> Emission
(flat toon bands that still follow the key light and its shadows), Freestyle ink lines on silhouettes/creases,
bevel modifiers on all hard-surface parts, EEVEE with soft shadows + AO, Standard view transform (no filmic wash).
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
TEX = os.path.abspath(argv[0] if argv else "out/blender/tex")
OUT = os.path.abspath(argv[1] if len(argv) > 1 else "out/blender/assembly.png")
SHOT = argv[2] if len(argv) > 2 else "wide"
RESX = int(argv[3]) if len(argv) > 3 else 1920
FLAGS = os.path.join(os.path.dirname(TEX), "flags")

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ------------------------------------------------------------------ cartoon material library
MATS = {}
def toon(name, color=(1, 1, 1), image=None, bands=(0.62, 0.84, 1.0), steps=(0.18, 0.55), proj=None, alpha=False, emit=None, pr=1.0, pk=1.0):
    key = name
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    N.clear()
    out = N.new("ShaderNodeOutputMaterial")
    if emit is not None:
        e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = (*emit, 1); e.inputs[1].default_value = 1.0
        L.new(e.outputs[0], out.inputs[0]); MATS[key] = m; return m
    dif = N.new("ShaderNodeBsdfDiffuse"); s2r = N.new("ShaderNodeShaderToRGB")
    ramp = N.new("ShaderNodeValToRGB"); ramp.color_ramp.interpolation = "CONSTANT"
    el = ramp.color_ramp.elements
    el[0].position = 0.0; el[0].color = (bands[0],) * 3 + (1,)
    el[1].position = steps[0]; el[1].color = (bands[1],) * 3 + (1,)
    e3 = el.new(steps[1]); e3.color = (bands[2],) * 3 + (1,)
    mul = N.new("ShaderNodeMixRGB"); mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1.0
    amb = N.new("ShaderNodeMixRGB"); amb.blend_type = "MIX"; amb.inputs[0].default_value = 1.0
    L.new(dif.outputs[0], s2r.inputs[0]); L.new(s2r.outputs[0], ramp.inputs[0])
    base_out = None
    if image:
        tx = N.new("ShaderNodeTexImage"); tx.image = bpy.data.images.load(image, check_existing=True)
        tx.extension = "CLIP" if proj == "front" else "REPEAT"
        if proj == "front":   # planar front projection (flag stays undistorted from the front, like 2D countryballs)
            tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping")
            mp.inputs["Location"].default_value = (0.5, 0.5, 0); mp.inputs["Scale"].default_value = (-0.5 / (pr * pk), 0.5 / (pr * pk), 1)   # camera looks from +Y: screen-right = -X; pr = ball radius
            sep = N.new("ShaderNodeSeparateXYZ"); comb = N.new("ShaderNodeCombineXYZ")
            L.new(tc.outputs["Object"], sep.inputs[0]); L.new(sep.outputs[0], comb.inputs[0]); L.new(sep.outputs[2], comb.inputs[1])
            L.new(comb.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], tx.inputs[0])
        base_out = tx.outputs[0]
        if color != (1, 1, 1):
            tint = N.new("ShaderNodeMixRGB"); tint.blend_type = "MULTIPLY"; tint.inputs[0].default_value = 1.0
            L.new(tx.outputs[0], tint.inputs[1]); tint.inputs[2].default_value = (*color, 1); base_out = tint.outputs[0]
    else:
        rgb = N.new("ShaderNodeRGB"); rgb.outputs[0].default_value = (*color, 1); base_out = rgb.outputs[0]
    L.new(ramp.outputs[0], mul.inputs[1]); L.new(base_out, mul.inputs[2])
    em = N.new("ShaderNodeEmission"); L.new(mul.outputs[0], em.inputs[0]); em.inputs[1].default_value = 1.0
    if alpha and image:
        tr = N.new("ShaderNodeBsdfTransparent"); mix = N.new("ShaderNodeMixShader")
        L.new(tx.outputs[1], mix.inputs[0]); L.new(tr.outputs[0], mix.inputs[1]); L.new(em.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])
        m.blend_method = "BLEND"; m.shadow_method = "NONE"
    else:
        L.new(em.outputs[0], out.inputs[0])
    MATS[key] = m; return m

def srgb(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

GREEN, GREEN2, GREEN3 = toon("green", srgb("#4f8f4a")), toon("green2", srgb("#3f7a3c")), toon("green3", srgb("#5a9a52"))
GOLD = toon("gold", srgb("#e6ad2e"), bands=(0.6, 0.86, 1.15))
BLACK = toon("black", srgb("#18191b"))
WOOD, WOOD2 = toon("wood", srgb("#8f5c33")), toon("wood2", srgb("#6e4526"))
DESK = toon("desktop", srgb("#5c8a52"))
CHAIR = toon("chair", srgb("#2f4f86")); METAL = toon("metal", srgb("#3a3d42"))
STONE = toon("stone", image=f"{TEX}/stone_green.png"); BSTONE = toon("bstone", image=f"{TEX}/stone_black.png")
WALL = toon("goldwall", image=f"{TEX}/goldwall.png", bands=(0.72, 0.9, 1.0))
FLOOR = toon("floor", image=f"{TEX}/floor.png", bands=(0.6, 0.85, 1.0))
CURT = toon("curtain", image=f"{TEX}/curtain.png")
PAPER = toon("paper", image=f"{TEX}/paper.png")
SCREEN = toon("screen", emit=None, image=f"{TEX}/screen.png", bands=(1, 1, 1))
MEDAL = toon("medal", image=f"{TEX}/medal.png", alpha=True, bands=(0.9, 1.0, 1.1))
CORNICE = toon("cornice", srgb("#a8650f")); BEAM = toon("beam", srgb("#4a3624")); CEIL = toon("ceil", srgb("#2a2320"))
SIDEW = toon("sidewall", srgb("#c98418")); PLATE = toon("plate", srgb("#3a2a1e")); TRIM = toon("trim", srgb("#2b5a4b"))
LAMPGLOW = toon("glow", emit=(1.0, 0.93, 0.7)); BLUE = toon("blue", srgb("#2a5f8f"))

# ------------------------------------------------------------------ modelling helpers
COL = bpy.data.collections.new("Hall"); sc.collection.children.link(COL)
def link(o): COL.objects.link(o); return o
def bevel(o, w=0.03, seg=3):
    md = o.modifiers.new("bevel", "BEVEL"); md.width = w; md.segments = seg; md.limit_method = "ANGLE"; md.harden_normals = False
    return o
def box(name, loc, size, mat, rot=(0, 0, 0), bev=0.03):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    uvl = bm.loops.layers.uv.new()   # box-projected UVs in world units / 4 (stone grid keeps its size on every block)
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i])); a, b = [(1, 2), (0, 2), (0, 1)][ax]
        for l in f.loops: l[uvl].uv = (l.vert.co[a] / 4.0 + 0.5, l.vert.co[b] / 4.0 + 0.5)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot
    me.materials.append(mat); link(o)
    if bev: bevel(o, min(bev, min(size) * 0.3))
    return o
def cyl(name, loc, r, h, mat, seg=96, rot=(0, 0, 0), bev=0.02, r2=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot
    me.materials.append(mat); link(o)
    for p in me.polygons: p.use_smooth = True
    if bev: bevel(o, bev)
    return o
def sphere(name, loc, r, mat, scale=(1, 1, 1)):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=r)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); o.location = loc; o.scale = scale
    for p in me.polygons: p.use_smooth = True
    me.materials.append(mat); link(o); return o
def tube(name, pts, r, mat):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    o = bpy.data.objects.new(name, cu); cu.materials.append(mat); link(o); return o
def rail(name, a, b, h, mat, n=5, r=0.035):
    a, b = Vector(a), Vector(b)
    tube(name + "_top", [a + Vector((0, 0, h)), b + Vector((0, 0, h))], r, mat)
    tube(name + "_mid", [a + Vector((0, 0, h * 0.55)), b + Vector((0, 0, h * 0.55))], r * 0.6, mat)
    for i in range(n):
        q = a.lerp(b, i / (n - 1) if n > 1 else 0.5); tube(f"{name}_p{i}", [q, q + Vector((0, 0, h))], r * 0.8, mat)
def plane(name, loc, size, mat, rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], 0))
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x / size[0] + 0.5, l.vert.co.y / size[1] + 0.5)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot
    me.materials.append(mat); link(o); return o
def arc_wall(name, center, r, h, a0, a1, mat, thick=0.3, seg=96):
    """curved wall segment, inner face UV'd 0..1 around the arc (texture wraps once)"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); uv = bm.loops.layers.uv.new(); rows = []
    for i in range(seg + 1):
        a = a0 + (a1 - a0) * i / seg; x, y = center[0] + math.sin(a) * r, center[1] - math.cos(a) * r
        rows.append((bm.verts.new((x, y, 0)), bm.verts.new((x, y, h)), i / seg))
    for i in range(seg):
        (v0, v1, u0), (v2, v3, u1) = rows[i], rows[i + 1]
        f = bm.faces.new((v0, v2, v3, v1))
        for l, c in zip(f.loops, ((u0, 0), (u1, 0), (u1, 1), (u0, 1))): l[uv].uv = c
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); me.materials.append(mat); link(o)
    md = o.modifiers.new("solid", "SOLIDIFY"); md.thickness = thick
    for p in me.polygons: p.use_smooth = True
    return o

# Blender is Z-up: hall coordinates (x right, y depth (negative = back), z up)
# ------------------------------------------------------------------ architecture
arc_wall("BackWall", (0, -1.5), 11.0, 13.0, -1.25, 1.25, WALL)
arc_wall("Cornice", (0, -1.5), 10.85, 0.7, -1.28, 1.28, CORNICE, thick=0.5).location.z = 12.2
for k in range(15):                                     # pilasters with base + capital along the curved wall
    a = -1.15 + k * (2.3 / 14); x, y = math.sin(a) * 10.75, -1.5 - math.cos(a) * 10.75
    rz = -a
    box(f"Pil{k}", (x, y, 6.0), (0.5, 0.35, 12.0), toon("pil", srgb("#d18a18")), rot=(0, 0, rz), bev=0.05)
    box(f"PilB{k}", (x, y, 0.35), (0.75, 0.5, 0.7), CORNICE, rot=(0, 0, rz), bev=0.05)
    box(f"PilC{k}", (x, y, 11.75), (0.8, 0.55, 0.5), CORNICE, rot=(0, 0, rz), bev=0.05)
    if k < 14:                                          # recessed decorative panel between pilasters
        a2 = a + 2.3 / 28; x2, y2 = math.sin(a2) * 10.82, -1.5 - math.cos(a2) * 10.82
        box(f"Pan{k}", (x2, y2, 7.4), (1.25, 0.06, 4.2), toon("panel", srgb("#e9a52a"), bands=(0.7, 0.88, 1.0)), rot=(0, 0, -a2), bev=0.04)
        box(f"PanL{k}", (x2, y2, 3.2), (1.25, 0.06, 1.6), toon("panel", srgb("#e9a52a")), rot=(0, 0, -a2), bev=0.04)
# ceiling ring, coffers and radial beams, hanging lamps
cyl("CeilRing", (0, -2.0, 10.2), 12.0, 0.4, CEIL, seg=96, bev=0.05)
cyl("CeilHole", (0, -2.0, 10.0), 5.2, 0.42, toon("ceilin", srgb("#3a2c22")), seg=96, bev=0.05)
for i in range(16):
    a = i / 16 * 2 * math.pi
    box(f"Beam{i}", (math.sin(a) * 8.6, -2.0 - math.cos(a) * 8.6, 9.85), (0.38, 6.6, 0.38), BEAM, rot=(0, 0, -a), bev=0.06)
for i, x in enumerate((-6.5, -2.2, 2.2, 6.5)):
    y = -4.6 + abs(x) * 0.25
    tube(f"LampW{i}", [(x, y, 9.8), (x, y, 8.3)], 0.02, METAL)
    cyl(f"Lamp{i}", (x, y, 8.15), 0.55, 0.32, toon("shade", srgb("#d9a43a")), seg=32, r2=0.2, bev=0.02)
    sphere(f"Bulb{i}", (x, y, 7.98), 0.22, LAMPGLOW)
# side wall sections with screens and sconces
for sd in (-1, 1):
    box(f"Side{sd}", (sd * 9.7, -5.5, 4.5), (3.6, 0.6, 9.0), SIDEW, rot=(0, 0, sd * 0.55), bev=0.08)
    box(f"SideTrim{sd}", (sd * 9.62, -5.38, 8.6), (3.7, 0.7, 0.3), CORNICE, rot=(0, 0, sd * 0.55), bev=0.05)
    box(f"Mon{sd}", (sd * 9.35, -5.05, 5.6), (2.4, 0.14, 1.42), toon("monitor", srgb("#1d2024")), rot=(0, 0, sd * 0.55), bev=0.04)
    plane(f"MonS{sd}", (sd * 9.31, -4.97, 5.6), (2.15, 1.2), SCREEN, rot=(math.pi / 2, 0, sd * 0.55))
    for k, (dx, dy) in enumerate(((-1.25, 0.86), (1.25, -0.86))):
        cx, cy = sd * 9.35 + sd * dx * 0.85, -5.05 + dy * 0.5 * sd * sd
        box(f"Sc{sd}{k}", (cx, cy + 0.05, 3.2), (0.18, 0.1, 0.55), GOLD, rot=(0, 0, sd * 0.55), bev=0.03)
        sphere(f"ScG{sd}{k}", (cx, cy + 0.15, 3.5), 0.13, LAMPGLOW)
# presidium: green stone wall, upper bench, chairs + mics, black stone side blocks with gold trim
box("PresWall", (0, -6.2, 2.35), (7.4, 0.6, 4.1), STONE, bev=0.06)
box("PresTrim", (0, -6.2, 4.48), (7.8, 0.9, 0.2), TRIM, bev=0.05)
box("PresBench", (0, -6.6, 4.64), (6.2, 1.4, 0.12), WOOD, bev=0.04)
for sd in (-1, 1):
    box(f"Blk{sd}", (sd * 5.75, -5.8, 1.45), (4.1, 1.0, 2.5), BSTONE, bev=0.06)
    box(f"BlkG{sd}", (sd * 5.75, -5.8, 2.74), (4.2, 1.08, 0.08), GOLD, bev=0.03)
    box(f"BlkI{sd}", (sd * 5.75, -5.27, 1.45), (3.6, 0.05, 1.9), STONE, bev=0.02)
    box(f"BlkCap{sd}", (sd * 4.0, -6.2, 2.95), (0.5, 0.5, 0.3), GOLD, bev=0.06)
# floor + three stage tiers with gold rims
fl = plane("Floor", (0, 0, 0), (60, 40), FLOOR)
for name, (y, r, z, m) in {"T1": (-2.4, 6.6, 0.12, GREEN), "T2": (-3.0, 4.6, 0.36, GREEN3), "T3": (-3.5, 2.8, 0.6, GREEN)}.items():
    cyl(name, (0, y, z), r, 0.24, m, bev=0.03)
    t = bpy.ops.mesh.primitive_torus_add(major_radius=r - 0.02, minor_radius=0.05, location=(0, y, z + 0.12), major_segments=128, minor_segments=8)
    o = bpy.context.active_object; o.data.materials.append(GOLD); bpy.context.scene.collection.objects.unlink(o) if o.name in bpy.context.scene.collection.objects else None
    if o.name not in COL.objects: COL.objects.link(o)
# podium
box("Pod", (0, -2.95, 1.45), (2.6, 1.2, 1.55), BSTONE, bev=0.08)
box("PodIn", (0, -2.34, 1.45), (2.2, 0.04, 1.2), toon("podin", srgb("#2c3133")), bev=0.02)
box("PodBase", (0, -2.95, 0.72), (2.8, 1.35, 0.14), GOLD, bev=0.04)
box("PodTop", (0, -2.95, 2.27), (2.85, 1.35, 0.1), WOOD, bev=0.04)
plane("Medal", (0, -2.31, 1.47), (0.95, 0.95), MEDAL, rot=(math.pi / 2, 0, 0))
def mic(name, loc, rz=0):
    x, y, z = loc
    cyl(name + "b", (x, y, z + 0.02), 0.07, 0.04, toon("mic", srgb("#1c1e20")), seg=16, bev=0.01)
    dx, dy = math.sin(rz) * 0.08, -math.cos(rz) * 0.08
    tube(name + "s", [(x, y, z), (x + dx * 0.5, y + dy * 0.5, z + 0.18), (x + dx, y + dy, z + 0.3)], 0.012, toon("mic", srgb("#1c1e20")))
    sphere(name + "h", (x + dx, y + dy, z + 0.32), 0.035, toon("mic", srgb("#1c1e20")))
mic("PodMicL", (-0.5, -2.7, 2.32), 0.3); mic("PodMicR", (0.5, -2.7, 2.32), -0.3)
def chair(name, loc, rz):
    x, y, z = loc; rot = (0, 0, rz)
    def off(dx, dy): return (x + dx * math.cos(rz) - dy * math.sin(rz), y + dx * math.sin(rz) + dy * math.cos(rz))
    box(name + "s", (*off(0, 0), z + 0.5), (0.55, 0.55, 0.12), CHAIR, rot=rot, bev=0.04)
    box(name + "b", (*off(0, 0.25), z + 0.95), (0.55, 0.1, 0.8), CHAIR, rot=rot, bev=0.04)
    cyl(name + "l", (*off(0, 0), z + 0.25), 0.04, 0.5, METAL, seg=10, bev=0)
    cyl(name + "f", (*off(0, 0), z + 0.03), 0.25, 0.05, METAL, seg=24, bev=0.01)
for x in (-2.2, 0, 2.2): chair(f"PresCh{x}", (x, -7.3, 4.7), 0); mic(f"PresMic{x}", (x, -6.1, 4.7))
# side staircases with gold rails
for sd in (-1, 1):
    for i in range(5):
        box(f"St{sd}{i}", (sd * (7.6 + i * 0.6), -3.6, 0.15 + i * 0.28), (0.66, 3.0, 0.3 + i * 0.56), GREEN if i % 2 else GREEN3, bev=0.04)
    rail(f"RailA{sd}", (sd * 7.3, -2.0, 0.3), (sd * 10.4, -2.0, 1.55), 1.0, GOLD)
    rail(f"RailB{sd}", (sd * 7.3, -5.2, 0.3), (sd * 10.4, -5.2, 1.55), 1.0, GOLD)
# blue curtain with folds (wave geometry) + spotlight beam
me = bpy.data.meshes.new("Curtain"); bm = bmesh.new(); uvl = bm.loops.layers.uv.new(); cols = 60; vs = []
for i in range(cols + 1):
    u = i / cols; x = -2 + 4 * u; wv = math.sin(u * math.pi * 14) * 0.12
    vs.append((bm.verts.new((x, wv, 0)), bm.verts.new((x, wv, 11)), u))
for i in range(cols):
    (a0, a1, u0), (b0, b1, u1) = vs[i], vs[i + 1]; f = bm.faces.new((a0, b0, b1, a1))
    for l, c in zip(f.loops, ((u0, 0), (u1, 0), (u1, 1), (u0, 1))): l[uvl].uv = c
bm.to_mesh(me); bm.free(); cur = bpy.data.objects.new("Curtain", me); me.materials.append(CURT); link(cur)
cur.location = (11.4, -3.2, 0); cur.rotation_euler = (0, 0, 0.95)
for p in me.polygons: p.use_smooth = True
beam_m = bpy.data.materials.new("beam"); beam_m.use_nodes = True; bn = beam_m.node_tree.nodes; bn.clear()
eo = bn.new("ShaderNodeOutputMaterial"); be = bn.new("ShaderNodeEmission"); be.inputs[0].default_value = (1, 0.95, 0.8, 1); be.inputs[1].default_value = 0.5
bt = bn.new("ShaderNodeBsdfTransparent"); bmx = bn.new("ShaderNodeMixShader"); bmx.inputs[0].default_value = 0.07
beam_m.node_tree.links.new(bt.outputs[0], bmx.inputs[1]); beam_m.node_tree.links.new(be.outputs[0], bmx.inputs[2]); beam_m.node_tree.links.new(bmx.outputs[0], eo.inputs[0])
beam_m.blend_method = "BLEND"; beam_m.shadow_method = "NONE"
bc = cyl("Beam", (8.0, -4.0, 6.6), 1.2, 8.0, beam_m, seg=32, r2=0.15, bev=0, rot=(0.2, 0.75, 0)); bc.visible_shadow = False
NOINK = bpy.data.collections.new("NoInk"); sc.collection.children.link(NOINK); COL.objects.unlink(bc); NOINK.objects.link(bc)
# delegate desks: two curved rows, each desk with front panel, top, plate, papers, screen, mic and chair
def ddesk(name, loc, rz, plate_col):
    x, y, z = loc; rot = (0, 0, rz)
    def off(dx, dy): return (x + dx * math.cos(rz) - dy * math.sin(rz), y + dx * math.sin(rz) + dy * math.cos(rz))
    box(name + "b", (*off(0, 0), z + 0.48), (1.7, 0.75, 0.96), WOOD, rot=rot, bev=0.05)
    box(name + "f", (*off(0, -0.38), z + 0.5), (1.4, 0.04, 0.6), WOOD2, rot=rot, bev=0.02)
    box(name + "t", (*off(0, -0.02), z + 1.0), (1.85, 0.9, 0.07), DESK, rot=rot, bev=0.03)
    box(name + "p", (*off(0.45, -0.36), z + 1.13), (0.62, 0.05, 0.17), toon("plate" + plate_col, srgb(plate_col)), rot=(0.25, 0, rz), bev=0.02)
    plane(name + "pa", (*off(-0.25, -0.05), z + 1.045), (0.5, 0.36), PAPER, rot=(0, 0, rz + 0.2))
    box(name + "m", (*off(-0.55, 0.22), z + 1.24), (0.5, 0.04, 0.32), toon("monitor", srgb("#1d2024")), rot=(0, 0, rz + 0.3), bev=0.02)
    plane(name + "ms", (*off(-0.56, 0.195), z + 1.24), (0.44, 0.26), SCREEN, rot=(math.pi / 2, 0, rz + 0.3 + math.pi))
    mic(name + "mic", (*off(0.1, 0.1), z + 1.04), rz)
    chair(name + "c", (*off(0, 0.85), z), rz)
plates = ["#3a2a1e", "#2c3e5c", "#4a2a2a", "#2a4a3a"]
for ri, (R, n) in enumerate(((10.2, 7), (12.4, 8))):
    for sd in (-1, 1):
        for i in range(n):
            a = sd * (0.62 + i * (0.62 / n)); x = math.sin(a) * R; y = -3 + math.cos(a) * R * 0.62
            if y > 4.2 or math.hypot(x - 4.2, y - 1.6) < 3.2: continue
            if ri == 1: box(f"Tier{sd}{i}", (x, y, 0.15), (2.1, 2.0, 0.3), GREEN2, rot=(0, 0, -a), bev=0.04)
            ddesk(f"D{ri}{sd}{i}", (x, y, ri * 0.3), -a + math.pi, plates[(i + ri) % 4])
# foreground rails + front desk
rail("FgL", (-9, 3.4, 0), (-3.6, 3.8, 0), 1.0, BLACK, n=4, r=0.045)
rail("FgR", (3.6, 3.8, 0), (9, 3.4, 0), 1.0, BLACK, n=4, r=0.045)
fx, fy, frz = 4.2, 1.6, 0.25
def foff(dx, dy): return (fx + dx * math.cos(frz) - dy * math.sin(frz), fy + dx * math.sin(frz) + dy * math.cos(frz))
box("FDesk", (*foff(0, 0), 0.5), (3.2, 1.1, 1.0), WOOD, rot=(0, 0, frz), bev=0.06)
box("FDeskF", (*foff(0, 0.56), 0.52), (2.8, 0.04, 0.66), WOOD2, rot=(0, 0, frz), bev=0.02)
box("FDeskT", (*foff(0, 0), 1.04), (3.4, 1.25, 0.08), DESK, rot=(0, 0, frz), bev=0.03)
plane("FPap1", (*foff(-0.6, 0.05), 1.09), (0.7, 0.5), PAPER, rot=(0, 0, frz + 0.15))
plane("FPap2", (*foff(0.4, -0.1), 1.09), (0.7, 0.5), PAPER, rot=(0, 0, frz - 0.2))
box("FPlate", (*foff(0.95, 0.38), 1.2), (0.9, 0.08, 0.24), PLATE, rot=(-0.25, 0, frz), bev=0.03)
mic("FMic", (*foff(1.3, -0.2), 1.08), frz)

# ------------------------------------------------------------------ characters (existing countryball look: flat flag, ink hull, face)
def countryball(name, flag, facepng, loc, r):
    body = sphere(name, loc, r, toon("flag_" + name, image=f"{FLAGS}/{flag}.png", proj="front", bands=(0.68, 0.88, 1.0), steps=(0.2, 0.5), pr=r))
    body.rotation_euler = (0, 0, 0)
    fc = sphere(name + "_face", loc, r * 1.004, toon("face_" + name, image=facepng, proj="front", alpha=True, bands=(0.85, 0.95, 1.0), pr=r, pk=0.78))
    ink = sphere(name + "_ink", loc, r * 1.05, toon("ballink", emit=(0.01, 0.01, 0.01)))
    mi = MATS["ballink"]; mi.use_backface_culling = True
    bm = bmesh.new(); bm.from_mesh(ink.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(ink.data); bm.free()
    return body
# front projection uses object X,Z (viewer at +Y)
countryball("Italy", "it", f"{TEX}/face_angry.png", (0, -3.35, 2.68), 0.55)
countryball("France", "fr", f"{TEX}/face_smug.png", (fx + 0.05, fy - 0.05, 1.58), 0.5)

# ------------------------------------------------------------------ light, world, render
sun = bpy.data.lights.new("Key", "SUN"); sun.energy = 3.2; sun.color = (1.0, 0.94, 0.84); sun.angle = math.radians(4)
so = bpy.data.objects.new("Key", sun); so.rotation_euler = Euler((math.radians(52), 0, math.radians(-28))); link(so)
wd = bpy.data.worlds.new("W"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (0.9, 0.62, 0.25, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = 0.6
sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee; ee.taa_render_samples = 32; ee.use_gtao = True; ee.gtao_distance = 1.2; ee.use_soft_shadows = True; ee.shadow_cascade_size = "4096"
ee.use_bloom = True; ee.bloom_intensity = 0.03
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.resolution_x = RESX; sc.render.resolution_y = int(RESX * 9 / 16); sc.render.resolution_percentage = 100
sc.render.use_freestyle = True; sc.render.line_thickness_mode = "ABSOLUTE"; sc.render.line_thickness = 1.4 * RESX / 1920
vl = sc.view_layers[0]; fs = vl.freestyle_settings; ls = fs.linesets[0] if fs.linesets else fs.linesets.new("L")
ls.select_by_visibility = True; ls.select_by_edge_types = True
ls.select_by_collection = True; ls.collection = NOINK; ls.collection_negation = 'EXCLUSIVE'
ls.select_silhouette = True; ls.select_border = True; ls.select_crease = True; fs.crease_angle = math.radians(120)
if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new("Ink")
ls.linestyle.color = (0.06, 0.05, 0.04); ls.linestyle.thickness = 1.0
# camera
cd = bpy.data.cameras.new("Cam"); cam = bpy.data.objects.new("Cam", cd); link(cam); sc.camera = cam
SHOTS = {"wide": ((0, 13.2, 3.6), (0, -3.0, 2.4), 30), "close": ((3.0, 5.0, 1.95), (4.15, 1.55, 1.72), 42), "pod": ((1.2, 3.8, 2.7), (0, -3.3, 2.55), 55)}
p, t, fl_mm = SHOTS[SHOT]
cam.location = p; d = Vector(t) - Vector(p); cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); cd.lens = fl_mm
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT.replace(".png", ".blend"))
print("RENDER_OK", OUT)
