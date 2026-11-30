"""scene_b_panel.py - 3D-B: panel and device depth reveals (film scenes 03, 06, 08).

One reusable rig. Blender renders the physical object only (slab / phone body, edge
highlights, the soft contact shadow on an invisible shadow-catching backdrop). The screen is a
matte, emission-free paper-white placeholder; the compositor corner-pins the crisp UI capture
onto it using the exported corners, then multiplies this render over it (light + shadow), and
adds the separate glass pass (reflection sweep) with a 'screen' blend.

Run (python3 with the bpy module):
  nice -n 10 python3 scene_b_panel.py --variant panel --frames 0,36,71 --res 1280x720 --out DIR
  nice -n 10 python3 scene_b_panel.py --variant phone --range 0-143 --res 1920x1080 --out DIR
  nice -n 10 python3 scene_b_panel.py --variant duo   --frames 36 --out DIR

Outputs per frame:  <prefix>_<ffff>.png        beauty, RGBA 16-bit, transparent film
                    <prefix>_glass_<ffff>.png  glass sweep on the screen(s) only (RGB on black,
                                               alpha = screen coverage); skip with --no-glass
                    <prefix>_corners.json      projected screen corners per frame (merged)
Stage: camera looks along +Y, Z up, X right. The invisible backdrop (shadow catcher) is the
plane y = 0; objects float in front of it (negative y), so the shadow is a drop/contact shadow
that grows as the object lifts off the backdrop.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector, Matrix, Euler  # noqa: E402
import common_bc as C  # noqa: E402

D2R = math.pi / 180.0

# ------------------------------------------------------------------ dimensions (scene units)
# Panel: screen exactly 1440:900; a ~1.5 px-equivalent satin dark-metal rim around it.
P_SW, P_SH = 1.44, 0.90
P_RIM = 0.0028
P_W, P_H = P_SW + 2 * P_RIM, P_SH + 2 * P_RIM
P_R = 0.012 * P_W                      # corner radius ~1.2 % of width
P_SR = P_R - P_RIM                     # screen corner radius
P_D = 0.016                            # thickness (a few mm equivalent)

# Phone: screen exactly 390:844, thin black bezel, satin metal band, ~8 mm thick equivalent.
F_SW = 0.71
F_SH = F_SW * 844.0 / 390.0
F_BEZ = 0.026
F_W, F_H = F_SW + 2 * F_BEZ, F_SH + 2 * F_BEZ
F_D = 0.086
F_R = 0.142 * F_W
F_SR = F_R - F_BEZ


def mat_black_glass():
    return C.mat_principled("bezel_glass", "#07090c", rough=0.12, metal=0.0, spec=0.5)


def mat_glass_pass():
    """Black dielectric with a soft gloss: only reflections survive (glass pass)."""
    return C.mat_principled("screen_glass_pass", "#000000", rough=0.10, metal=0.0, spec=0.5)


def build_panel(col):
    slab = C.make_rounded_slab("panel_slab", P_W, P_H, P_D, P_R, seg=10, bevel=0.0022,
                               bevel_seg=3, col=col)
    C.assign(slab, C.mat_satin_metal("panel_metal", "#5f656d", rough=0.34, aniso=0.12))
    scr = C.make_rounded_plane("panel_screen", P_SW, P_SH, P_SR, seg=10, z=P_D / 2 + 0.0003,
                               col=col)
    scr.parent = slab
    return slab, scr, (P_SW, P_SH, P_D / 2 + 0.0003)


def build_phone(col):
    body = C.make_rounded_slab("phone_body", F_W, F_H, F_D, F_R, seg=16, bevel=0.011,
                               bevel_seg=4, col=col)
    band = C.mat_satin_metal("phone_band", "#6e747c", rough=0.33, aniso=0.15)
    glass = mat_black_glass()
    C.assign(body, band, 0)
    C.assign(body, glass, 1)
    # faces 0 (front) and 1 (back) are the caps; give them the black glass, sides the band
    for i, p in enumerate(body.data.polygons):
        p.material_index = 1 if i in (0, 1) else 0
    scr = C.make_rounded_plane("phone_screen", F_SW, F_SH, F_SR, seg=16, z=F_D / 2 + 0.0004,
                               col=col)
    scr.parent = body
    return body, scr, (F_SW, F_SH, F_D / 2 + 0.0004)


def pose(ob, loc, yaw_deg, pitch_deg, roll_deg=0.0, scale=1.0):
    """Base orientation: slab front (+Z local) faces the camera (-Y world), local +Y is up.
    yaw > 0 turns the face toward the left (right edge recedes); pitch > 0 tilts the top away."""
    base = Euler((90 * D2R, 0, 0)).to_matrix().to_4x4()
    m = (Matrix.Translation(Vector(loc))
         @ Matrix.Rotation(yaw_deg * D2R, 4, "Z")
         @ Matrix.Rotation(-pitch_deg * D2R, 4, "X")
         @ Matrix.Rotation(roll_deg * D2R, 4, "Y")
         @ base
         @ Matrix.Scale(scale, 4))
    ob.matrix_world = m


def screen_local_corners(dims):
    w, h, z = dims
    return [(-w / 2, h / 2, z), (w / 2, h / 2, z), (w / 2, -h / 2, z), (-w / 2, -h / 2, z)]


# ------------------------------------------------------------------ animation per variant
def anim_panel(f):
    """72-frame eased push (0..71), then a very slow continued drift to 143."""
    e = C.ease_in_out_cubic(f / 71.0)
    drift = f / 143.0
    yaw = C.lerp(0.6, 12.0, e) + 0.8 * drift
    pitch = C.lerp(0.0, 4.0, e) + 0.25 * drift
    gap = C.lerp(0.012, 0.20, e) + 0.02 * drift          # distance off the backdrop
    loc = (0.0, -(gap + P_D / 2), 0.0)
    dist = C.lerp(4.75, 4.02, e) - 0.08 * drift            # camera push
    cam = Vector((C.lerp(0.0, -0.10, e) - 0.04 * drift, loc[1] - dist,
                  C.lerp(0.0, 0.12, e) + 0.03 * drift))
    tgt = Vector((C.lerp(0.0, -0.03, e), loc[1], C.lerp(0.0, -0.01, e)))
    return {"panel": (loc, yaw, pitch, 0.0)}, cam, tgt


def anim_phone(f):
    """Rises from below over 48 frames, settles at ~10 deg yaw / 3 deg pitch, slow drift."""
    e = C.ease_out_cubic(f / 48.0)
    drift = f / 143.0
    z = C.lerp(-2.35, 0.0, e) + 0.035 * drift
    yaw = C.lerp(24.0, 10.0, e) + 1.2 * drift
    pitch = C.lerp(16.0, 3.0, e) + 0.3 * drift
    roll = C.lerp(-3.0, 0.0, e)
    gap = 0.34
    loc = (0.0, -(gap + F_D / 2), z)
    dist = 7.6 - 0.25 * drift
    cam = Vector((-0.05 * drift, loc[1] - dist, 0.10))
    tgt = Vector((0.0, loc[1], 0.0))
    return {"phone": (loc, yaw, pitch, roll)}, cam, tgt


def anim_duo(f):
    """Static composition, slow 72-frame camera drift (continues gently to 143).
    The phone is at true relative scale to the browser panel (DUO_PHONE_SCALE)."""
    e = C.ease_in_out_sine(f / 71.0)
    drift = f / 143.0
    panel = ((-0.30, -(0.30 + P_D / 2), 0.08), 12.0, 4.0, 0.0)
    phone = ((0.50, -(0.95 + F_D / 2 * DUO_PHONE_SCALE), -0.13), 10.0, 3.0, 0.0)
    cam = Vector((C.lerp(0.10, -0.16, e) - 0.04 * drift, -5.85 + C.lerp(0.0, 0.20, e),
                  C.lerp(0.22, 0.30, e)))
    tgt = Vector((C.lerp(-0.06, -0.10, e), -0.5, -0.02))
    return {"panel": panel, "phone": phone}, cam, tgt


DUO_PHONE_SCALE = 0.5


ANIM = {"panel": anim_panel, "phone": anim_phone, "duo": anim_duo}
SWEEP_MID = {"panel": 44, "phone": 40, "duo": 36}


def build_sweep_card(scn):
    """A long soft emissive strip, invisible to camera/diffuse/shadow: only reflections see it.
    Its emission falls off as a smooth bell across its width (no hard edge -> no banding)."""
    bpy.ops.mesh.primitive_plane_add(size=1.0)
    card = bpy.context.active_object
    card.name = "sweep_card"
    card.scale = (0.9, 9.0, 1.0)
    m = bpy.data.materials.new("sweep_emit")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    out = [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"][0]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["UV"], sep.inputs[0])
    # bell(u) = exp(-((u-0.5)/0.18)^2)
    sub = nt.nodes.new("ShaderNodeMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = 0.5
    div = nt.nodes.new("ShaderNodeMath"); div.operation = "DIVIDE"; div.inputs[1].default_value = 0.2
    sq = nt.nodes.new("ShaderNodeMath"); sq.operation = "MULTIPLY"
    neg = nt.nodes.new("ShaderNodeMath"); neg.operation = "MULTIPLY"; neg.inputs[1].default_value = -1.0
    ex = nt.nodes.new("ShaderNodeMath"); ex.operation = "EXPONENT"
    # fade along the length too, so the strip has no visible ends
    sub2 = nt.nodes.new("ShaderNodeMath"); sub2.operation = "SUBTRACT"; sub2.inputs[1].default_value = 0.5
    ab2 = nt.nodes.new("ShaderNodeMath"); ab2.operation = "ABSOLUTE"
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.30
    mr.inputs["From Max"].default_value = 0.50
    mr.inputs["To Min"].default_value = 1.0
    mr.inputs["To Max"].default_value = 0.0
    mr.interpolation_type = "SMOOTHSTEP"
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
    stren = nt.nodes.new("ShaderNodeMath"); stren.operation = "MULTIPLY"; stren.inputs[1].default_value = 1.0
    stren.name = "sweep_strength"
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = C.hex_lin("#eef2f7")
    L = nt.links.new
    L(sep.outputs["X"], sub.inputs[0]); L(sub.outputs[0], div.inputs[0])
    L(div.outputs[0], sq.inputs[0]); L(div.outputs[0], sq.inputs[1])
    L(sq.outputs[0], neg.inputs[0]); L(neg.outputs[0], ex.inputs[0])
    L(sep.outputs["Y"], sub2.inputs[0]); L(sub2.outputs[0], ab2.inputs[0]); L(ab2.outputs[0], mr.inputs["Value"])
    L(ex.outputs[0], mul.inputs[0]); L(mr.outputs["Result"], mul.inputs[1])
    L(mul.outputs[0], stren.inputs[0]); L(stren.outputs[0], em.inputs["Strength"])
    L(em.outputs[0], out.inputs["Surface"])
    C.assign(card, m)
    card.visible_camera = False
    card.visible_diffuse = False
    card.visible_shadow = False
    card.visible_transmission = False
    card.visible_volume_scatter = False
    return card, stren


def place_sweep_card(scn, cam, screens, f, variant):
    """Put the strip on the mirror ray from the camera through the (first) screen centre, as
    seen at SWEEP_MID, then offset it along its own width by the time from that frame, so the
    reflection crosses the screen around SWEEP_MID. Fixed in world for panel/phone (the object
    turns under it); slides for duo (static objects)."""
    fm = SWEEP_MID[variant]
    objs, cpos, ctgt = ANIM[variant](fm)
    key = list(objs.keys())[0]
    loc, yaw, pitch, roll = objs[key]
    tmp = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(yaw * D2R, 4, "Z") @ \
        Matrix.Rotation(-pitch * D2R, 4, "X") @ Euler((90 * D2R, 0, 0)).to_matrix().to_4x4()
    n = (tmp.to_3x3() @ Vector((0, 0, 1))).normalized()
    p = Vector(loc)
    d = (p - cpos).normalized()
    r = d - 2 * d.dot(n) * n
    centre = p + r * 7.0
    card = scn.objects["sweep_card"]
    # orient: card normal faces back along -r (towards the screen); strip runs diagonally
    q = (-r).to_track_quat("Z", "Y")
    rot = q.to_matrix().to_4x4() @ Matrix.Rotation(28 * D2R, 4, "Z")
    across = (rot.to_3x3() @ Vector((1, 0, 0))).normalized()
    if variant == "duo":
        off = (f - fm) * 0.11
    else:
        off = 0.0
    card.matrix_world = Matrix.Translation(centre + across * off) @ rot @ \
        Matrix.Diagonal((0.9, 9.0, 1.0, 1.0))


def build_scene(a):
    scn = C.reset_scene()
    C.setup_render(scn, a, frame_end=143)
    C.set_world(scn, "#161b22", 0.25)
    col = scn.collection

    rigs = {}
    if a.variant in ("panel", "duo"):
        rigs["panel"] = build_panel(col)
    if a.variant in ("phone", "duo"):
        rigs["phone"] = build_phone(col)

    paper = C.mat_paper_matte("screen_paper", C.PAPER)
    for k, (body, scr, dims) in rigs.items():
        C.assign(scr, paper)

    # invisible backdrop at y = 0 (shadow catcher, faces the camera)
    bd = C.shadow_catcher("backdrop", size=40.0, loc=(0, 0, 0), rot=(90 * D2R, 0, 0))
    bd.visible_glossy = False   # reflections look straight through it to the softboxes

    # light: one large soft key (upper left, front), faint cool rim from behind, very low fill
    C.area_light("key", (-4.2, -5.4, 4.4), (0.2, 0, -0.2), size=4.5, energy=950.0,
                 hexcol="#ffffff")
    rim = C.area_light("rim", (2.6, 2.2, 3.0), (0, -0.3, 0), size=2.0, size_y=0.6,
                       energy=900.0, hexcol="#cfdcf2")
    rim.data.use_shadow = False
    fill = C.area_light("fill", (5.0, -6.0, -0.5), (0, 0, 0), size=5.0, energy=60.0,
                        hexcol="#e8edf5")
    fill.data.use_shadow = False
    # reflection-only softboxes so the satin metal edges read on ink (left, top, low right)
    C.reflector_card("refl_left", (-2.4, 1.4, 0.8), (0, -0.4, 0), w=2.4, h=4.4, strength=7.0)
    C.reflector_card("refl_top", (-0.6, 1.4, 2.6), (0, -0.4, 0), w=4.4, h=1.8, strength=5.0)
    C.reflector_card("refl_right", (3.4, -2.2, -0.8), (0, -0.4, 0), w=1.5, h=3.0, strength=0.6,
                     hexcol="#dfe6f0")

    cam = C.make_camera("cam", lens=70.0)
    build_sweep_card(scn)
    return scn, cam, rigs


def apply_frame(scn, cam, rigs, a, f):
    objs, cpos, ctgt = ANIM[a.variant](f)
    for k, (loc, yaw, pitch, roll) in objs.items():
        sc = DUO_PHONE_SCALE if (a.variant == "duo" and k == "phone") else 1.0
        pose(rigs[k][0], loc, yaw, pitch, roll, sc)
    cam.location = cpos
    C.look_at(cam, ctgt)
    place_sweep_card(scn, cam, rigs, f, a.variant)
    bpy.context.view_layer.update()


def corners_for_frame(scn, cam, rigs):
    out = {}
    for k, (body, scr, dims) in rigs.items():
        pts = C.world_corners(scr, screen_local_corners(dims))
        out[k] = C.project_points(scn, cam, pts)
    return out


def glass_mode(scn, rigs, on, store):
    """Swap materials for the glass pass: screens -> black gloss, everything else -> holdout,
    backdrop hidden, sweep card full strength. Restores on on=False."""
    if on:
        hold = bpy.data.materials.get("holdout") or C.mat_holdout("holdout")
        gp = bpy.data.materials.get("screen_glass_pass") or mat_glass_pass()
        for k, (body, scr, dims) in rigs.items():
            store[body.name] = [s for s in body.data.materials]
            store[scr.name] = [s for s in scr.data.materials]
            for i in range(len(body.data.materials)):
                body.data.materials[i] = hold
            scr.data.materials[0] = gp
        scn.objects["backdrop"].hide_render = True
    else:
        for k, (body, scr, dims) in rigs.items():
            for i, m in enumerate(store.get(body.name, [])):
                body.data.materials[i] = m
            for i, m in enumerate(store.get(scr.name, [])):
                scr.data.materials[i] = m
        scn.objects["backdrop"].hide_render = False


def main():
    a = C.parse_args("b", default_frames="0", variants=["panel", "phone", "duo"],
                     default_variant="panel")
    scn, cam, rigs = build_scene(a)
    stren = bpy.data.materials["sweep_emit"].node_tree.nodes["sweep_strength"]
    if a.save_blend:
        apply_frame(scn, cam, rigs, a, a.frame_list[0])
        bpy.ops.wm.save_as_mainfile(filepath=a.save_blend)
    corners = {}
    t = C.Timer()
    times = []
    for f in a.frame_list:
        scn.frame_set(f)
        apply_frame(scn, cam, rigs, a, f)
        stren.inputs[1].default_value = 1.6    # in beauty: a faint travelling glint on the rims
        t.lap()
        C.render_frame(scn, os.path.join(a.out, f"{a.prefix}_{f:04d}.png"))
        tb = t.lap()
        tg = 0.0
        if not a.no_glass and a.engine == "cycles":
            store = {}
            glass_mode(scn, rigs, True, store)
            stren.inputs[1].default_value = 1.0
            samples = scn.cycles.samples
            scn.cycles.samples = max(16, samples // 2)
            C.render_frame(scn, os.path.join(a.out, f"{a.prefix}_glass_{f:04d}.png"))
            scn.cycles.samples = samples
            glass_mode(scn, rigs, False, store)
            tg = t.lap()
        c = corners_for_frame(scn, cam, rigs)
        corners[str(f)] = c if a.variant == "duo" else c[a.variant]
        times.append((f, tb, tg))
        print(f"[bc] frame {f} beauty {tb:.1f}s glass {tg:.1f}s", flush=True)
    header = {
        "fps": C.FPS, "res": [a.w, a.h], "variant": a.variant,
        "order": ["top-left", "top-right", "bottom-right", "bottom-left"],
        "coords": "normalised image coords, x right, y down, 0..1",
        "screen_aspect": {"panel": [1440, 900], "phone": [390, 844]},
        "screen_corner_radius_frac_of_width": {"panel": round(P_SR / P_SW, 5),
                                               "phone": round(F_SR / F_SW, 5)},
    }
    p = C.merge_json(os.path.join(a.out, f"{a.prefix}_corners.json"), corners, header)
    print("[bc] corners ->", p)
    for f, tb, tg in times:
        print(f"[bc-time] {a.variant} {a.engine} {a.w}x{a.h} s={a.samples} f={f} "
              f"beauty={tb:.1f}s glass={tg:.1f}s")


if __name__ == "__main__":
    main()
