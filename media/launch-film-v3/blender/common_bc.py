"""common_bc.py - self-contained helpers for 3D-B (panel/device rig) and 3D-C (audit chain).

Kept separate from common.py (owned by another scene author). Nothing here imports common.py.

Conventions
  * 24 fps timeline, RGBA PNG (16-bit) on a transparent film, files <prefix>_<frame:04d>.png
  * View transform "Standard", look None, exposure 0, gamma 1, so brand hex values survive.
  * Normalised image coordinates for exported JSON: x to the right, y DOWN, 0..1 over the frame.
  * Objects are animated by plain Python functions of the frame number (no fcurves), so a
    frame renders identically whether it is rendered alone or inside a range.
"""
import argparse
import json
import math
import os
import sys
import time

import bpy
import bmesh
from mathutils import Vector, Matrix, Euler
from bpy_extras.object_utils import world_to_camera_view

FPS = 24

# ---------------------------------------------------------------- brand
INK = "#10151c"
PAPER = "#f4f6f8"
GREY_1 = "#e4e6e9"
GREY_2 = "#c9ccd1"
GREY_3 = "#868c95"
GREY_4 = "#5b6068"
WARM = "#f4f6f8"  # was a warm accent (#F0B65A); the film is ink, paper and grey only


def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_lin(h, a=1.0):
    h = h.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    return (srgb_to_lin(r), srgb_to_lin(g), srgb_to_lin(b), a)


# ---------------------------------------------------------------- easing
def clamp01(t):
    return 0.0 if t < 0 else 1.0 if t > 1 else t


def smoothstep(t):
    t = clamp01(t)
    return t * t * (3 - 2 * t)


def ease_in_out_cubic(t):
    t = clamp01(t)
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def ease_out_quint(t):
    t = clamp01(t)
    return 1 - (1 - t) ** 5


def ease_out_cubic(t):
    t = clamp01(t)
    return 1 - (1 - t) ** 3


def ease_in_out_sine(t):
    t = clamp01(t)
    return -(math.cos(math.pi * t) - 1) / 2


def lerp(a, b, t):
    return a + (b - a) * t


def lerp_v(a, b, t):
    return Vector(a).lerp(Vector(b), t)


# ---------------------------------------------------------------- args
def parse_args(default_prefix, default_frames="0", variants=None, default_variant=None,
               default_engine="cycles", default_samples=None):
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = argv[1:]
    p = argparse.ArgumentParser()
    p.add_argument("--frames", default=None, help="comma list, e.g. 0,36,71")
    p.add_argument("--range", default=None, help="inclusive range, e.g. 0-143")
    p.add_argument("--res", default="1280x720", help="1280x720 | 1920x1080 | 640x360 ...")
    p.add_argument("--out", default=os.path.join(os.getcwd(), "out"))
    p.add_argument("--engine", default=default_engine, choices=["eevee", "cycles"])
    p.add_argument("--samples", type=int, default=default_samples)
    p.add_argument("--variant", default=default_variant, choices=variants)
    p.add_argument("--prefix", default=None, help="file prefix (default per scene/variant)")
    p.add_argument("--no-glass", action="store_true", help="3D-B: skip the glass sweep pass")
    p.add_argument("--save-blend", default=None, help="also save the built scene to this .blend")
    a = p.parse_args(argv)
    frames = []
    if a.range:
        s, e = a.range.split("-")
        frames += list(range(int(s), int(e) + 1))
    if a.frames:
        frames += [int(x) for x in a.frames.split(",") if x.strip() != ""]
    if not frames:
        frames = [int(x) for x in default_frames.split(",")]
    a.frame_list = sorted(set(frames))
    w, h = a.res.lower().split("x")
    a.w, a.h = int(w), int(h)
    if a.samples is None:
        a.samples = 64 if a.engine == "cycles" else 48
    if a.prefix is None:
        a.prefix = default_prefix if not a.variant else f"{default_prefix}_{a.variant}"
    os.makedirs(a.out, exist_ok=True)
    return a


# ---------------------------------------------------------------- scene / render
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scn = bpy.context.scene
    scn.unit_settings.system = "METRIC"
    return scn


def setup_render(scn, a, frame_end=143):
    r = scn.render
    r.resolution_x, r.resolution_y = a.w, a.h
    r.resolution_percentage = 100
    r.fps, r.fps_base = FPS, 1.0
    scn.frame_start, scn.frame_end = 0, frame_end
    r.film_transparent = True
    r.use_motion_blur = False
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.image_settings.color_depth = "16"
    r.image_settings.compression = 15
    try:
        r.filter_size = 1.5
    except Exception:
        pass
    vs = scn.view_settings
    vs.view_transform = "Standard"
    vs.look = "None"
    vs.exposure = 0.0
    vs.gamma = 1.0
    scn.display_settings.display_device = "sRGB"
    scn.sequencer_colorspace_settings.name = "sRGB"

    if a.engine == "cycles":
        r.engine = "CYCLES"
        c = scn.cycles
        c.device = "CPU"
        c.samples = a.samples
        c.use_adaptive_sampling = True
        c.adaptive_threshold = 0.01
        c.use_denoising = True
        c.denoiser = "OPENIMAGEDENOISE"
        try:
            c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
            c.denoising_prefilter = "ACCURATE"
            c.denoising_quality = "HIGH"
        except Exception:
            pass
        c.max_bounces = 4
        c.diffuse_bounces = 2
        c.glossy_bounces = 3
        c.transmission_bounces = 4
        c.transparent_max_bounces = 4
        c.volume_bounces = 0
        c.caustics_reflective = False
        c.caustics_refractive = False
        c.sample_clamp_indirect = 3.0
        c.seed = 7
        c.use_animated_seed = False  # still seed per frame; OIDN keeps it clean, no crawling grain
        r.threads_mode = "FIXED"
        r.threads = 4
    else:
        r.engine = "BLENDER_EEVEE"
        e = scn.eevee
        e.taa_render_samples = a.samples
        e.use_shadows = True
        e.use_raytracing = True
        try:
            e.shadow_resolution_scale = 1.0
            e.shadow_ray_count = 2
            e.shadow_step_count = 12
            e.use_fast_gi = True
        except Exception:
            pass
    return r


def set_world(scn, hexcol="#1a1f27", strength=0.35):
    w = bpy.data.worlds.new("bc_world")
    scn.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg is None:
        bg = w.node_tree.nodes.new("ShaderNodeBackground")
        out = w.node_tree.nodes.get("World Output") or w.node_tree.nodes.new("ShaderNodeOutputWorld")
        w.node_tree.links.new(bg.outputs[0], out.inputs[0])
    bg.inputs["Color"].default_value = hex_lin(hexcol)
    bg.inputs["Strength"].default_value = strength
    return w


# ---------------------------------------------------------------- materials
def _bsdf_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    return m, b


def _set(b, key, val):
    if key in b.inputs:
        b.inputs[key].default_value = val


def mat_principled(name, hexcol, rough=0.5, metal=0.0, spec=0.5, aniso=0.0, coat=0.0,
                   coat_rough=0.1):
    m, b = _bsdf_mat(name)
    _set(b, "Base Color", hex_lin(hexcol))
    _set(b, "Roughness", rough)
    _set(b, "Metallic", metal)
    _set(b, "Specular IOR Level", spec)
    _set(b, "Anisotropic", aniso)
    _set(b, "Coat Weight", coat)
    _set(b, "Coat Roughness", coat_rough)
    return m


def mat_paper_matte(name="paper_matte", hexcol=PAPER):
    """Screen placeholder: pure diffuse, no specular, no emission (for multiply)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    out = [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"][0]
    d = nt.nodes.new("ShaderNodeBsdfDiffuse")
    d.inputs["Color"].default_value = hex_lin(hexcol)
    d.inputs["Roughness"].default_value = 1.0
    nt.links.new(d.outputs[0], out.inputs["Surface"])
    return m


def mat_satin_metal(name="satin_metal", hexcol="#3a3f47", rough=0.35, aniso=0.15):
    return mat_principled(name, hexcol, rough=rough, metal=1.0, aniso=aniso)


def mat_holdout(name="holdout"):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    out = [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"][0]
    h = nt.nodes.new("ShaderNodeHoldout")
    nt.links.new(h.outputs[0], out.inputs["Surface"])
    return m


def assign(obj, mat, slot=0):
    while len(obj.data.materials) <= slot:
        obj.data.materials.append(None)
    obj.data.materials[slot] = mat


# ---------------------------------------------------------------- geometry
def rounded_rect_pts(w, h, r, seg=12):
    """CCW outline of a rounded rectangle centred at origin in XY."""
    r = min(r, w / 2, h / 2)
    pts = []
    corners = [(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
               (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]
    for cx, cy, a0 in corners:
        for i in range(seg + 1):
            a = math.radians(a0 + 90.0 * i / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def make_rounded_slab(name, w, h, depth, r, seg=12, bevel=0.0, bevel_seg=3, col=None):
    """Rounded-rectangle slab, front face at z=+depth/2 facing +Z. Optional soft edge bevel."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    pts = rounded_rect_pts(w, h, r, seg)
    back = [bm.verts.new((x, y, -depth / 2)) for x, y in pts]
    front = [bm.verts.new((x, y, depth / 2)) for x, y in pts]
    n = len(pts)
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((back[i], back[j], front[j], front[i]))
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    (col or bpy.context.scene.collection).objects.link(ob)
    if bevel > 0:
        mod = ob.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = bevel_seg
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(60)
        mod.harden_normals = False
    for p in me.polygons:
        p.use_smooth = True
    try:
        ob.data.set_sharp_from_angle(angle=math.radians(35))
    except Exception:
        pass
    return ob


def make_rounded_plane(name, w, h, r, seg=12, z=0.0, col=None):
    """Flat rounded rect face at height z, facing +Z, with UVs 0..1 (u right, v up)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    pts = rounded_rect_pts(w, h, r, seg)
    vs = [bm.verts.new((x, y, z)) for x, y in pts]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new("UVMap")
    for l in f.loops:
        x, y, _ = l.vert.co
        l[uv].uv = (x / w + 0.5, y / h + 0.5)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    (col or bpy.context.scene.collection).objects.link(ob)
    return ob


def add_empty(name, loc=(0, 0, 0), col=None):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    (col or bpy.context.scene.collection).objects.link(e)
    return e


def shadow_catcher(name="ground", size=30.0, loc=(0, 0, 0), rot=(0, 0, 0), col=None):
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc, rotation=rot)
    g = bpy.context.active_object
    g.name = name
    g.is_shadow_catcher = True
    assign(g, mat_principled("catcher", "#808080", rough=1.0, spec=0.0))
    if col is not None:
        for c in g.users_collection:
            c.objects.unlink(g)
        col.objects.link(g)
    return g


# ---------------------------------------------------------------- lights / camera
def area_light(name, loc, target, size=4.0, size_y=None, energy=500.0, hexcol="#ffffff",
               shape="RECTANGLE", glossy=True, camera=False, spread=None):
    ld = bpy.data.lights.new(name, "AREA")
    ld.shape = shape
    ld.size = size
    ld.size_y = size_y if size_y else size
    ld.energy = energy
    ld.color = hex_lin(hexcol)[:3]
    if spread is not None:
        ld.spread = spread
    ob = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    look_at(ob, target)
    ob.visible_camera = camera
    ob.visible_glossy = glossy
    return ob


def reflector_card(name, loc, target, w=3.0, h=3.0, strength=1.0, hexcol="#ffffff"):
    """Studio 'softbox' seen ONLY in reflections (metal edges, glass), never by the camera,
    never lighting diffuse surfaces, casting no shadow. Soft falloff toward its edges."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((x * w / 2, y * h / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new("UVMap")
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[uv].uv = c
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = d.to_track_quat("Z", "Y")
    m = bpy.data.materials.new(name + "_emit")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    out = [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"][0]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    gr = nt.nodes.new("ShaderNodeTexGradient")
    gr.gradient_type = "QUADRATIC_SPHERE"
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Location"].default_value = (-1.0, -1.0, 0)
    mp.inputs["Scale"].default_value = (2.0, 2.0, 1.0)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = hex_lin(hexcol)
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = strength
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs[0], gr.inputs["Vector"])
    nt.links.new(gr.outputs["Fac"], mul.inputs[0])
    nt.links.new(mul.outputs[0], em.inputs["Strength"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    me.materials.append(m)
    ob.visible_camera = False
    ob.visible_diffuse = False
    ob.visible_shadow = False
    ob.visible_transmission = False
    ob.visible_volume_scatter = False
    return ob


def look_at(ob, target, roll=0.0):
    d = Vector(target) - Vector(ob.location)
    q = d.to_track_quat("-Z", "Y")
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = q
    if roll:
        ob.rotation_quaternion = q @ Euler((0, 0, roll)).to_quaternion()


def make_camera(name="cam", lens=50.0, sensor=36.0):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_width = sensor
    cd.sensor_fit = "HORIZONTAL"
    cd.clip_start = 0.01
    cd.clip_end = 200
    ob = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.scene.camera = ob
    return ob


def set_dof(cam, focus_obj=None, fstop=4.0, dist=None):
    cd = cam.data
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    if focus_obj is not None:
        cd.dof.focus_object = focus_obj
    elif dist is not None:
        cd.dof.focus_distance = dist


# ---------------------------------------------------------------- projection
def project_points(scn, cam, pts_world):
    """World points -> [[x,y],...] normalised, x right, y down."""
    out = []
    for p in pts_world:
        v = world_to_camera_view(scn, cam, Vector(p))
        out.append([round(v.x, 6), round(1.0 - v.y, 6)])
    return out


def world_corners(ob, local_pts):
    mw = ob.matrix_world
    return [mw @ Vector(p) for p in local_pts]


# ---------------------------------------------------------------- render loop
def render_frame(scn, path):
    scn.render.filepath = path
    bpy.ops.render.render(write_still=True)


def merge_json(path, payload_frames, header):
    data = {}
    if os.path.exists(path):
        try:
            with open(path) as f:
                data = json.load(f)
        except Exception:
            data = {}
    data.update({k: v for k, v in header.items()})
    fr = data.get("frames", {})
    fr.update(payload_frames)
    data["frames"] = dict(sorted(fr.items(), key=lambda kv: int(kv[0])))
    with open(path, "w") as f:
        json.dump(data, f, indent=1)
    return path


class Timer:
    def __init__(self):
        self.t = time.time()

    def lap(self):
        t = time.time()
        d, self.t = t - self.t, t
        return d
