"""scene_c_chain.py - 3D-C: the audit chain (film scene 08, 72 frames / 3 s).

Seven machined nodes (rounded-rectangle plates in dark satin metal with an inset face) joined
like a precision roller chain: a steel pin at each plate edge, and a pair of slim stadium link
bars (one in front, one behind) spanning neighbouring pins. The chain lies on a gentle arc that
recedes in depth from the last node (nearest the camera at the end) to the first.

One node lights per recorded action at frames 6, 14, 22, 30, 38, 46, 54: its face eases from
grey to paper-white over 6 frames and a small inlaid dot turns from graphite to the film's one
warm accent (#F0B65A). Pure surface colour: no emission, no glow, no bloom.
The camera orbits ~40 degrees over the 72 frames (ease in-out) and ends with node 7 nearest
and nearly frontal, right of centre, leaving room at the right for the label "Chain checked".

Run:  nice -n 10 python3 scene_c_chain.py --frames 12,40,71 --res 1280x720 --out DIR
Outputs: c_<ffff>.png (RGBA 16-bit, transparent film) and c_nodes.json (merged per frame).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Vector, Matrix, Euler  # noqa: E402
import common_bc as C  # noqa: E402

D2R = math.pi / 180.0
N = 7
LIGHT_AT = [6, 14, 22, 30, 38, 46, 54]
LIGHT_LEN = 6.0

# plate dimensions (scene units)
PW, PH, PD = 0.78, 0.50, 0.08
PR = 0.085
FW, FH, FR = 0.70, 0.42, 0.058          # inset face
PIN_X = PW / 2 + 0.004                  # pin centre on the plate's side edge
PIN_R = 0.034
PIN_L = PD + 0.044
LINK_T = 0.012                          # link bar thickness
LINK_Z = PD / 2 + 0.006 + LINK_T / 2    # bar offset from the plate mid-plane
LINK_H = 2 * PIN_R + 0.016              # bar height (stadium)

# layout: a "J". The first nodes run on a straight line that recedes from the camera
# (plates yawed TAIL_YAW), then the chain curves so the last node ends square to the camera.
SPACING = 0.98
TAIL_YAW = -52.0


def node_yaw(i):
    s = C.smoothstep((i - 3.5) / 2.5)
    return TAIL_YAW * (1.0 - s)


def _layout():
    pos = [Vector((0.0, 0.0, 0.0))]
    for i in range(N - 1):
        a = 0.5 * (node_yaw(i) + node_yaw(i + 1)) * D2R
        pos.append(pos[-1] + Vector((math.cos(a), math.sin(a), 0.0)) * SPACING)
    off = pos[-1].copy()          # node 7 at the origin
    return [p - off for p in pos]


_POS = _layout()


def node_matrix(i):
    # base: plate face (+Z local) toward -Y, local +Y up; yaw about Z turns the face left (>0)
    base = Euler((90 * D2R, 0, 0)).to_matrix().to_4x4()
    return Matrix.Translation(_POS[i]) @ Matrix.Rotation(node_yaw(i) * D2R, 4, "Z") @ base


def lit_amount(i, f):
    return C.ease_in_out_cubic((f - LIGHT_AT[i]) / LIGHT_LEN)


# ------------------------------------------------------------------ geometry builders
def make_cylinder(name, r, length, seg=48, bevel=0.004):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r,
                          radius2=r, depth=length)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = True
    if bevel:
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width = bevel
        m.segments = 2
        m.limit_method = "ANGLE"
        m.angle_limit = math.radians(50)
    try:
        me.set_sharp_from_angle(angle=math.radians(35))
    except Exception:
        pass
    return ob


def face_material(i):
    m = bpy.data.materials.new(f"face_{i}")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.name = "lit_mix"
    mix.inputs["A"].default_value = C.hex_lin("#6f757e")
    mix.inputs["B"].default_value = C.hex_lin(C.PAPER)
    mix.inputs["Factor"].default_value = 0.0
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.55
    b.inputs["Specular IOR Level"].default_value = 0.35
    return m


def dot_material(i):
    m = bpy.data.materials.new(f"dot_{i}")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.name = "lit_mix"
    mix.inputs["A"].default_value = C.hex_lin("#2c3138")
    mix.inputs["B"].default_value = C.hex_lin(C.WARM)
    mix.inputs["Factor"].default_value = 0.0
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Specular IOR Level"].default_value = 0.5
    return m


def make_disc(name, r, z, seg=40):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z))
          for k in range(seg)]
    bm.faces.new(vs)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def build_chain():
    metal = C.mat_satin_metal("plate_metal", "#4a5058", rough=0.36, aniso=0.12)
    pin_metal = C.mat_satin_metal("pin_metal", "#9aa0a8", rough=0.28, aniso=0.0)
    link_metal = C.mat_satin_metal("link_metal", "#7d838b", rough=0.32, aniso=0.2)
    nodes = []
    for i in range(N):
        M = node_matrix(i)
        plate = C.make_rounded_slab(f"plate_{i}", PW, PH, PD, PR, seg=12, bevel=0.010,
                                    bevel_seg=3)
        C.assign(plate, metal)
        plate.matrix_world = M
        face = C.make_rounded_plane(f"face_{i}", FW, FH, FR, seg=10, z=PD / 2 + 0.0015)
        C.assign(face, face_material(i))
        face.parent = plate
        dot = make_disc(f"dot_{i}", 0.022, PD / 2 + 0.0030)
        dot.location = (-FW / 2 + 0.07, FH / 2 - 0.07, 0)
        C.assign(dot, dot_material(i))
        dot.parent = plate
        for sx in (-1, 1):
            pin = make_cylinder(f"pin_{i}_{sx}", PIN_R, PIN_L)
            C.assign(pin, pin_metal)
            pin.parent = plate
            pin.location = (sx * PIN_X, 0, 0)
        nodes.append({"plate": plate, "face": face, "dot": dot, "M": M})
    bpy.context.view_layer.update()
    # link bars between pin (i, +x) and pin (i+1, -x), in front of and behind the plates
    for i in range(N - 1):
        a = nodes[i]["M"] @ Vector((PIN_X, 0, 0))
        b = nodes[i + 1]["M"] @ Vector((-PIN_X, 0, 0))
        mid = (a + b) / 2
        L = (b - a).length
        xdir = (b - a).normalized()
        # plate normal: average of the two plates' +Z local axes
        n = ((nodes[i]["M"].to_3x3() @ Vector((0, 0, 1))) +
             (nodes[i + 1]["M"].to_3x3() @ Vector((0, 0, 1)))).normalized()
        ydir = n.cross(xdir).normalized()
        n = xdir.cross(ydir).normalized()
        R = Matrix((xdir, ydir, n)).transposed().to_4x4()
        for side in (-1, 1):
            bar = C.make_rounded_slab(f"link_{i}_{side}", L + LINK_H, LINK_H, LINK_T,
                                      LINK_H / 2 - 0.0005, seg=16, bevel=0.003, bevel_seg=2)
            C.assign(bar, link_metal)
            bar.matrix_world = Matrix.Translation(mid + n * side * LINK_Z) @ R
    return nodes


# ------------------------------------------------------------------ camera
def node_pos(i):
    return node_matrix(i).translation.copy()


CAM = dict(az0=-34.0, az1=6.0, d0=7.6, d1=3.3, el0=12.0, el1=6.0, lens=40.0,
           pivot_t=0.0, t1_off=(-0.42, 0.5, -0.03))


def camera_at(f):
    """Orbit of ~40 degrees about node 7 (the chain's end), easing in and out. The look
    target eases from the chain's middle to just right of node 7, which ends right of centre
    and square to the camera with room for the label on its right."""
    e = C.ease_in_out_sine(f / 71.0)
    P = node_pos(6)
    az = C.lerp(CAM["az0"], CAM["az1"], e) * D2R
    dist = C.lerp(CAM["d0"], CAM["d1"], e)
    el = C.lerp(CAM["el0"], CAM["el1"], e) * D2R
    cam = P + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el),
                      math.sin(el))) * dist
    t0 = node_pos(3).lerp(node_pos(4), 0.6) + Vector((0.0, 0, -0.10))
    t1 = node_pos(6) + Vector(CAM["t1_off"])
    tgt = t0.lerp(t1, C.ease_in_out_cubic(f / 71.0))
    return cam, tgt


def main():
    a = C.parse_args("c", default_frames="12,40,71")
    scn = C.reset_scene()
    C.setup_render(scn, a, frame_end=71)
    C.set_world(scn, "#161b22", 0.22)
    nodes = build_chain()
    zmin = -PH / 2 - 0.62
    fl = C.shadow_catcher("floor", size=60.0, loc=(0, 0, zmin))
    fl.visible_glossy = False

    C.area_light("key", (-5.0, -6.0, 5.5), (0.5, 0.3, 0), size=5.0, energy=1500.0,
                 hexcol="#ffffff")
    rim = C.area_light("rim", (3.0, 5.0, 3.0), (0.5, 0.5, 0), size=3.0, size_y=1.0,
                       energy=900.0, hexcol="#cfdcf2")
    rim.data.use_shadow = False
    fill = C.area_light("fill", (6.0, -6.0, 0.0), (0.5, 0.3, 0), size=5.0, energy=90.0,
                        hexcol="#e8edf5")
    fill.data.use_shadow = False
    C.reflector_card("refl_left", (-6.0, 1.0, 1.5), (0.5, 0.3, 0), w=3.0, h=4.0, strength=4.0)
    C.reflector_card("refl_top", (0.5, 0.5, 5.5), (0.5, 0.3, 0), w=8.0, h=2.5, strength=2.5)
    C.reflector_card("refl_back", (2.0, 8.0, 1.5), (0.5, 0.3, 0), w=8.0, h=3.0, strength=1.6,
                     hexcol="#dfe6f0")

    cam = C.make_camera("cam", lens=CAM["lens"])
    C.set_dof(cam, fstop=5.6, dist=6.0)

    if os.environ.get("BC_DRY"):
        for f in a.frame_list:
            cpos, tgt = camera_at(f)
            cam.location = cpos
            C.look_at(cam, tgt)
            bpy.context.view_layer.update()
            row = []
            for i, nd in enumerate(nodes):
                M = nd["plate"].matrix_world
                box = [M @ Vector((sx * PW / 2, sy * PH / 2, 0)) for sx in (-1, 1) for sy in (-1, 1)]
                pp = C.project_points(scn, cam, box)
                row.append("%d:[%.2f-%.2f,%.2f-%.2f]" % (i, min(p[0] for p in pp), max(p[0] for p in pp),
                                                        min(p[1] for p in pp), max(p[1] for p in pp)))
            print("DRY", f, " ".join(row))
        return
    out = {}
    t = C.Timer()
    times = []
    for f in a.frame_list:
        scn.frame_set(f)
        cpos, tgt = camera_at(f)
        cam.location = cpos
        C.look_at(cam, tgt)
        # focus on node 7 face
        cam.data.dof.focus_distance = (node_pos(6) - cpos).length
        for i, nd in enumerate(nodes):
            k = lit_amount(i, f)
            bpy.data.materials[f"face_{i}"].node_tree.nodes["lit_mix"].inputs["Factor"].default_value = k
            bpy.data.materials[f"dot_{i}"].node_tree.nodes["lit_mix"].inputs["Factor"].default_value = k
        bpy.context.view_layer.update()
        t.lap()
        C.render_frame(scn, os.path.join(a.out, f"{a.prefix}_{f:04d}.png"))
        dt = t.lap()
        times.append((f, dt))
        rec = []
        for i, nd in enumerate(nodes):
            M = nd["plate"].matrix_world
            cen = C.project_points(scn, cam, [M @ Vector((0, 0, PD / 2))])[0]
            box = [M @ Vector((sx * PW / 2, sy * PH / 2, sz * PD / 2))
                   for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
            pp = C.project_points(scn, cam, box)
            xs = [p[0] for p in pp]
            ys = [p[1] for p in pp]
            face = C.project_points(scn, cam, [M @ Vector(v) for v in (
                (-FW / 2, FH / 2, PD / 2), (FW / 2, FH / 2, PD / 2),
                (FW / 2, -FH / 2, PD / 2), (-FW / 2, -FH / 2, PD / 2))])
            rec.append({"i": i, "centre": cen,
                        "bbox": [round(min(xs), 6), round(min(ys), 6),
                                 round(max(xs), 6), round(max(ys), 6)],
                        "face": face, "lit": round(lit_amount(i, f), 4)})
        out[str(f)] = rec
        print(f"[bc] frame {f} {dt:.1f}s", flush=True)
    header = {"fps": C.FPS, "res": [a.w, a.h], "nodes": N, "light_frames": LIGHT_AT,
              "light_len_frames": LIGHT_LEN,
              "coords": "normalised image coords, x right, y down, 0..1",
              "fields": {"centre": "projected centre of the node face",
                         "bbox": "[x0,y0,x1,y1] of the whole plate (projected 3D box)",
                         "face": "inset face corners TL,TR,BR,BL",
                         "lit": "0..1 lighting progress"},
              "label_hint": "place 'Chain checked' left-aligned at x = bbox[2] of node 6 + 0.02,"
                            " vertically at its centre y, from frame 56"}
    p = C.merge_json(os.path.join(a.out, "c_nodes.json"), out, header)
    print("[bc] nodes ->", p)
    for f, dt in times:
        print(f"[bc-time] chain {a.engine} {a.w}x{a.h} s={a.samples} f={f} {dt:.1f}s")


if __name__ == "__main__":
    main()
