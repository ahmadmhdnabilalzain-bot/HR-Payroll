"""3D-A  "The reveal" (film scene 02): 144 frames, 6 s at 24 fps.

One continuous thin line runs away from camera through six thin brushed-metal gates.
Five paper cards ride the line and two side rails; the camera dollies forward with a
12-degree roll and a rack of focus; over the last 30 frames the cards drift into one
camera-facing plane laid out like the panels of the Home screen (plane = ~60% of frame
width, camera dead-centre and square to it at the end).

    nice -n 10 python3 scene_a_structure.py --frames 0,72,143 --res 640x360 --out /tmp/a
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Vector, Quaternion  # noqa: E402

import common as C  # noqa: E402
import cards as CARDS  # noqa: E402

FRAMES = 144
F_END = FRAMES - 1
ALIGN_START = 113          # cards begin to drift into the plane (last 30 frames)
ALIGN_END = 138            # settled; frames 138-143 are still
LENS = 40.0                # mm, 36 mm sensor
CAM_Y0, CAM_Y1 = -3.4, 9.0
PLANE_D = 3.0              # camera-to-plane distance at the end
PLANE_W = 1.6              # 2*D*tan(hfov/2) = 2.7 at D=3 -> 1.6/2.7 = 59% of frame width
GAP = 0.04
CARD_T = 0.008
RIDE_SCALE = 0.52

# The line: gentle S through the gates, monotonic in +Y (away from camera)
LINE_CTRL = [(0.16, -9.0, -0.06), (0.06, -3.0, -0.02), (0.0, 1.2, 0.0), (-0.16, 4.0, 0.04),
             (0.12, 7.4, -0.03), (0.0, 10.6, 0.0), (-0.07, 14.0, 0.02), (0.05, 17.0, 0.0),
             (0.0, 24.0, 0.0), (0.0, 32.0, 0.0), (0.0, 42.0, 0.0)]
RAIL_R = Vector((1.05, 0.0, -0.30))   # side-rail offsets from the line
RAIL_L = Vector((-1.10, 0.0, -0.22))

# gates: y, width, height, centre z, x offset, bar width
FLOOR_Z = -0.62  # gates stand on one implied floor: a colonnade rhythm, tops at varied heights
GATES = [(y, w, h, FLOOR_Z + h / 2, x, bw) for (y, w, h, x, bw) in [
    (1.2, 3.0, 1.90, 0.05, 0.030),
    (4.2, 2.7, 2.40, -0.08, 0.026),
    (7.6, 3.4, 2.10, 0.08, 0.034),
    (10.8, 3.4, 2.80, 0.00, 0.030),
    (17.0, 3.8, 2.30, 0.10, 0.036),
    (24.0, 3.2, 2.90, -0.10, 0.034)]]

# Final layout (plane local coords, x right, z up, centred), and ride parameters.
# name: (final centre x, final centre z, rail, y at frame 0, y at ALIGN_START, yaw deg, tilt deg)
PLANE_H = 0.56 + GAP + 0.40
LAYOUT = {
    "payslip": (-PLANE_W / 2 + 0.49, PLANE_H / 2 - 0.28),
    "person": (PLANE_W / 2 - 0.29, PLANE_H / 2 - 0.28),
    "slot": (-PLANE_W / 2 + 0.2535, -PLANE_H / 2 + 0.20),
    "case": (-PLANE_W / 2 + 0.507 + GAP + 0.2535, -PLANE_H / 2 + 0.20),
    "journal": (PLANE_W / 2 - 0.253, -PLANE_H / 2 + 0.20),
}
RIDES = {   # each card rides the rail on the side of its final panel, so the drift never crosses
    "case": ("main", 2.4, 12.0, -10, 4),
    "slot": ("left", 2.9, 12.2, 18, -3),
    "person": ("right", 4.3, 13.0, -20, 3),
    "payslip": ("left", 6.0, 14.6, 12, -2),
    "journal": ("right", 7.2, 15.2, -14, 2),
}
CARD_SIZE = {c[0]: (c[3], c[4]) for c in CARDS.CARDS}


def ease_cam(f):
    return C.ease_out_sine(f / F_END) * 0.9 + C.smootherstep(0, F_END, f) * 0.1


def build(scene):
    C.set_world_strength(scene, 0.35)
    pts = C.catmull_rom(LINE_CTRL, 40)
    line = C.Polyline(pts)

    # ------------------------------------------------------------------ materials
    metal = C.mat_metal("GateMetal", color="#30353c", roughness=0.35, aniso=0.3)
    edge_mat = C.mat_satin("CardEdge", C.GREY_1, roughness=0.5)

    # line: paper emission, warm travelling head, drawn up to the head (alpha mask by arc length)
    lm = bpy.data.materials.new("Line")
    lm.use_nodes = True
    nt = lm.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    uvn = nt.nodes.new("ShaderNodeUVMap")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uvn.outputs["UV"], sep.inputs[0])
    head = nt.nodes.new("ShaderNodeValue")
    head.name = "HEAD"
    head.label = "HEAD"
    # d = head - u  (distance behind the head)
    sub = nt.nodes.new("ShaderNodeMath"); sub.operation = "SUBTRACT"
    nt.links.new(head.outputs[0], sub.inputs[0]); nt.links.new(sep.outputs["X"], sub.inputs[1])
    vis = nt.nodes.new("ShaderNodeMath"); vis.operation = "GREATER_THAN"
    nt.links.new(sub.outputs[0], vis.inputs[0]); vis.inputs[1].default_value = 0.0
    # warm weight: exp(-d / 0.9) behind the head
    dv = nt.nodes.new("ShaderNodeMath"); dv.operation = "DIVIDE"
    nt.links.new(sub.outputs[0], dv.inputs[0]); dv.inputs[1].default_value = -0.9
    ex = nt.nodes.new("ShaderNodeMath"); ex.operation = "EXPONENT"
    nt.links.new(dv.outputs[0], ex.inputs[0])
    mw = nt.nodes.new("ShaderNodeMath"); mw.operation = "MINIMUM"
    nt.links.new(ex.outputs[0], mw.inputs[0]); mw.inputs[1].default_value = 1.0
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
    mix.inputs["A"].default_value = C.hex_lin(C.PAPER)
    mix.inputs["B"].default_value = C.hex_lin(C.WARM)
    nt.links.new(mw.outputs[0], mix.inputs["Factor"])
    # distance falloff of the emission (reads as depth, not fog: the line just gets quieter)
    cam = nt.nodes.new("ShaderNodeCameraData")
    fall = nt.nodes.new("ShaderNodeMapRange")
    fall.inputs["From Min"].default_value = 3.0
    fall.inputs["From Max"].default_value = 34.0
    fall.inputs["To Min"].default_value = 1.0
    fall.inputs["To Max"].default_value = 0.28
    nt.links.new(cam.outputs["View Distance"], fall.inputs["Value"])
    strength = nt.nodes.new("ShaderNodeMath"); strength.operation = "MULTIPLY"
    nt.links.new(fall.outputs[0], strength.inputs[0])
    strength.inputs[1].default_value = 0.92
    # head a touch brighter
    hb = nt.nodes.new("ShaderNodeMath"); hb.operation = "MULTIPLY_ADD"
    nt.links.new(mw.outputs[0], hb.inputs[0]); hb.inputs[1].default_value = 0.7
    nt.links.new(strength.outputs[0], hb.inputs[2])
    emis = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(mix.outputs["Result"], emis.inputs["Color"])
    nt.links.new(hb.outputs[0], emis.inputs["Strength"])
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    ms = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(vis.outputs[0], ms.inputs[0])
    nt.links.new(transp.outputs[0], ms.inputs[1])
    nt.links.new(emis.outputs[0], ms.inputs[2])
    nt.links.new(ms.outputs[0], out.inputs["Surface"])
    lm.surface_render_method = "DITHERED"
    head_node = head

    rail_m = C.mat_satin("Rail", C.GREY_4, roughness=0.4)
    rn = rail_m.node_tree.nodes.get("Principled BSDF")
    rn.inputs["Emission Color"].default_value = C.hex_lin(C.GREY_3)
    rn.inputs["Emission Strength"].default_value = 0.18

    # ------------------------------------------------------------------ line + rails
    lob, llen = C.tube_mesh("Line", pts, radius=0.0055, sides=10)
    lob.data.materials.append(lm)
    lob.visible_shadow = False
    for name, off in (("RailR", RAIL_R), ("RailL", RAIL_L)):
        rpts = [p + off for p in C.catmull_rom(LINE_CTRL, 16)]
        rob, _ = C.tube_mesh(name, rpts, radius=0.0028, sides=8)
        rob.data.materials.append(rail_m)
        rob.visible_shadow = False

    # ------------------------------------------------------------------ gates
    for i, (gy, gw, gh, gz, gx, bw) in enumerate(GATES):
        bm = bmesh.new()
        depth = bw * 2.4  # fins: deeper than wide, like architecture
        bars = [((gx, gy, gz + gh / 2 - bw / 2), (gw, depth, bw)),
                ((gx, gy, gz - gh / 2 + bw / 2), (gw, depth, bw)),
                ((gx - gw / 2 + bw / 2, gy, gz), (bw, depth, gh - 2 * bw)),
                ((gx + gw / 2 - bw / 2, gy, gz), (bw, depth, gh - 2 * bw))]
        for (cx, cy, cz), (sx, sy, sz) in bars:
            res = bmesh.ops.create_cube(bm, size=1.0)
            for v in res["verts"]:
                v.co = Vector((cx + v.co.x * sx, cy + v.co.y * sy, cz + v.co.z * sz))
        ob = C.new_mesh_object(f"Gate{i+1}", bm)
        ob.data.materials.append(metal)
        bev = ob.modifiers.new("Bevel", "BEVEL")
        bev.width = bw * 0.18
        bev.segments = 3
        bev.limit_method = "ANGLE"
        bev.harden_normals = True
        ob.modifiers.new("WN", "WEIGHTED_NORMAL")
        for poly in ob.data.polygons:
            poly.use_smooth = True

    # ------------------------------------------------------------------ camera
    camd = bpy.data.cameras.new("Cam")
    camd.lens = LENS
    camd.sensor_width = 36.0
    camd.sensor_fit = "HORIZONTAL"
    camd.clip_start = 0.05
    camd.clip_end = 200.0
    camd.dof.use_dof = True
    camd.dof.aperture_fstop = 1.8
    camd.dof.aperture_blades = 7
    camo = bpy.data.objects.new("Cam", camd)
    C.link(camo)
    scene.camera = camo
    camo.rotation_mode = "QUATERNION"

    def line_at_y(y):
        return line.point_at(line.s_at_y(y))

    cam_end = line_at_y(CAM_Y1) + Vector((0.0, 0.0, 0.78))
    cam_end.x = 0.0
    plane_c = cam_end + Vector((0, PLANE_D, 0))

    def cam_pos(f):
        t = ease_cam(f)
        y = C.lerp(CAM_Y0, CAM_Y1, t)
        base = line_at_y(y)
        off0 = Vector((0.42, 0.0, 0.72))
        w = C.smootherstep(70, ALIGN_END, f)
        p = base + off0.lerp(Vector((0, 0, 0.78)), C.smootherstep(0, ALIGN_END, f))
        p = p.lerp(Vector((cam_end.x, y, cam_end.z)), w)
        return p

    def cam_target(f):
        p = cam_pos(f)
        ahead = line_at_y(p.y + 7.0) + Vector((0, 0, 0.30))
        w = C.smootherstep(78, ALIGN_END, f)
        return ahead.lerp(plane_c + Vector((0, 0, 0)), w) if w < 1 else plane_c.copy()

    def cam_roll(f):
        # 12 degrees in all: from +8 deg, through -4 deg, settling level
        a = 8.0 * (1 - C.ease_in_out_sine(f / 80.0))
        b = -4.0 * math.sin(math.pi * C.clamp01((f - 40) / (ALIGN_END - 40)))
        return math.radians(a + b)

    frames = range(FRAMES)
    for f in frames:
        p = cam_pos(f)
        camo.location = p
        camo.rotation_quaternion = C.look_at_quat(p, cam_target(f), cam_roll(f))
        camo.keyframe_insert("location", frame=f)
        camo.keyframe_insert("rotation_quaternion", frame=f)
    C.set_linear(camo)

    # ------------------------------------------------------------------ cards
    card_objs = {}
    tex = CARDS.make_all()
    rails = {"main": Vector((0, 0, 0)), "right": RAIL_R, "left": RAIL_L}
    for name, (rail, y0, y1, yaw, tilt) in RIDES.items():
        w, h = CARD_SIZE[name]
        fm = C.mat_image_card(f"Card_{name}", tex[name], emission=0.10, roughness=0.55)
        ob = C.rounded_card(f"Card_{name}", w, h, CARD_T, 0.03, fm, edge_mat)
        ob.rotation_mode = "QUATERNION"
        card_objs[name] = ob
        fx, fz = LAYOUT[name]
        final_p = plane_c + Vector((fx, 0, fz))
        final_q = Quaternion()
        off = rails[rail]
        q_ride = (Quaternion((0, 0, 1), math.radians(yaw)) @
                  Quaternion((1, 0, 0), math.radians(tilt)))

        def ride_p(f, y0=y0, y1=y1, off=off, h=h):
            y = C.lerp(y0, y1, f / ALIGN_START)
            base = line_at_y(y) + off
            bob = 0.012 * math.sin(f * 0.05 + y0)
            return base + Vector((0, 0, h * RIDE_SCALE / 2 + 0.045 + bob))

        for f in frames:
            if f <= ALIGN_START:
                p, q, s = ride_p(f), q_ride, RIDE_SCALE
            else:
                t = C.smootherstep(ALIGN_START, ALIGN_END, f)
                # continue gliding for momentum, blended into the final pose
                p = ride_p(f).lerp(final_p, t)
                q = q_ride.slerp(final_q, t)
                s = C.lerp(RIDE_SCALE, 1.0, t)
            ob.location = p
            ob.rotation_quaternion = q
            ob.scale = (s, s, s)
            ob.keyframe_insert("location", frame=f)
            ob.keyframe_insert("rotation_quaternion", frame=f)
            ob.keyframe_insert("scale", frame=f)
        C.set_linear(ob)
        pn = fm.node_tree.nodes.get("Principled BSDF")
        for f in frames:
            pn.inputs["Emission Strength"].default_value = C.lerp(
                0.10, 0.42, C.smootherstep(ALIGN_START, ALIGN_END + 3, f))
            pn.inputs["Emission Strength"].keyframe_insert("default_value", frame=f)
        C.set_linear(fm.node_tree)

    # ------------------------------------------------------------------ focus (rack)
    def focus_dist(f):
        p = cam_pos(f)
        fwd = (cam_target(f) - p).normalized()

        def d(obj_name):
            return max(0.2, (card_objs[obj_name].matrix_world.translation - p).dot(fwd))
        # evaluate card positions at this frame
        scene.frame_set(f)
        a = d("case")
        b = d("payslip")
        c = (plane_c - p).dot(fwd)
        w1 = C.smootherstep(36, 62, f)
        w2 = C.smootherstep(104, 132, f)
        return C.lerp(C.lerp(a, b, w1), c, w2)

    focus = [focus_dist(f) for f in frames]
    for f in frames:
        camd.dof.focus_distance = focus[f]
        camd.dof.keyframe_insert("focus_distance", frame=f)
    C.set_linear(camd)

    # ------------------------------------------------------------------ line head
    s_head0 = line.s_at_y(2.4)

    for f in frames:
        t = C.ease_in_out_sine(f / 118.0)
        head_node.outputs[0].default_value = C.lerp(s_head0, llen + 0.5, t)
        head_node.outputs[0].keyframe_insert("default_value", frame=f)
    C.set_linear(lm.node_tree)

    # ------------------------------------------------------------------ lights
    key = C.add_area_light("Key", (0, 0, 0), (0, 0, 0), size=4.5, size_y=3.0,
                           energy=420.0, color="#fff8f0")
    key.rotation_mode = "QUATERNION"
    rim = C.add_area_light("Rim", (0.6, 30.0, 3.2), (0, 0, 0), size=8.0, size_y=2.0,
                           energy=2600.0, color="#c9d6ec")
    rim.rotation_quaternion = C.look_at_quat(rim.location, (0, 8, 0))
    rim.rotation_mode = "QUATERNION"
    rim.rotation_quaternion = C.look_at_quat(rim.location, (0, 8, 0))
    fill = C.add_area_light("Fill", (2.5, -4, 0.2), (0, 0, 0), size=3.0, energy=25.0,
                            color="#dfe6f0")
    fill.rotation_mode = "QUATERNION"
    for f in frames:
        p = cam_pos(f)
        kp = p + Vector((-2.6, 2.4, 2.4))
        key.location = kp
        key.rotation_quaternion = C.look_at_quat(kp, p + Vector((0, 4.5, -0.3)))
        key.keyframe_insert("location", frame=f)
        key.keyframe_insert("rotation_quaternion", frame=f)
        fp = p + Vector((2.4, -0.5, -0.4))
        fill.location = fp
        fill.rotation_quaternion = C.look_at_quat(fp, p + Vector((0, 4, 0)))
        fill.keyframe_insert("location", frame=f)
        fill.keyframe_insert("rotation_quaternion", frame=f)
    C.set_linear(key)
    C.set_linear(fill)
    scene.frame_set(0)


if __name__ == "__main__":
    C.run(build, FRAMES, default_frames=[20, 72, 120, 143], prefix="a")
