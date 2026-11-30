"""3D-D  "Brand finale" (film scene 09): 96 frames, 4 s at 24 fps.

Four thin lines converge from left and right and tuck under the baseline while the real
wordmark (imported from the brand SVG, extruded a few mm, small bevel, satin paper-white)
rises 2% of its height and resolves. The camera arcs 6 degrees and is dead-on and still
from frame 72. One soft warm-white light sweeps across the letters between frames 40 and 80.
Frames 84-95 are identical (no motion at all) for the cross to the flat vector end card.

    nice -n 10 python3 scene_d_wordmark.py --frames 24,56,95 --res 640x360 --out /tmp/d
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
from mathutils import Vector, Matrix  # noqa: E402

import common as C  # noqa: E402

FRAMES = 96
F_SETTLE = 72
WM_W = 2.0                 # wordmark width in scene units
LENS = 85.0
FRAME_FRAC = 0.40          # wordmark width / frame width at the end
CAM_D = WM_W / FRAME_FRAC / (36.0 / LENS)   # distance so that the wordmark is 40% of frame width
ARC_DEG = 6.0
REVEAL = (30, 58)          # wordmark fade/rise
SWEEP = (40, 80)           # light sweep


def import_wordmark():
    before = set(bpy.data.objects)
    import addon_utils
    addon_utils.enable("io_curve_svg", default_set=True)
    bpy.ops.import_curve.svg(filepath=C.WORDMARK_SVG)
    new = [o for o in bpy.data.objects if o not in before and o.type == "CURVE"]
    if not new:
        raise RuntimeError("SVG import produced no curves")
    # make sure everything is in the scene collection and join to one curve object
    scene = bpy.context.scene
    for o in new:
        if o.name not in scene.collection.objects:
            scene.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in new:
        o.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    if len(new) > 1:
        bpy.ops.object.join()
    wm = bpy.context.view_layer.objects.active
    # unlink from the import collection(s) other than the scene root
    for coll in list(wm.users_collection):
        if coll != scene.collection:
            coll.objects.unlink(wm)
    # normalise: bake transform into the curve points, then scale/centre in XY (SVG plane)
    wm.data.transform(wm.matrix_world)
    wm.matrix_world = Matrix.Identity(4)
    xs, ys = [], []
    for sp in wm.data.splines:
        for bp in sp.bezier_points:
            xs.append(bp.co.x); ys.append(bp.co.y)
        for p in sp.points:
            xs.append(p.co.x); ys.append(p.co.y)
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    s = WM_W / (maxx - minx)
    cx = (minx + maxx) / 2
    # SVG baseline is y=0 in the file's glyph space; after import the lowest point of the
    # letters (Mubin/Flow have no descenders) is the baseline. Put the baseline at z=0.
    m = Matrix.Translation((-cx * s, -miny * s, 0)) @ Matrix.Scale(s, 4)
    wm.data.transform(m)
    height = (maxy - miny) * s
    # stand it up (object rotation; a 2D curve keeps its points in local XY): front faces -Y
    wm.rotation_euler = (math.radians(90), 0, 0)
    return wm, height


def build(scene):
    C.set_world_strength(scene, 0.25)
    wm, wm_h = import_wordmark()
    cu = wm.data
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.resolution_u = 24
    cu.extrude = 0.0042
    cu.bevel_mode = "ROUND"
    cu.bevel_depth = 0.0022
    cu.bevel_resolution = 4
    cu.offset = -0.0022          # bevel grows inward, not outward: silhouette stays the vector
    centre_z = wm_h / 2

    paper = C.mat_satin("WordmarkPaper", C.PAPER, roughness=0.32, specular=0.5)
    pn = paper.node_tree.nodes.get("Principled BSDF")
    # reveal: alpha via a value node (dithered = no sorting artefacts)
    nt = paper.node_tree
    rv = nt.nodes.new("ShaderNodeValue")
    rv.name = "REVEAL"
    nt.links.new(rv.outputs[0], pn.inputs["Alpha"])
    pn.inputs["Emission Color"].default_value = C.hex_lin(C.PAPER)
    pn.inputs["Emission Strength"].default_value = 0.12
    paper.surface_render_method = "BLENDED"
    paper.use_transparency_overlap = False   # smooth fade, front surface only (no see-through)
    paper.use_backface_culling = False
    cu.materials.clear()
    cu.materials.append(paper)
    for sp in cu.splines:
        sp.material_index = 0
    for f in range(FRAMES):
        rv.outputs[0].default_value = C.smootherstep(REVEAL[0], REVEAL[1], f)
        rv.outputs[0].keyframe_insert("default_value", frame=f)
    C.set_linear(nt)
    # rise 2% of its height
    for f in range(FRAMES):
        wm.location = (0, 0, -0.02 * wm_h * (1 - C.smootherstep(REVEAL[0] - 4, REVEAL[1] + 8, f)))
        wm.keyframe_insert("location", frame=f)
    C.set_linear(wm)

    # ------------------------------------------------------------------ lines
    base_z = -0.042
    tuck_y = 0.012
    # all four lines merge into one rule under the baseline, then the rule draws itself
    # into the centre and is gone (tails catch the heads at x=0) as the letters settle.
    LINES = [  # control points, head start/end frames, tail lag, warm head?
        ([(-6.2, 2.6, 0.75), (-3.6, 1.2, 0.36), (-1.55, 0.22, 0.0), (-1.05, tuck_y, base_z),
          (0.0, tuck_y, base_z)], (0, 48), 22, False),
        ([(-6.0, -2.2, -0.55), (-3.3, -1.0, -0.26), (-1.5, -0.16, -0.06), (-1.08, tuck_y, base_z),
          (0.0, tuck_y, base_z)], (6, 52), 20, False),
        ([(6.2, 3.0, 0.62), (3.5, 1.4, 0.3), (1.55, 0.2, 0.0), (1.05, tuck_y, base_z),
          (0.0, tuck_y, base_z)], (2, 50), 22, True),
        ([(6.0, -1.9, -0.7), (3.4, -0.85, -0.32), (1.5, -0.15, -0.06), (1.08, tuck_y, base_z),
          (0.0, tuck_y, base_z)], (8, 54), 20, False),
    ]
    for i, (ctrl, (h0, h1), lag, warm) in enumerate(LINES):
        pts = C.catmull_rom(ctrl, 48)
        ob, L = C.tube_mesh(f"Line{i}", pts, radius=0.0036, sides=10)
        ob.visible_shadow = False
        m = line_material(f"LineMat{i}", warm)
        ob.data.materials.append(m)
        hn = m.node_tree.nodes["HEAD"]
        tn = m.node_tree.nodes["TAIL"]
        for f in range(FRAMES):
            th = C.smootherstep(h0, h1, f)
            tt = C.smootherstep(h0 + lag, h1 + lag + 6, f)
            hn.outputs[0].default_value = th * (L + 0.01)
            tn.outputs[0].default_value = tt * (L + 0.02) - 0.001
            hn.outputs[0].keyframe_insert("default_value", frame=f)
            tn.outputs[0].keyframe_insert("default_value", frame=f)
        C.set_linear(m.node_tree)

    # ------------------------------------------------------------------ camera
    camd = bpy.data.cameras.new("Cam")
    camd.lens = LENS
    camd.sensor_width = 36.0
    camd.sensor_fit = "HORIZONTAL"
    camd.clip_start = 0.1
    camd.clip_end = 100.0
    camd.dof.use_dof = True
    camd.dof.aperture_fstop = 2.8
    camd.dof.focus_distance = CAM_D
    camo = bpy.data.objects.new("Cam", camd)
    C.link(camo)
    scene.camera = camo
    camo.rotation_mode = "QUATERNION"
    target = Vector((0, 0, centre_z))
    for f in range(FRAMES):
        t = C.smootherstep(0, F_SETTLE, f)
        # ease-out dominated arc so it lands softly; exactly 0 from F_SETTLE on
        k = 1.0 - (0.35 * C.ease_out_sine(f / F_SETTLE) + 0.65 * t) if f < F_SETTLE else 0.0
        ang = math.radians(-ARC_DEG * k)
        elev = math.radians(1.5 * k)
        d = CAM_D * (1.0 + 0.03 * k)
        p = target + Vector((d * math.sin(ang) * math.cos(elev), -d * math.cos(ang) * math.cos(elev),
                             d * math.sin(elev)))
        camo.location = p
        camo.rotation_quaternion = C.look_at_quat(p, target)
        camo.keyframe_insert("location", frame=f)
        camo.keyframe_insert("rotation_quaternion", frame=f)
        camd.dof.focus_distance = (target - p).length
        camd.dof.keyframe_insert("focus_distance", frame=f)
    C.set_linear(camo)
    C.set_linear(camd)

    # ------------------------------------------------------------------ lights
    key = C.add_area_light("Key", (-4.5, -7.0, 4.2), (0, 0, 0), size=6.0, size_y=4.0,
                           energy=1500.0, color="#fffaf4")
    key.rotation_mode = "QUATERNION"
    key.rotation_quaternion = C.look_at_quat(key.location, target)
    fill = C.add_area_light("Fill", (5.0, -6.0, -0.5), (0, 0, 0), size=5.0, energy=180.0,
                            color="#e6ecf4")
    fill.rotation_mode = "QUATERNION"
    fill.rotation_quaternion = C.look_at_quat(fill.location, target)
    rim = C.add_area_light("Rim", (0.5, 5.0, 3.0), (0, 0, 0), size=6.0, size_y=1.0,
                           energy=260.0, color="#cdd9ec")
    rim.rotation_mode = "QUATERNION"
    rim.rotation_quaternion = C.look_at_quat(rim.location, target)
    # the sweep: a tall narrow soft-box passing in front, its reflection crosses the letters
    sweep = C.add_area_light("Sweep", (0, -3.0, centre_z), (0, 0, 0), size=0.35, size_y=3.0,
                             energy=0.0, color="#fff0da")
    sweep.rotation_mode = "QUATERNION"
    for f in range(FRAMES):
        t = C.ease_in_out_sine((f - SWEEP[0]) / (SWEEP[1] - SWEEP[0]))
        x = C.lerp(-3.4, 3.4, t)
        sweep.location = (x, -3.0, centre_z + 0.25)
        sweep.rotation_quaternion = C.look_at_quat(sweep.location, (x * 0.55, 0, centre_z))
        e = math.sin(math.pi * C.clamp01((f - SWEEP[0]) / (SWEEP[1] - SWEEP[0])))
        sweep.data.energy = 220.0 * e ** 1.5
        sweep.keyframe_insert("location", frame=f)
        sweep.keyframe_insert("rotation_quaternion", frame=f)
        sweep.data.keyframe_insert("energy", frame=f)
    C.set_linear(sweep)
    C.set_linear(sweep.data)
    scene.frame_set(0)


def line_material(name, warm):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    uvn = nt.nodes.new("ShaderNodeUVMap")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uvn.outputs["UV"], sep.inputs[0])
    head = nt.nodes.new("ShaderNodeValue"); head.name = "HEAD"
    tail = nt.nodes.new("ShaderNodeValue"); tail.name = "TAIL"
    a = nt.nodes.new("ShaderNodeMath"); a.operation = "LESS_THAN"
    nt.links.new(sep.outputs["X"], a.inputs[0]); nt.links.new(head.outputs[0], a.inputs[1])
    b = nt.nodes.new("ShaderNodeMath"); b.operation = "GREATER_THAN"
    nt.links.new(sep.outputs["X"], b.inputs[0]); nt.links.new(tail.outputs[0], b.inputs[1])
    vis = nt.nodes.new("ShaderNodeMath"); vis.operation = "MULTIPLY"
    nt.links.new(a.outputs[0], vis.inputs[0]); nt.links.new(b.outputs[0], vis.inputs[1])
    # warm near the head: exp(-(head-u)/0.35)
    sub = nt.nodes.new("ShaderNodeMath"); sub.operation = "SUBTRACT"
    nt.links.new(head.outputs[0], sub.inputs[0]); nt.links.new(sep.outputs["X"], sub.inputs[1])
    dv = nt.nodes.new("ShaderNodeMath"); dv.operation = "DIVIDE"
    nt.links.new(sub.outputs[0], dv.inputs[0]); dv.inputs[1].default_value = -0.35
    ex = nt.nodes.new("ShaderNodeMath"); ex.operation = "EXPONENT"
    nt.links.new(dv.outputs[0], ex.inputs[0])
    w = nt.nodes.new("ShaderNodeMath"); w.operation = "MULTIPLY"
    nt.links.new(ex.outputs[0], w.inputs[0]); w.inputs[1].default_value = 1.0 if warm else 0.0
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
    mix.inputs["A"].default_value = C.hex_lin(C.PAPER)
    mix.inputs["B"].default_value = C.hex_lin(C.WARM)
    nt.links.new(w.outputs[0], mix.inputs["Factor"])
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(mix.outputs["Result"], em.inputs["Color"])
    em.inputs["Strength"].default_value = 0.9
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    ms = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(vis.outputs[0], ms.inputs[0])
    nt.links.new(tr.outputs[0], ms.inputs[1])
    nt.links.new(em.outputs[0], ms.inputs[2])
    nt.links.new(ms.outputs[0], out.inputs["Surface"])
    m.surface_render_method = "DITHERED"
    return m


if __name__ == "__main__":
    C.run(build, FRAMES, default_frames=[24, 56, 95], prefix="d")
