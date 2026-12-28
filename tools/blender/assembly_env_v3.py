"""Blender v3 (2026-12-28 art-direction pass, built on v2; v2 kept untouched):
  haze fixes: no global tint ADD in the toon shader, neutral AO, no fog glow / EEVEE bloom haze, neutral vignette,
  pixel filter 1.5 -> 0.75 px (crisp textures), texture repeats on long arcs (meander/goldwall were stretched),
  light rig with less flat fill; per-object variety (chairs, desk flags, plants, screens).
Blender v2: vibrant, cinematically lit, richly detailed cartoon assembly hall (owner quality upgrade 2026-12-28).

Run:  blender -b -P tools/blender/assembly_env_v2.py -- <tex_dir> <out_png> [shot] [res_x]
What changed vs v1 (why v1 looked dull):
  v1 = pure emission toon (no AO, no specular, grey shadow bands), one sun, desaturated palette, no fill/rim/accent lights,
       no compositing, plain walls/floor. v2 fixes each one:
  * toon v2 shader: lit bands from Shader-to-RGB, COLOURED shadow band (cool violet-blue tint, never grey), AO crease
    darkening, a crisp specular highlight band, optional rim band (characters, gold) -> volume + sparkle, still flat.
  * lighting rig: warm key sun with contact shadows, cool fill area light, teal back/rim light, warm accent point lights
    in every lamp/sconce, cyan light strip under the presidium bench, spotlight on the curtain side.
  * palette: emerald / turquoise / deep navy / warm gold / coral red / violet accents, chosen per element.
  * detail: meander gold borders, diamond wall panels, compass-star floor inlay, carpet runners, banners, flag poles,
    plants, light strips, ceiling coffers.
  * compositor: soft glare (fog glow) on emissive lights, teal-orange colour balance, +contrast curve, gentle vignette.
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
TEX = os.path.abspath(argv[0] if argv else "out/blender/tex")
OUT = os.path.abspath(argv[1] if len(argv) > 1 else "out/blender/assembly_v2.png")
SHOT = argv[2] if len(argv) > 2 else "wide"
RESX = int(argv[3]) if len(argv) > 3 else 1920
LOOK = argv[4] if len(argv) > 4 else "balanced"   # balanced = owner 2026-12-28 final direction (half soft, half vibrant)     # "morning" = bright sunny summer-morning look (owner 2026-12-28); "drama" = v2 contrast look
ANIM = len(argv) > 5 and argv[5] == "anim"   # v3: 2.5 s acting/camera test -> PNG frames in <out>_frames/
M = LOOK in ("morning", "balanced")
B = LOOK == "balanced"
FLAGS = os.path.join(os.path.dirname(TEX), "flags")

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def srgb(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

SHADOW_TINT = srgb("#8f9fe6") if M else srgb("#5a4fa8")
SHK = (0.5 if B else 0.62) if M else 0.28            # how dark the shadow band gets (morning: soft, details stay visible)       # cool violet shadow colour (colour theory: warm light -> cool shadows)
MATS = {}
def toon(name, color=(1, 1, 1), image=None, steps=(0.12, 0.42), lit=(0.0, 0.82, 1.06), shade_mix=0.32, spec=0.0, spec_size=0.06,
         rim=0.0, rim_col=(0.55, 0.95, 1.0), ao=0.55, proj=None, alpha=False, emit=None, emit_strength=1.0, pr=1.0, pk=1.0, rep=None, sat=1.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links; N.clear()
    out = N.new("ShaderNodeOutputMaterial")
    if emit is not None:
        e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = (*emit, 1); e.inputs[1].default_value = emit_strength
        L.new(e.outputs[0], out.inputs[0]); MATS[name] = m; return m
    # base colour (rgb or image, optional front projection for countryballs)
    if image:
        tx = N.new("ShaderNodeTexImage"); tx.image = bpy.data.images.load(image, check_existing=True)
        tx.extension = "CLIP" if proj == "front" else "REPEAT"; tx.interpolation = "Linear"
        if proj == "front":
            tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); sep = N.new("ShaderNodeSeparateXYZ"); comb = N.new("ShaderNodeCombineXYZ")
            mp.inputs["Location"].default_value = (0.5, 0.5, 0); mp.inputs["Scale"].default_value = (-0.5 / (pr * pk), 0.5 / (pr * pk), 1)
            L.new(tc.outputs["Object"], sep.inputs[0]); L.new(sep.outputs[0], comb.inputs[0]); L.new(sep.outputs[2], comb.inputs[1])
            L.new(comb.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], tx.inputs[0])
        if rep and proj != "front":
            uvn = N.new("ShaderNodeUVMap"); rm = N.new("ShaderNodeMapping"); rm.inputs["Scale"].default_value = (rep[0], rep[1], 1)
            L.new(uvn.outputs[0], rm.inputs[0]); L.new(rm.outputs[0], tx.inputs[0])
        base = tx.outputs[0]
        if color != (1, 1, 1):
            t = N.new("ShaderNodeMixRGB"); t.blend_type = "MULTIPLY"; t.inputs[0].default_value = 1; L.new(tx.outputs[0], t.inputs[1]); t.inputs[2].default_value = (*color, 1); base = t.outputs[0]
    else:
        rgb = N.new("ShaderNodeRGB"); rgb.outputs[0].default_value = (*color, 1); base = rgb.outputs[0]
    if sat != 1.0:   # v3: restrained secondary surfaces (keeps the pattern, lowers only colour intensity)
        hsn = N.new("ShaderNodeHueSaturation"); hsn.inputs["Saturation"].default_value = sat; L.new(base, hsn.inputs["Color"]); base = hsn.outputs[0]
    # light bands
    dif = N.new("ShaderNodeBsdfDiffuse"); s2r = N.new("ShaderNodeShaderToRGB"); L.new(dif.outputs[0], s2r.inputs[0])
    bw = N.new("ShaderNodeRGBToBW"); L.new(s2r.outputs[0], bw.inputs[0])
    ramp = N.new("ShaderNodeValToRGB"); ramp.color_ramp.interpolation = "CONSTANT"; el = ramp.color_ramp.elements
    el[0].position = 0; el[0].color = (lit[0],) * 3 + (1,); el[1].position = steps[0]; el[1].color = (lit[1],) * 3 + (1,)
    e3 = el.new(steps[1]); e3.color = (lit[2],) * 3 + (1,)
    L.new(bw.outputs[0], ramp.inputs[0])
    # light colour (keeps warm key / cool fill hue) but band-quantised intensity
    huec = N.new("ShaderNodeSeparateColor"); huec.mode = "HSV"; L.new(s2r.outputs[0], huec.inputs[0])
    hcomb = N.new("ShaderNodeCombineColor"); hcomb.mode = "HSV"; L.new(huec.outputs[0], hcomb.inputs[0])
    sat = N.new("ShaderNodeMath"); sat.operation = "MULTIPLY"; sat.inputs[1].default_value = 0.55; L.new(huec.outputs[1], sat.inputs[0]); L.new(sat.outputs[0], hcomb.inputs[1])
    hcomb.inputs[2].default_value = 1.0
    lightc = N.new("ShaderNodeMixRGB"); lightc.blend_type = "MULTIPLY"; lightc.inputs[0].default_value = 1
    L.new(ramp.outputs[0], lightc.inputs[1]); L.new(hcomb.outputs[0], lightc.inputs[2])
    lit_col = N.new("ShaderNodeMixRGB"); lit_col.blend_type = "MULTIPLY"; lit_col.inputs[0].default_value = 1
    L.new(base, lit_col.inputs[1]); L.new(lightc.outputs[0], lit_col.inputs[2])
    # coloured shadow: base x violet tint, used where the band is the darkest
    shadow = N.new("ShaderNodeMixRGB"); shadow.blend_type = "MULTIPLY"; shadow.inputs[0].default_value = 1
    L.new(base, shadow.inputs[1]); shadow.inputs[2].default_value = (*[SHK + (1 - SHK) * c for c in SHADOW_TINT], 1)
    sh_amt = N.new("ShaderNodeMath"); sh_amt.operation = "LESS_THAN"; sh_amt.inputs[1].default_value = steps[0]; L.new(bw.outputs[0], sh_amt.inputs[0])
    sh_w = N.new("ShaderNodeMath"); sh_w.operation = "MULTIPLY"; sh_w.inputs[1].default_value = 1.0; L.new(sh_amt.outputs[0], sh_w.inputs[0])
    col = N.new("ShaderNodeMixRGB"); col.blend_type = "MIX"; L.new(sh_w.outputs[0], col.inputs[0]); L.new(lit_col.outputs[0], col.inputs[1]); L.new(shadow.outputs[0], col.inputs[2])
    # soft ambient floor so shadows never crush (shade_mix of the base colour, tinted)
    amb = N.new("ShaderNodeMixRGB"); amb.blend_type = "ADD"; amb.inputs[0].default_value = 0.0   # v3: was shade_mix*0.35 -> tinted overlay on EVERY pixel = grey haze
    L.new(col.outputs[0], amb.inputs[1]); L.new(shadow.outputs[0], amb.inputs[2]); last = amb.outputs[0]
    # stylised AO in creases
    if ao > 0:
        aon = N.new("ShaderNodeAmbientOcclusion"); aon.inputs["Distance"].default_value = 0.6; aon.samples = 8
        aor = N.new("ShaderNodeValToRGB"); aor.color_ramp.interpolation = "LINEAR"; aor.color_ramp.elements[0].position = 0.0
        aor.color_ramp.elements[0].color = (1 - ao * 0.5, 1 - ao * 0.54, 1 - ao * 0.56, 1); aor.color_ramp.elements[1].position = 0.75
        L.new(aon.outputs["AO"], aor.inputs[0])
        aom = N.new("ShaderNodeMixRGB"); aom.blend_type = "MULTIPLY"; aom.inputs[0].default_value = 1; L.new(last, aom.inputs[1]); L.new(aor.outputs[0], aom.inputs[2]); last = aom.outputs[0]
    # crisp specular highlight band
    if spec > 0:
        gl = N.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = 0.25; gs = N.new("ShaderNodeShaderToRGB"); L.new(gl.outputs[0], gs.inputs[0])
        gb = N.new("ShaderNodeRGBToBW"); L.new(gs.outputs[0], gb.inputs[0])
        gst = N.new("ShaderNodeMath"); gst.operation = "GREATER_THAN"; gst.inputs[1].default_value = 1.0 - spec_size; L.new(gb.outputs[0], gst.inputs[0])
        gw = N.new("ShaderNodeMath"); gw.operation = "MULTIPLY"; gw.inputs[1].default_value = spec; L.new(gst.outputs[0], gw.inputs[0])
        add = N.new("ShaderNodeMixRGB"); add.blend_type = "ADD"; L.new(gw.outputs[0], add.inputs[0]); L.new(last, add.inputs[1]); add.inputs[2].default_value = (1, 0.97, 0.9, 1); last = add.outputs[0]
    # rim band (layer weight facing)
    if rim > 0:
        lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.35
        rst = N.new("ShaderNodeMath"); rst.operation = "GREATER_THAN"; rst.inputs[1].default_value = 0.72; L.new(lw.outputs["Facing"], rst.inputs[0])
        rw = N.new("ShaderNodeMath"); rw.operation = "MULTIPLY"; rw.inputs[1].default_value = rim; L.new(rst.outputs[0], rw.inputs[0])
        ra = N.new("ShaderNodeMixRGB"); ra.blend_type = "SCREEN"; L.new(rw.outputs[0], ra.inputs[0]); L.new(last, ra.inputs[1]); ra.inputs[2].default_value = (*rim_col, 1); last = ra.outputs[0]
    em = N.new("ShaderNodeEmission"); L.new(last, em.inputs[0])
    if alpha and image:
        tr = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader")
        L.new(tx.outputs[1], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0])
        m.blend_method = "BLEND"; m.shadow_method = "NONE"
    else:
        L.new(em.outputs[0], out.inputs[0])
    MATS[name] = m; return m

# ---- palette (deliberate): emerald stage, turquoise stone, deep navy podium, warm gold architecture, coral accents, violet ceiling
EMER, EMER2, EMER3 = toon("emer", srgb("#17a86b")), toon("emer2", srgb("#0f8a57")), toon("emer3", srgb("#2cc485"))
GOLD = toon("gold", srgb("#f2b02c"), spec=0.55, spec_size=0.1, rim=0.25, rim_col=(1, 0.9, 0.6))
NAVY = toon("navy", srgb("#1b2a55")); BLACK = toon("black", srgb("#141821"))
WOOD, WOOD2 = toon("wood", srgb("#a8602e"), spec=0.2), toon("wood2", srgb("#7d4320"))
DESK = toon("desktop", srgb("#1f9e74"), spec=0.25)
CORAL = toon("coral", srgb("#ef5a5f"), spec=0.2); METAL = toon("metal", srgb("#3c4250"), spec=0.4)
STONE = toon("stone", image=f"{TEX}/stone_teal.png", spec=0.35, spec_size=0.07); NSTONE = toon("nstone", image=f"{TEX}/stone_navy.png", spec=0.35)
WALL = toon("goldwall", image=f"{TEX}/goldwall.png", lit=(0.0, 0.86, 1.04))
PANEL = toon("panel", image=f"{TEX}/wallpanel.png", lit=(0.0, 0.86, 1.04))
MEANDER = toon("meander", image=f"{TEX}/meander.png", spec=0.3, rep=(8, 1))   # v3: 8 repeats (was 73 px per metre, blurry)
FLOOR = toon("floor", image=f"{TEX}/floor2.png", spec=0.15, spec_size=0.05)
CURT = toon("curtain", srgb("#c9d8ff"), image=f"{TEX}/curtain.png", rim=0.3)
RUNNER = toon("runner", image=f"{TEX}/runner.png")
PAPER = toon("paper", image=f"{TEX}/paper.png", ao=0)
SCREEN = toon("screen", emit=None, image=f"{TEX}/screen.png", lit=(0.6, 1.0, 1.15), ao=0)
MEDAL = toon("medal", image=f"{TEX}/medal.png", alpha=True, lit=(0.8, 1.0, 1.15), spec=0.5, ao=0)
BANNER = toon("banner", image=f"{TEX}/banner.png", alpha=True, ao=0)
VIOLET = toon("violet", srgb("#3a2a78")); VIOLET2 = toon("violet2", srgb("#52409e"))
BEAM = toon("beam", srgb("#5a3a22")); SIDEW = toon("sidewall", srgb("#d27a2a"))
PLATE = toon("plate", srgb("#2a1c14")); TRIM = toon("trim", srgb("#0d6e66"))
LEAF = toon("leaf", srgb("#2fb35a"), rim=0.3, rim_col=(0.7, 1, 0.6)); POT = toon("pot", srgb("#d9643a"), spec=0.3)
GLOW = toon("glow", emit=(1.0, 0.9, 0.62), emit_strength=3.0); CYANGLOW = toon("cyanglow", emit=(0.25, 0.95, 1.0), emit_strength=2.5)
MONB = toon("monitor", srgb("#141821"), spec=0.5)

if M:   # ---- morning palette: light sky blues, fresh greens, sunny gold, cream, coral accents; no heavy navy/black
    EMER, EMER2, EMER3 = toon("m_emer", srgb("#3fcf8b")), toon("m_emer2", srgb("#2fb97c")), toon("m_emer3", srgb("#72e3a6"))
    GOLD = toon("m_gold", srgb("#ffc640"), spec=0.5, spec_size=0.1, rim=0.25, rim_col=(1, 0.95, 0.75))
    NAVY = toon("m_navy", srgb("#3a8fd6")); BLACK = toon("m_black", srgb("#2f6478"))
    WOOD, WOOD2 = toon("m_wood", srgb("#d0904f"), spec=0.2), toon("m_wood2", srgb("#ad6d3a"))
    DESK = toon("m_desk", srgb("#4fcca0"), spec=0.25); CORAL = toon("m_coral", srgb("#ff7b6b"), spec=0.2)
    METAL = toon("m_metal", srgb("#7d8a9c"), spec=0.4); MONB = toon("m_monb", srgb("#33465c"), spec=0.5)
    STONE = toon("m_stone", image=f"{TEX}/stone_mint.png", spec=0.35, spec_size=0.07); NSTONE = toon("m_nstone", image=f"{TEX}/stone_sky.png", spec=0.35)
    WALL = toon("m_goldwall", (1.0, 0.97, 0.86), image=f"{TEX}/goldwall.png", lit=(0.0, 0.9, 1.04))
    PANEL = toon("m_panel", (1.0, 0.98, 0.9), image=f"{TEX}/wallpanel.png", lit=(0.0, 0.9, 1.04))
    CURT = toon("m_curt", srgb("#d8ecff"), image=f"{TEX}/curtain.png", rim=0.3)
    VIOLET, VIOLET2 = toon("m_ceil", srgb("#9fd8f2")), toon("m_ceil2", srgb("#d4f1fb"))
    BEAM = toon("m_beam", srgb("#fff0d2")); SIDEW = toon("m_side", srgb("#ffd27e")); TRIM = toon("m_trim", srgb("#3cc1b4"))
    PLATE = toon("m_plate", srgb("#6a4a34")); LEAF = toon("m_leaf", srgb("#4ccc5e"), rim=0.3, rim_col=(0.8, 1, 0.7))
    # windows: the morning sky seen through the wall panels (screen-space sky = one continuous sky behind every window)
    SKY = bpy.data.materials.new("m_sky"); SKY.use_nodes = True; sn = SKY.node_tree.nodes; sn.clear()
    so_ = sn.new("ShaderNodeOutputMaterial"); se = sn.new("ShaderNodeEmission"); st = sn.new("ShaderNodeTexImage"); stc = sn.new("ShaderNodeTexCoord")
    st.image = bpy.data.images.load(f"{TEX}/sky.png", check_existing=True); st.extension = "EXTEND"
    SKY.node_tree.links.new(stc.outputs["Window"], st.inputs[0]); SKY.node_tree.links.new(st.outputs[0], se.inputs[0]); SKY.node_tree.links.new(se.outputs[0], so_.inputs[0])
    se.inputs[1].default_value = 1.0

if B:   # ---- balanced palette: soft/restrained secondary surfaces, vibrant focal elements (gold trims, flags, coral, podium)
    EMER, EMER2, EMER3 = toon("b_emer", srgb("#45a97c")), toon("b_emer2", srgb("#378f69")), toon("b_emer3", srgb("#66bf93"))
    NAVY = toon("b_navy", srgb("#2f5f9e")); BLACK = toon("b_black", srgb("#2c4652"))
    DESK = toon("b_desk", srgb("#5aa98a"), spec=0.25); CORAL = toon("b_coral", srgb("#e8705f"), spec=0.2)
    STONE = toon("b_stone", image=f"{TEX}/stone_sage.png", spec=0.3, spec_size=0.06)
    NSTONE = toon("b_nstone", image=f"{TEX}/stone_blue.png", spec=0.35)
    WALL = toon("b_goldwall", (0.98, 0.92, 0.8), image=f"{TEX}/goldwall.png", lit=(0.0, 0.88, 1.0), rep=(3, 1), sat=0.62)
    PANEL = toon("b_panel", (0.98, 0.94, 0.86), image=f"{TEX}/wallpanel.png", lit=(0.0, 0.86, 1.0), sat=0.6)
    SIDEW = toon("b_side", (0.98, 0.94, 0.86), image=f"{TEX}/wallpanel.png", lit=(0.0, 0.86, 1.0), sat=0.55)   # side walls carry the panel ornament too
    CURT = toon("b_curt", srgb("#9cb8e8"), image=f"{TEX}/curtain.png", rim=0.25)
    VIOLET, VIOLET2 = toon("b_ceil", srgb("#8db7cf")), toon("b_ceil2", srgb("#c3dde8"))
    TRIM = toon("b_trim", srgb("#2f9e93")); WOOD = toon("b_wood", srgb("#b97d48"), spec=0.2)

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

# Blender is Z-up: x right(world), y depth (negative = back), z up. Camera looks from +Y, so screen-left = +X.
# ------------------------------------------------------------------ back architecture
arc_wall("BackWall", (0, -1.5), 11.0, 13.0, -1.25, 1.25, WALL)
cor = arc_wall("Cornice", (0, -1.5), 10.85, 0.9, -1.28, 1.28, MEANDER, thick=0.5); cor.location.z = 11.9
base = arc_wall("Skirting", (0, -1.5), 10.9, 0.9, -1.28, 1.28, MEANDER, thick=0.4)
for k in range(15):
    a = -1.15 + k * (2.3 / 14); x, y = math.sin(a) * 10.72, -1.5 - math.cos(a) * 10.72; rz = -a
    box(f"Pil{k}", (x, y, 6.2), (0.55, 0.4, 10.6), toon("pil", srgb("#e6c47a") if B else srgb("#ffc845"), spec=0.3, rim=0.15), rot=(0, 0, rz), bev=0.06)
    box(f"PilG{k}", (x, y, 6.2), (0.18, 0.46, 10.0), toon("pilg", srgb("#c49a5a") if B else srgb("#d9861a")), rot=(0, 0, rz), bev=0.03)   # flute groove
    box(f"PilB{k}", (x, y, 1.1), (0.85, 0.55, 0.6), GOLD, rot=(0, 0, rz), bev=0.06)
    box(f"PilC{k}", (x, y, 11.5), (0.9, 0.6, 0.55), GOLD, rot=(0, 0, rz), bev=0.06)
    if k < 14:
        a2 = a + 2.3 / 28; x2, y2 = math.sin(a2) * 10.82, -1.5 - math.cos(a2) * 10.82
        if M:   # windows sit just in front of the wall's inner face (the solidified wall would hide them at r 10.82)
            x2, y2 = math.sin(a2) * 10.55, -1.5 - math.cos(a2) * 10.55
            plane(f"Win{k}", (x2, y2, 7.0), (1.2, 5.6), SKY, rot=(math.pi / 2, 0, -a2 + math.pi))
            for zz in (5.1, 7.0, 8.9): box(f"WinB{k}{zz}", (x2 - math.sin(a2) * 0.05, y2 + math.cos(a2) * 0.05, zz), (1.25, 0.08, 0.07), toon("m_frame", srgb("#fff3dc")), rot=(0, 0, -a2), bev=0.02)
            box(f"WinM{k}", (x2 - math.sin(a2) * 0.05, y2 + math.cos(a2) * 0.05, 7.0), (0.07, 0.08, 5.6), toon("m_frame", srgb("#fff3dc")), rot=(0, 0, -a2), bev=0.02)
            plane(f"PanL{k}", (x2, y2, 3.0), (1.3, 2.4), PANEL, rot=(math.pi / 2, 0, -a2 + math.pi))
        else:
            plane(f"Pan{k}", (x2, y2, 6.6), (1.3, 6.4), PANEL, rot=(math.pi / 2, 0, -a2 + math.pi))
# banners on the wall behind the presidium
for i, x in enumerate((-3.6, 3.6)):
    plane(f"Ban{i}", (x, -10.2, 8.2), (1.6, 3.2), BANNER, rot=(math.pi / 2, 0, math.pi))
# violet ceiling ring with gold coffers, radial beams, chandeliers
cyl("CeilRing", (0, -2.0, 10.4), 12.0, 0.45, VIOLET, seg=128, bev=0.05)
cyl("CeilIn", (0, -2.0, 10.15), 5.4, 0.5, VIOLET2, seg=128, bev=0.05)
bpy.ops.mesh.primitive_torus_add(major_radius=5.45, minor_radius=0.12, location=(0, -2.0, 9.9), major_segments=128, minor_segments=10)
tor = bpy.context.active_object; tor.data.materials.append(GOLD)
for i in range(20):
    a = i / 20 * 2 * math.pi
    box(f"Beam{i}", (math.sin(a) * 8.7, -2.0 - math.cos(a) * 8.7, 10.05), (0.42, 6.4, 0.42), GOLD if i % 2 else BEAM, rot=(0, 0, -a), bev=0.07)
LAMPS = [(-6.5, -3.0), (-1.2, -4.0), (1.2, -4.0), (6.5, -3.0)] if B else [(-6.5, -3.0), (-2.2, -4.0), (2.2, -4.0), (6.5, -3.0)]   # balanced: inner lamps clear of the banners
for i, (x, y) in enumerate(LAMPS):
    tube(f"LampW{i}", [(x, y, 10.0), (x, y, 7.6 if B else 8.4)], 0.025, METAL)
    cyl(f"LampS{i}", (x, y, 7.45 if B else 8.25), 0.6, 0.34, GOLD, seg=48, r2=0.24, bev=0.02)
    sphere(f"Bulb{i}", (x, y, 7.25 if B else 8.05), 0.24, GLOW)
# side walls: layered sections with screens, sconces and plants
for sd in (-1, 1):
    box(f"Side{sd}", (sd * 9.7, -5.5, 4.6), (3.7, 0.6, 9.2), SIDEW, rot=(0, 0, sd * 0.55), bev=0.08)
    box(f"SideBand{sd}", (sd * 9.62, -5.36, 2.0), (3.75, 0.66, 0.5), MEANDER, rot=(0, 0, sd * 0.55), bev=0.03)
    box(f"SideTop{sd}", (sd * 9.62, -5.38, 9.0), (3.8, 0.72, 0.35), GOLD, rot=(0, 0, sd * 0.55), bev=0.05)
    box(f"Mon{sd}", (sd * 9.35, -5.05, 5.7), (2.5, 0.14, 1.5), MONB, rot=(0, 0, sd * 0.55), bev=0.05)
    box(f"MonF{sd}", (sd * 9.33, -5.0, 5.7), (2.66, 0.08, 1.66), GOLD, rot=(0, 0, sd * 0.55), bev=0.04)
    plane(f"MonS{sd}", (sd * 9.29, -4.94, 5.7), (2.2, 1.24), SCREEN, rot=(math.pi / 2, 0, sd * 0.55 + math.pi))
    for k, dx in enumerate((-1.45, 1.45)):
        cx = sd * 9.35 + math.cos(sd * 0.55) * dx; cy = -4.95 + math.sin(sd * 0.55) * dx
        box(f"Sc{sd}{k}", (cx, cy, 3.3), (0.18, 0.12, 0.6), GOLD, rot=(0, 0, sd * 0.55), bev=0.03)
        sphere(f"ScG{sd}{k}", (cx, cy + 0.12, 3.65), 0.14, GLOW)
    # potted plants flanking the presidium
    px = sd * 7.2
    cyl(f"Pot{sd}", (px, -6.6, 0.45), 0.45, 0.9, POT, seg=40, r2=0.35, bev=0.03)
    if sd < 0:   # round clipped topiary (two stacked balls on a trunk)
        tube(f"Trunk{sd}", [(px, -6.6, 0.9), (px, -6.6, 2.0)], 0.06, WOOD2)
        sphere(f"Topi{sd}a", (px, -6.6, 1.75), 0.62, LEAF); sphere(f"Topi{sd}b", (px, -6.6, 2.55), 0.45, toon("leaf2", srgb("#5cbf6a"), rim=0.3, rim_col=(0.85, 1, 0.7)))
    else:        # tall fan palm: long leaf blades in a ring
        for j in range(9):
            a = j / 9 * 2 * math.pi; tilt = 0.55 + (j % 3) * 0.15
            lf = sphere(f"Palm{sd}{j}", (px + math.cos(a) * 0.45, -6.6 + math.sin(a) * 0.45, 1.75 + (j % 2) * 0.2), 0.5, toon("leaf3", srgb("#3fae5c"), rim=0.3, rim_col=(0.8, 1, 0.7)), scale=(0.25, 0.9, 0.12))
            lf.rotation_euler = (tilt, 0, a + math.pi / 2)
    # flag poles with the cast's flags behind the side blocks
    for j, fl in enumerate(("it", "fr") if sd > 0 else ("es", "gb")):
        fxp = sd * (4.4 + j * 1.2)
        tube(f"Pole{sd}{j}", [(fxp, -7.4, 0), (fxp, -7.4, 6.2)], 0.04, GOLD)
        sphere(f"PoleT{sd}{j}", (fxp, -7.4, 6.25), 0.09, GOLD)
        plane(f"Flag{sd}{j}", (fxp - sd * 0.55, -7.38, 5.6), (1.05, 0.7), toon("pflag" + fl, image=f"{FLAGS}/{fl}.png", ao=0), rot=(math.pi / 2, 0, math.pi))
# presidium: turquoise stone wall, gold meander cap, bench with chairs + mics, cyan light strip, navy side blocks
box("PresWall", (0, -6.2, 2.35), (7.4, 0.6, 4.1), STONE, bev=0.06)
box("PresCap", (0, -6.15, 4.42), (7.8, 0.9, 0.24), MEANDER, bev=0.04)
box("PresBench", (0, -6.6, 4.62), (6.4, 1.5, 0.14), WOOD, bev=0.05)
box("PresStrip", (0, -5.84, 4.28), (7.2, 0.05, 0.06), CYANGLOW, bev=0)
for sd in (-1, 1):
    box(f"Blk{sd}", (sd * 5.75, -5.8, 1.45), (4.1, 1.0, 2.5), NSTONE, bev=0.07)
    box(f"BlkG{sd}", (sd * 5.75, -5.8, 2.76), (4.25, 1.1, 0.1), GOLD, bev=0.03)
    box(f"BlkG2{sd}", (sd * 5.75, -5.8, 0.18), (4.25, 1.1, 0.12), GOLD, bev=0.03)
    box(f"BlkI{sd}", (sd * 5.75, -5.27, 1.45), (3.5, 0.05, 1.8), STONE, bev=0.02)
    box(f"BlkCap{sd}", (sd * 3.95, -6.2, 2.95), (0.55, 0.55, 0.35), GOLD, bev=0.07)
    sphere(f"BlkOrb{sd}", (sd * 3.95, -6.2, 3.32), 0.2, GLOW)
# floor + stage tiers (emerald with gold rims, carpet runner to the podium)
plane("Floor", (0, 2.0, 0), (60, 40), FLOOR)
for name, (y, r, z, m) in {"T1": (-2.4, 6.6, 0.12, EMER2), "T2": (-3.0, 4.6, 0.36, EMER), "T3": (-3.5, 2.8, 0.6, EMER3)}.items():
    cyl(name, (0, y, z), r, 0.24, m, bev=0.03)
    bpy.ops.mesh.primitive_torus_add(major_radius=r - 0.02, minor_radius=0.055, location=(0, y, z + 0.12), major_segments=160, minor_segments=8)
    bpy.context.active_object.data.materials.append(GOLD)
plane("Runner", (0, 1.4, 0.73), (1.3, 3.0), RUNNER, rot=(0, 0, 0)).location.z = 0.005
for i, (yy, zz) in enumerate(((1.2, 0.245), (-0.6, 0.485), (-2.2, 0.725))):
    plane(f"RunT{i}", (0, yy - 0.0, zz + 0.002), (1.3, 1.6), RUNNER)
# podium: navy stone, gold frame, medallion, wood top, mics, small lamp
box("Pod", (0, -2.95, 1.45), (2.6, 1.2, 1.55), NSTONE, bev=0.09)
box("PodFr", (0, -2.33, 1.45), (2.3, 0.05, 1.3), GOLD, bev=0.02)
box("PodIn", (0, -2.30, 1.45), (2.1, 0.05, 1.1), NAVY, bev=0.02)
box("PodBase", (0, -2.95, 0.72), (2.85, 1.4, 0.16), GOLD, bev=0.05)
box("PodTop", (0, -2.95, 2.27), (2.9, 1.4, 0.12), WOOD, bev=0.05)
plane("Medal", (0, -2.26, 1.47), (0.95, 0.95), MEDAL, rot=(math.pi / 2, 0, math.pi))
def mic(name, loc, rz=0):
    x, y, z = loc; mm = toon("mic", srgb("#20242c"), spec=0.5)
    cyl(name + "b", (x, y, z + 0.02), 0.07, 0.04, mm, seg=16, bev=0.01)
    dx, dy = -math.sin(rz) * 0.08, math.cos(rz) * 0.08
    tube(name + "s", [(x, y, z), (x + dx * 0.5, y + dy * 0.5, z + 0.18), (x + dx, y + dy, z + 0.3)], 0.012, mm)
    sphere(name + "h", (x + dx, y + dy, z + 0.32), 0.035, mm)
mic("PodMicL", (-0.5, -2.7, 2.33), -0.3); mic("PodMicR", (0.5, -2.7, 2.33), 0.3)
def chair(name, loc, rz, col=CORAL):
    x, y, z = loc
    def off(dx, dy): return (x + dx * math.cos(rz) - dy * math.sin(rz), y + dx * math.sin(rz) + dy * math.cos(rz))
    box(name + "s", (*off(0, 0), z + 0.5), (0.58, 0.58, 0.13), col, rot=(0, 0, rz), bev=0.05)
    box(name + "b", (*off(0, 0.26), z + 0.98), (0.58, 0.11, 0.85), col, rot=(0, 0, rz), bev=0.05)
    box(name + "bt", (*off(0, 0.26), z + 1.42), (0.62, 0.13, 0.08), GOLD, rot=(0, 0, rz), bev=0.03)
    cyl(name + "l", (*off(0, 0), z + 0.25), 0.04, 0.5, METAL, seg=10, bev=0)
    cyl(name + "f", (*off(0, 0), z + 0.03), 0.26, 0.05, METAL, seg=24, bev=0.01)
for x in (-2.2, 0, 2.2): chair(f"PresCh{x}", (x, -7.3, 4.7), 0, NAVY); mic(f"PresMic{x}", (x, -6.15, 4.7))
# side staircases: alternating emerald treads, coral carpet, gold rails with ball finials
for sd in (-1, 1):
    for i in range(5):
        box(f"St{sd}{i}", (sd * (7.6 + i * 0.6), -3.6, 0.15 + i * 0.28), (0.66, 3.0, 0.3 + i * 0.56), EMER if i % 2 else EMER3, bev=0.05)
        plane(f"StC{sd}{i}", (sd * (7.6 + i * 0.6), -3.6, 0.3 + i * 0.56 + 0.003), (0.62, 1.2), RUNNER, rot=(0, 0, math.pi / 2))
    for yy in (-2.0, -5.2):
        rail(f"Rail{sd}{yy}", (sd * 7.3, yy, 0.3), (sd * 10.4, yy, 1.55), 1.0, GOLD)
        sphere(f"Fin{sd}{yy}", (sd * 7.3, yy, 1.36), 0.08, GOLD)
# curtain (deep blue, folds) + spotlight beam on screen-left
me = bpy.data.meshes.new("Curtain"); bm = bmesh.new(); uvl = bm.loops.layers.uv.new(); vs = []
for i in range(61):
    u = i / 60; xx = -2 + 4 * u; wv = math.sin(u * math.pi * 14) * 0.14
    vs.append((bm.verts.new((xx, wv, 0)), bm.verts.new((xx, wv, 11)), u))
for i in range(60):
    (a0, a1, u0), (b0, b1, u1) = vs[i], vs[i + 1]; f = bm.faces.new((a0, b0, b1, a1))
    for l, c in zip(f.loops, ((u0, 0), (u1, 0), (u1, 1), (u0, 1))): l[uvl].uv = c
bm.to_mesh(me); bm.free(); cur = bpy.data.objects.new("Curtain", me); me.materials.append(CURT); link(cur)
cur.location = (11.4, -3.2, 0); cur.rotation_euler = (0, 0, 0.95)
for p in me.polygons: p.use_smooth = True
NOINK = bpy.data.collections.new("NoInk"); sc.collection.children.link(NOINK)
bmat = bpy.data.materials.new("beam"); bmat.use_nodes = True; bn = bmat.node_tree.nodes; bn.clear()
eo = bn.new("ShaderNodeOutputMaterial"); be = bn.new("ShaderNodeEmission"); be.inputs[0].default_value = (1, 0.93, 0.75, 1); be.inputs[1].default_value = 1.0
bt = bn.new("ShaderNodeBsdfTransparent"); bmx = bn.new("ShaderNodeMixShader"); lwb = bn.new("ShaderNodeLayerWeight"); lwb.inputs[0].default_value = 0.6
inv = bn.new("ShaderNodeMath"); inv.operation = "MULTIPLY"; inv.inputs[1].default_value = 0.09
L = bmat.node_tree.links; L.new(lwb.outputs["Facing"], inv.inputs[0])
one = bn.new("ShaderNodeMath"); one.operation = "SUBTRACT"; one.inputs[0].default_value = 0.09; L.new(inv.outputs[0], one.inputs[1])
L.new(one.outputs[0], bmx.inputs[0]); L.new(bt.outputs[0], bmx.inputs[1]); L.new(be.outputs[0], bmx.inputs[2]); L.new(bmx.outputs[0], eo.inputs[0])
bmat.blend_method = "BLEND"; bmat.shadow_method = "NONE"
bc = cyl("SpotBeam", (8.0, -4.0, 6.6), 1.3, 8.0, bmat, seg=48, r2=0.15, bev=0, rot=(0.2, 0.75, 0)); COL.objects.unlink(bc); NOINK.objects.link(bc)
# delegate desks: two curved rows on raised emerald tiers
CHAIRS = [("#e8705f", "coral"), ("#3f9fb0", "teal"), ("#e2a93b", "mustard"), ("#6f86c9", "soft blue"), ("#c2667f", "rose")]
DFLAGS = ["us", "gb", "es", "gr", "it", "fr"]
DK = [0]
def ddesk(name, loc, rz, plate_col):
    DK[0] += 1; k = DK[0]
    x, y, z = loc
    def off(dx, dy): return (x + dx * math.cos(rz) - dy * math.sin(rz), y + dx * math.sin(rz) + dy * math.cos(rz))
    box(name + "b", (*off(0, 0), z + 0.48), (1.7, 0.75, 0.96), WOOD, rot=(0, 0, rz), bev=0.05)
    box(name + "f", (*off(0, -0.38), z + 0.5), (1.4, 0.04, 0.6), WOOD2, rot=(0, 0, rz), bev=0.02)
    box(name + "g", (*off(0, -0.39), z + 0.5), (1.5, 0.03, 0.06), GOLD, rot=(0, 0, rz), bev=0.01)
    box(name + "t", (*off(0, -0.02), z + 1.0), (1.85, 0.9, 0.07), DESK, rot=(0, 0, rz), bev=0.03)
    box(name + "p", (*off(0.45, -0.36), z + 1.13), (0.62, 0.05, 0.17), toon("plate" + plate_col, srgb(plate_col)), rot=(0.25, 0, rz), bev=0.02)
    plane(name + "pa", (*off(-0.25, -0.05), z + 1.045), (0.5, 0.36), PAPER, rot=(0, 0, rz + 0.2))
    box(name + "m", (*off(-0.55, 0.22), z + 1.24), (0.5, 0.04, 0.32), MONB, rot=(0, 0, rz + 0.3), bev=0.02)
    plane(name + "ms", (*off(-0.56, 0.195), z + 1.24), (0.44, 0.26), SCREEN, rot=(math.pi / 2, 0, rz + 0.3 + math.pi))
    mic(name + "mic", (*off(0.1, 0.1), z + 1.04), rz)
    cc = CHAIRS[k % len(CHAIRS)][0]; chair(name + "c", (*off(0, 0.85), z), rz, toon("chair" + cc, srgb(cc), spec=0.2))
    fl = DFLAGS[k % len(DFLAGS)]                                   # small table flag: every desk is a different delegation
    tube(name + "fp", [(*off(0.78, -0.25), z + 1.04), (*off(0.78, -0.25), z + 1.5)], 0.01, GOLD)
    plane(name + "fl", (*off(0.62, -0.25), z + 1.4), (0.3, 0.2), toon("pflag" + fl, image=f"{FLAGS}/{fl}.png", ao=0), rot=(math.pi / 2, 0, rz + math.pi))
plates = ["#2a1c14", "#1b2a55", "#7a1f2a", "#0d6e66"]
for ri, (R, n) in enumerate(((10.2, 7), (12.4, 8))):
    for sd in (-1, 1):
        for i in range(n):
            a = sd * (0.62 + i * (0.62 / n)); x = math.sin(a) * R; y = -3 + math.cos(a) * R * 0.62
            if y > 4.2 or math.hypot(x - 4.2, y - 1.6) < 3.2: continue
            if ri == 1: box(f"Tier{sd}{i}", (x, y, 0.15), (2.1, 2.0, 0.3), EMER2, rot=(0, 0, -a), bev=0.05)
            ddesk(f"D{ri}{sd}{i}", (x, y, ri * 0.3), -a + math.pi, plates[(i + ri) % 4])
# foreground: black rails + the front desk (France)
rail("FgL", (9, 3.4, 0), (3.6, 3.8, 0), 1.0, BLACK, n=4, r=0.05)
rail("FgR", (-3.6, 3.8, 0), (-9, 3.4, 0), 1.0, BLACK, n=4, r=0.05)
fx, fy, frz = 4.2, 1.6, 0.25
def foff(dx, dy): return (fx + dx * math.cos(frz) - dy * math.sin(frz), fy + dx * math.sin(frz) + dy * math.cos(frz))
box("FDesk", (*foff(0, 0), 0.5), (3.2, 1.1, 1.0), WOOD, rot=(0, 0, frz), bev=0.06)
box("FDeskF", (*foff(0, 0.56), 0.52), (2.8, 0.04, 0.66), WOOD2, rot=(0, 0, frz), bev=0.02)
box("FDeskG", (*foff(0, 0.58), 0.52), (2.9, 0.03, 0.07), GOLD, rot=(0, 0, frz), bev=0.01)
box("FDeskT", (*foff(0, 0), 1.04), (3.4, 1.25, 0.08), DESK, rot=(0, 0, frz), bev=0.03)
plane("FPap1", (*foff(0.6, 0.05), 1.09), (0.7, 0.5), PAPER, rot=(0, 0, frz + 0.15))
plane("FPap2", (*foff(-0.4, -0.1), 1.09), (0.7, 0.5), PAPER, rot=(0, 0, frz - 0.2))
box("FPlate", (*foff(-0.95, 0.38), 1.2), (0.9, 0.08, 0.24), PLATE, rot=(-0.25, 0, frz), bev=0.03)
mic("FMic", (*foff(-1.3, -0.2), 1.08), frz)

# ------------------------------------------------------------------ characters: flat flag + rim, face toward camera, hands, contact shadow
SHOTS = {"wide": ((0, 13.2, 3.7), (0, -3.0, 2.5), 30), "close": ((3.0, 5.0, 1.95), (4.15, 1.55, 1.72), 42), "pod": ((-1.2, 3.8, 2.7), (0, -3.3, 2.6), 55)}
cpos, ctgt, clens = SHOTS[SHOT]
def countryball(name, flag, facepng, loc, r, hand_col):
    yaw = math.atan2(-(cpos[0] - loc[0]), cpos[1] - loc[1])       # turn the front (+Y) toward the camera
    g = bpy.data.objects.new(name, None); link(g); g.location = loc; g.rotation_euler = (0, 0, yaw)
    body = sphere(name + "_b", (0, 0, 0), r, toon("flag_" + name, image=f"{FLAGS}/{flag}.png", proj="front", lit=(0.0, 0.86, 1.04), steps=(0.16, 0.45), rim=0.35, ao=0.3, spec=0.25, spec_size=0.04, pr=r))
    face = sphere(name + "_f", (0, 0, 0), r * 1.004, toon("face_" + name, image=facepng, proj="front", alpha=True, lit=(0.8, 0.95, 1.0), ao=0, pr=r, pk=0.78))
    ink = sphere(name + "_ink", (0, 0, 0), r * 1.045, toon("ballink", emit=(0.012, 0.01, 0.01)))
    MATS["ballink"].use_backface_culling = True
    bm = bmesh.new(); bm.from_mesh(ink.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(ink.data); bm.free()
    for o in (body, face, ink): o.parent = g
    hm = toon("hand_" + name, srgb(hand_col), rim=0.3, ao=0.2)
    for sd in (-1, 1):
        h = sphere(f"{name}_h{sd}", (sd * r * 0.82, r * 0.38, -r * 0.62), r * 0.2, hm, scale=(1, 0.85, 0.8)); h.parent = g
        hi = sphere(f"{name}_hi{sd}", (sd * r * 0.82, r * 0.38, -r * 0.62), r * 0.232, MATS["ballink"], scale=(1, 0.85, 0.8)); hi.parent = g
        bm = bmesh.new(); bm.from_mesh(hi.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(hi.data); bm.free()
    return g
countryball("Italy", "it", f"{TEX}/face_angry.png", (0, -3.35, 2.82), 0.55, "#0f9a4a")
countryball("France", "fr", f"{TEX}/face_smug.png", (fx - 0.05, fy - 0.05, 1.6), 0.5, "#1a2f9e")

# ------------------------------------------------------------------ lighting rig
def light(name, kind, loc, energy, color, size=1.0, rot=None, shadow=True, contact=True, spot=None):
    ld = bpy.data.lights.new(name, kind); ld.energy = energy; ld.color = color
    if kind == "AREA": ld.size = size
    if kind == "SUN": ld.angle = math.radians(size)
    if kind in ("POINT", "SPOT"): ld.shadow_soft_size = size
    if spot: ld.spot_size = math.radians(spot[0]); ld.spot_blend = spot[1]
    ld.use_shadow = shadow
    if hasattr(ld, "use_contact_shadow"): ld.use_contact_shadow = contact; ld.contact_shadow_distance = 0.3; ld.contact_shadow_thickness = 0.05
    o = bpy.data.objects.new(name, ld); o.location = loc; link(o)
    if rot: o.rotation_euler = rot
    return o
def aim(o, tgt): d = Vector(tgt) - o.location; o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
key = light("Key", "SUN", (0, 0, 20), (3.0 if B else 3.1) if M else 2.9, (1.0, 0.88, 0.68) if M else (1.0, 0.9, 0.74), size=6 if M else 3,
            rot=Euler((math.radians(60 if M else 50), 0, math.radians(32))))   # morning: lower golden sun, softer shadow edge
fill = light("Fill", "AREA", (-9, 10, 7), (900 if B else 1700) if M else 900, (0.62, 0.78, 1.0), size=8, shadow=False); aim(fill, (0, -3, 2))
rimL = light("Rim", "AREA", (0, -9.5, 9), 1400, (0.45, 1.0, 0.95), size=6, shadow=False); aim(rimL, (0, -2, 1.5))
for i, (x, y) in enumerate(LAMPS): light(f"LampL{i}", "POINT", (x, y, 7.8), 70, (1.0, 0.82, 0.5), size=0.4, shadow=False)
for sd in (-1, 1): light(f"Wash{sd}", "SPOT", (sd * 6, 4, 9), 600 if B else 1100, (1.0, 0.72, 0.38), size=0.5, spot=(70, 1.0) if B else (55, 0.6)); aim(bpy.data.objects[f"Wash{sd}"], (sd * 6, -9, 5))
sp = light("Spot", "SPOT", (10.5, 3.0, 10.5), 5200, (1.0, 0.93, 0.75), size=0.3, spot=(22, 0.35)); aim(sp, (2.5, -2.5, 1.5))
wd = bpy.data.worlds.new("W"); sc.world = wd; wd.use_nodes = True
wd.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.8, 1.0, 1) if M else (0.95, 0.72, 0.42, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = (0.62 if B else 1.1) if M else 0.5

# ------------------------------------------------------------------ render settings
sc.render.engine = "BLENDER_EEVEE"; ee = sc.eevee
ee.taa_render_samples = 64; ee.use_gtao = True; ee.gtao_distance = 1.4; ee.gtao_factor = 1.2
ee.use_soft_shadows = True; ee.shadow_cascade_size = "4096"; ee.shadow_cube_size = "2048"; ee.use_shadow_high_bitdepth = True
ee.use_bloom = False   # v3: bloom + fog glow made a milky haze
sc.render.filter_size = 0.75   # v3: default 1.5 px filter softened every texture
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"; sc.view_settings.exposure = 0.0
sc.render.resolution_x = RESX; sc.render.resolution_y = int(RESX * 9 / 16); sc.render.resolution_percentage = 100
sc.render.use_freestyle = True; sc.render.line_thickness_mode = "ABSOLUTE"; sc.render.line_thickness = ((1.3 if B else 1.15) if M else 1.5) * RESX / 1920
fs = sc.view_layers[0].freestyle_settings; ls = fs.linesets[0] if fs.linesets else fs.linesets.new("L")
ls.select_by_visibility = True; ls.select_by_edge_types = True
ls.select_by_collection = True; ls.collection = NOINK; ls.collection_negation = "EXCLUSIVE"
ls.select_silhouette = True; ls.select_border = True; ls.select_crease = True; fs.crease_angle = math.radians(120)
if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new("Ink")
ls.linestyle.color = ((0.15, 0.1, 0.09) if B else (0.2, 0.12, 0.1)) if M else (0.07, 0.04, 0.06)
# compositor: glare on emissive lights, teal-orange balance, contrast curve, vignette
sc.use_nodes = True; ct = sc.node_tree; CN = ct.nodes; CL = ct.links
for n in list(CN): CN.remove(n)
rl = CN.new("CompositorNodeRLayers"); comp = CN.new("CompositorNodeComposite")
gl = CN.new("CompositorNodeGlare"); gl.glare_type = "FOG_GLOW"; gl.quality = "HIGH"; gl.threshold = 2.2; gl.mix = -0.9; gl.size = 6   # v3: only real light sources glow
cb = CN.new("CompositorNodeColorBalance"); cb.correction_method = "LIFT_GAMMA_GAIN"
cb.lift = ((1.0, 1.0, 1.0) if B else (1.03, 1.03, 1.05)) if M else (0.96, 1.0, 1.06); cb.gamma = ((1.0, 1.0, 0.99) if B else (1.04, 1.03, 1.0)) if M else (1.0, 0.99, 1.0); cb.gain = (1.03, 1.0, 0.95) if M else (1.02, 1.0, 0.96)
cv = CN.new("CompositorNodeCurveRGB"); c = cv.mapping.curves[3]; c.points[0].location = (0, (0.0 if B else 0.045) if M else 0.015); c.points[1].location = (1, 0.985 if M else 1)
c.points.new(0.25, (0.23 if B else 0.3) if M else 0.2); c.points.new(0.75, (0.8 if B else 0.8) if M else 0.81); cv.mapping.update()
hs = CN.new("CompositorNodeHueSat"); hs.inputs["Saturation"].default_value = (1.0 if B else 1.06) if M else 1.04
mask = CN.new("CompositorNodeEllipseMask"); mask.width = 1.25; mask.height = 1.3
blur = CN.new("CompositorNodeBlur"); blur.size_x = int(RESX * 0.18); blur.size_y = int(RESX * 0.18); blur.filter_type = "GAUSS"
vmix = CN.new("CompositorNodeMixRGB"); vmix.blend_type = "MULTIPLY"
vr = CN.new("CompositorNodeValToRGB"); vr.color_ramp.elements[0].color = ((0.9, 0.9, 0.9, 1) if B else (0.93, 0.92, 0.95, 1)) if M else (0.78, 0.74, 0.82, 1); vr.color_ramp.elements[1].color = (1, 1, 1, 1)
CL.new(rl.outputs["Image"], gl.inputs[0]); CL.new(gl.outputs[0], cb.inputs[1]); CL.new(cb.outputs[0], cv.inputs[1]); CL.new(cv.outputs[0], hs.inputs[0])
CL.new(mask.outputs[0], blur.inputs[0]); CL.new(blur.outputs[0], vr.inputs[0])
shp = CN.new("CompositorNodeFilter"); shp.filter_type = "SHARPEN"; shp.inputs[0].default_value = 0.12
CL.new(hs.outputs[0], shp.inputs[1]); CL.new(shp.outputs[0], vmix.inputs[1]); CL.new(vr.outputs[0], vmix.inputs[2]); CL.new(vmix.outputs[0], comp.inputs[0])
# camera
cd = bpy.data.cameras.new("Cam"); cam = bpy.data.objects.new("Cam", cd); link(cam); sc.camera = cam
cam.location = cpos; d = Vector(ctgt) - Vector(cpos); cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); cd.lens = clens

if ANIM:   # ---- animation test: anticipation -> stretch jump -> squash land -> overshoot settle; follow-through; eased camera push
    sc.render.fps = 24; sc.frame_start = 1; sc.frame_end = 60; ee.taa_render_samples = 24
    def K(o, f, loc=None, sca=None, rot=None):
        if loc is not None: o.location = loc; o.keyframe_insert("location", frame=f)
        if sca is not None: o.scale = sca; o.keyframe_insert("scale", frame=f)
        if rot is not None: o.rotation_euler = rot; o.keyframe_insert("rotation_euler", frame=f)
    it = bpy.data.objects["Italy"]; bx, by, bz = it.location; r = 0.55; yaw = it.rotation_euler.z
    def pose(f, sxy, sz, dz=0.0, tilt=0.0):   # squash/stretch keeps volume and the bottom on the lectern
        K(it, f, loc=(bx, by, bz - r * (1 - sz) + dz), sca=(sxy, sxy, sz), rot=(tilt, 0, yaw))
    pose(1, 1, 1); pose(10, 1, 1); pose(17, 1.12, 0.8)            # anticipation: crouch
    pose(23, 0.9, 1.18, 0.42, -0.08)                               # take-off stretch
    pose(29, 1.0, 1.0, 0.58, 0.05)                                 # apex (round)
    pose(35, 0.92, 1.12, 0.12)                                     # falling stretch
    pose(38, 1.15, 0.78)                                           # land squash
    pose(43, 0.96, 1.06); pose(48, 1.02, 0.98); pose(54, 1, 1); pose(60, 1, 1)   # overshoot settle
    for sd in (-1, 1):                                             # hands lag behind the body (follow-through / overlap)
        for nm in (f"Italy_h{sd}", f"Italy_hi{sd}"):
            h = bpy.data.objects[nm]; hx, hy, hz = h.location
            for f, dz in ((1, 0), (17, 0.05), (23, -0.12), (29, 0.1), (35, 0.12), (38, -0.06), (43, 0.04), (50, 0)):
                h.location = (hx, hy, hz + dz); h.keyframe_insert("location", frame=f)
    fr = bpy.data.objects["France"]; fl0 = tuple(fr.location); fy0 = fr.rotation_euler.z
    for f, roll, dz in ((1, 0, 0), (14, 0, 0), (26, 0.16, 0.03), (40, 0.12, 0.0), (52, -0.05, 0.02), (60, 0, 0)):   # skeptical head tilt
        K(fr, f, loc=(fl0[0], fl0[1], fl0[2] + dz), rot=(0, roll, fy0))
    c0 = Vector(cpos); c1 = Vector(cpos).lerp(Vector(ctgt), 0.18)
    for f, c in ((1, c0), (60, c1)):
        cam.location = c; d = Vector(ctgt) - c; cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_euler", frame=f)
    for ob in bpy.data.objects:                                    # Bezier ease in/out on every key
        if ob.animation_data and ob.animation_data.action:
            for fc in ob.animation_data.action.fcurves:
                for kp in fc.keyframe_points: kp.interpolation = "BEZIER"; kp.easing = "AUTO"
    fd = OUT.replace(".png", "_frames"); os.makedirs(fd, exist_ok=True); sc.render.filepath = fd + "/f_"
    bpy.ops.render.render(animation=True); print("ANIM_OK", fd); raise SystemExit
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT.replace(".png", ".blend"))
print("RENDER_OK", OUT)
