"""Shared helpers for the MubinFlow launch-film Blender scenes (Blender 5.2.5 as a Python module).

Run a scene headless, e.g.:
    nice -n 10 python3 scene_a_structure.py --frames 0,72,143 --res 1280x720 --out /tmp/out

Everything here is deterministic: the scene is rebuilt from code on every run.
"""
import argparse
import math
import os
import sys
import time

import bpy
import bmesh
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
FONT_DIR = os.path.join(REPO, "media", "launch-film-v3", "kit", "public")
WORDMARK_SVG = os.path.join(REPO, "docs", "brand", "logo", "final", "mubinflow-wordmark-paper.svg")

FPS = 24

# Brand palette (sRGB hex)
INK = "#10151c"
PAPER = "#f4f6f8"
GREY_1 = "#e4e6e9"
GREY_2 = "#c9ccd1"
GREY_3 = "#868c95"
GREY_4 = "#5b6068"
WARM = "#f4f6f8"  # was a warm accent (#F0B65A); the film is ink, paper and grey only


# --------------------------------------------------------------------------- colour

def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_lin(h, alpha=1.0):
    """'#rrggbb' -> linear RGBA tuple for shader sockets."""
    h = h.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), alpha)


def hex_rgb8(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# --------------------------------------------------------------------------- easing

def clamp01(x):
    return 0.0 if x < 0 else 1.0 if x > 1 else x


def smoothstep(a, b, x):
    t = clamp01((x - a) / (b - a)) if b != a else (1.0 if x >= b else 0.0)
    return t * t * (3 - 2 * t)


def smootherstep(a, b, x):
    t = clamp01((x - a) / (b - a)) if b != a else (1.0 if x >= b else 0.0)
    return t * t * t * (t * (t * 6 - 15) + 10)


def ease_out_sine(t):
    return math.sin(clamp01(t) * math.pi / 2)


def ease_in_out_sine(t):
    return 0.5 - 0.5 * math.cos(clamp01(t) * math.pi)


def lerp(a, b, t):
    return a + (b - a) * t


def vlerp(a, b, t):
    return Vector(a).lerp(Vector(b), t)


# --------------------------------------------------------------------------- CLI

def parse_args(default_frames, frame_count, default_prefix):
    argv = sys.argv[1:]
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    p = argparse.ArgumentParser()
    p.add_argument("--frames", help="comma list, e.g. 0,72,143")
    p.add_argument("--range", help="inclusive range, e.g. 0-143")
    p.add_argument("--res", default="1280x720", help="WxH, e.g. 640x360, 1280x720, 1920x1080")
    p.add_argument("--out", default=os.path.join(HERE, "out"))
    p.add_argument("--prefix", default=default_prefix)
    p.add_argument("--engine", default="eevee", choices=["eevee", "cycles"])
    p.add_argument("--samples", type=int, default=None,
                   help="EEVEE TAA samples (default 64) or Cycles samples (default 64)")
    p.add_argument("--depth", default="16", choices=["8", "16"], help="PNG bit depth")
    p.add_argument("--save-blend", default=None, help="optionally save the built .blend here")
    a = p.parse_args(argv)
    if a.range:
        lo, hi = (int(x) for x in a.range.split("-"))
        frames = list(range(lo, hi + 1))
    elif a.frames:
        frames = [int(x) for x in a.frames.split(",") if x.strip() != ""]
    else:
        frames = list(default_frames)
    for f in frames:
        if f < 0 or f >= frame_count:
            raise SystemExit(f"frame {f} outside 0..{frame_count - 1}")
    w, h = (int(x) for x in a.res.lower().split("x"))
    a.frame_list = frames
    a.w, a.h = w, h
    return a


# --------------------------------------------------------------------------- scene

def reset_scene(frame_count):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.render.fps_base = 1.0
    scene.frame_start = 0
    scene.frame_end = frame_count - 1
    scene.unit_settings.system = "METRIC"
    # Low-level world: ink at low strength = the only "fill" besides explicit lights. No HDRI.
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = hex_lin(INK)
    bg.inputs["Strength"].default_value = 0.6
    scene.world = world
    return scene


def set_world_strength(scene, s, color=INK):
    bg = scene.world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = hex_lin(color)
    bg.inputs["Strength"].default_value = s


def configure_render(scene, args):
    r = scene.render
    r.resolution_x, r.resolution_y = args.w, args.h
    r.resolution_percentage = 100
    r.film_transparent = True
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.image_settings.color_depth = args.depth
    r.image_settings.compression = 15
    r.use_file_extension = True
    # Colour management: Standard so brand hex values survive (5.x default is AgX).
    scene.display_settings.display_device = "sRGB"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0
    try:
        scene.sequencer_colorspace_settings.name = "sRGB"
    except Exception:
        pass
    r.use_motion_blur = False
    r.filter_size = 1.5  # px; slightly soft pixel filter keeps hairlines from stair-stepping
    if args.engine == "eevee":
        r.engine = "BLENDER_EEVEE"
        e = scene.eevee
        e.taa_render_samples = args.samples or 64
        e.use_shadows = True
        e.use_raytracing = True
        e.ray_tracing_method = "SCREEN"
        try:
            e.ray_tracing_options.use_denoise = True
        except Exception:
            pass
        try:
            e.ray_tracing_options.resolution_scale = "1"
            e.ray_tracing_options.trace_max_roughness = 0.25
        except Exception:
            pass
        e.shadow_ray_count = 2
        e.shadow_step_count = 8
        e.use_shadow_jitter_viewport = True
        e.use_bokeh_jittered = True
        e.bokeh_overblur = 0.0
        e.use_fast_gi = False
        e.clamp_surface_indirect = 10.0
    else:
        r.engine = "CYCLES"
        c = scene.cycles
        c.device = "CPU"
        c.samples = args.samples or 64
        c.use_adaptive_sampling = True
        c.adaptive_threshold = 0.02
        c.use_denoising = True
        c.denoiser = "OPENIMAGEDENOISE"
        c.max_bounces = 4
        c.diffuse_bounces = 2
        c.glossy_bounces = 2
        c.transmission_bounces = 4
        c.transparent_max_bounces = 8
        c.sample_clamp_indirect = 5.0
        c.blur_glossy = 1.0
        r.threads_mode = "AUTO"
    return scene


def render(scene, frames, res, out_dir, prefix, log=True):
    """Render the given frames to <out_dir>/<prefix>_<frame:04d>.png. Returns per-frame wall times."""
    os.makedirs(out_dir, exist_ok=True)
    w, h = res
    scene.render.resolution_x, scene.render.resolution_y = w, h
    times = []
    for f in frames:
        scene.frame_set(f)
        scene.render.filepath = os.path.join(out_dir, f"{prefix}_{f:04d}.png")
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        dt = time.time() - t0
        times.append(dt)
        if log:
            print(f"[render] {prefix} frame {f:4d} {w}x{h} {scene.render.engine} "
                  f"{dt:7.2f}s -> {scene.render.filepath}", flush=True)
    if log and times:
        print(f"[render] {len(times)} frames, mean {sum(times)/len(times):.2f}s, "
              f"first {times[0]:.2f}s (first frame includes shader compilation)", flush=True)
    return times


def run(build, frame_count, default_frames, prefix):
    args = parse_args(default_frames, frame_count, prefix)
    t0 = time.time()
    scene = reset_scene(frame_count)
    build(scene)
    configure_render(scene, args)
    print(f"[build] {time.time() - t0:.2f}s", flush=True)
    if args.save_blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.save_blend))
    render(scene, args.frame_list, (args.w, args.h), args.out, args.prefix)


# --------------------------------------------------------------------------- objects

def link(obj, scene=None):
    (scene or bpy.context.scene).collection.objects.link(obj)
    return obj


def new_mesh_object(name, bm, scene=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    return link(ob, scene)


def keyframe_every_frame(obj_or_id, data_path, fn, frames, index=-1):
    """Bake fn(frame) into keys on every frame (linear), for exact, reproducible motion."""
    for f in frames:
        val = fn(f)
        if isinstance(val, (tuple, list, Vector)):
            setattr_path(obj_or_id, data_path, val)
        else:
            setattr_path(obj_or_id, data_path, val)
        obj_or_id.keyframe_insert(data_path=data_path, frame=f, index=index)
    set_linear(obj_or_id)


def setattr_path(owner, path, val):
    if path.startswith("["):  # e.g. '["prop"]'
        owner[path[2:-2]] = val
        return
    parts = path.split(".")
    for p in parts[:-1]:
        owner = getattr(owner, p)
    last = parts[-1]
    if "[" in last:
        name, idx = last[:-1].split("[")
        getattr(owner, name)[int(idx)] = val
    else:
        setattr(owner, last, val)


def set_linear(id_data):
    """Make all keys of an ID linear (works with 5.x layered actions and legacy fcurves)."""
    ad = getattr(id_data, "animation_data", None)
    if not ad or not ad.action:
        return
    for fc in iter_fcurves(ad.action):
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"


def iter_fcurves(action):
    fcs = getattr(action, "fcurves", None)
    if fcs is not None:
        try:
            for fc in fcs:
                yield fc
            return
        except Exception:
            pass
    for layer in getattr(action, "layers", []):
        for strip in layer.strips:
            for bag in getattr(strip, "channelbags", []):
                for fc in bag.fcurves:
                    yield fc


def tube_mesh(name, points, radius, sides=12, radius_fn=None, scene=None):
    """Sweep a circle along a polyline (list of Vector). UV.x = arc length (scene units),
    UV.y = around. Gives a clean, seam-free tube we can mask in the shader by arc length."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    n = len(points)
    # parallel-transport frames
    tangents = []
    for i in range(n):
        a = points[max(i - 1, 0)]
        b = points[min(i + 1, n - 1)]
        tangents.append((b - a).normalized())
    up = Vector((0, 0, 1))
    if abs(tangents[0].dot(up)) > 0.9:
        up = Vector((1, 0, 0))
    normal = tangents[0].cross(up).normalized()
    rings = []
    s = 0.0
    lengths = [0.0]
    for i in range(1, n):
        s += (points[i] - points[i - 1]).length
        lengths.append(s)
    for i in range(n):
        t = tangents[i]
        if i > 0:
            normal = (normal - t * normal.dot(t)).normalized()
        binormal = t.cross(normal).normalized()
        r = radius * (radius_fn(lengths[i] / lengths[-1]) if radius_fn else 1.0)
        ring = []
        for k in range(sides):
            ang = 2 * math.pi * k / sides
            off = normal * math.cos(ang) * r + binormal * math.sin(ang) * r
            ring.append(bm.verts.new(points[i] + off))
        rings.append(ring)
    for i in range(n - 1):
        for k in range(sides):
            k2 = (k + 1) % sides
            f = bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
            f.smooth = True
            for loop, (ii, kk) in zip(f.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))):
                loop[uv_layer].uv = (lengths[ii], kk / sides)
    ob = new_mesh_object(name, bm, scene)
    return ob, lengths[-1]


def catmull_rom(ctrl, samples_per_seg=24):
    """Centripetal-ish uniform Catmull-Rom through control points (list of tuples)."""
    P = [Vector(p) for p in ctrl]
    P = [P[0] + (P[0] - P[1])] + P + [P[-1] + (P[-1] - P[-2])]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for j in range(samples_per_seg):
            t = j / samples_per_seg
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(P[-2].copy())
    return out


class Polyline:
    """Arc-length parameterised polyline: point_at(s), tangent_at(s)."""

    def __init__(self, pts):
        self.pts = pts
        self.cum = [0.0]
        for i in range(1, len(pts)):
            self.cum.append(self.cum[-1] + (pts[i] - pts[i - 1]).length)
        self.length = self.cum[-1]

    def _seg(self, s):
        s = max(0.0, min(self.length, s))
        lo, hi = 0, len(self.cum) - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if self.cum[mid] <= s:
                lo = mid
            else:
                hi = mid
        seg = self.cum[hi] - self.cum[lo]
        t = 0.0 if seg == 0 else (s - self.cum[lo]) / seg
        return lo, hi, t

    def point_at(self, s):
        lo, hi, t = self._seg(s)
        return self.pts[lo].lerp(self.pts[hi], t)

    def tangent_at(self, s):
        lo, hi, _ = self._seg(s)
        return (self.pts[hi] - self.pts[lo]).normalized()

    def s_at_y(self, y):
        """Arc length where the path crosses world Y (path assumed monotonic in Y)."""
        for i in range(1, len(self.pts)):
            if self.pts[i].y >= y:
                a, b = self.pts[i - 1], self.pts[i]
                t = 0.0 if b.y == a.y else (y - a.y) / (b.y - a.y)
                return self.cum[i - 1] + t * (self.cum[i] - self.cum[i - 1])
        return self.length


def rounded_rect_outline(w, h, r, seg=10):
    pts = []
    corners = [(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
               (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]
    for cx, cy, a0 in corners:
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def rounded_card(name, w, h, thickness, radius, front_mat, edge_mat, scene=None):
    """Thin rounded-rectangle slab in the XZ plane (front face toward -Y), UV on front face 0..1."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    outline = rounded_rect_outline(w, h, radius)
    front = [bm.verts.new((x, -thickness / 2, z)) for x, z in outline]
    back = [bm.verts.new((x, thickness / 2, z)) for x, z in outline]
    ff = bm.faces.new(list(reversed(front)))  # normal toward -Y
    bf = bm.faces.new(back)
    ff.material_index = 0
    bf.material_index = 1
    n = len(outline)
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new((front[i], front[j], back[j], back[i]))
        f.material_index = 1
        f.smooth = True
    for f in (ff, bf):
        for loop in f.loops:
            x, _, z = loop.vert.co
            u = (x + w / 2) / w
            loop[uv].uv = ((1 - u) if f is bf else u, (z + h / 2) / h)
    bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces if f not in (ff, bf)])
    ob = new_mesh_object(name, bm, scene)
    ob.data.materials.append(front_mat)
    ob.data.materials.append(edge_mat)
    return ob


# --------------------------------------------------------------------------- materials

def _principled(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    p = nt.nodes.get("Principled BSDF")
    return nt, p


def mat_metal(name="BrushedMetal", color="#2b3037", roughness=0.35, aniso=0.25):
    m = bpy.data.materials.new(name)
    nt, p = _principled(m)
    p.inputs["Base Color"].default_value = hex_lin(color)
    p.inputs["Metallic"].default_value = 1.0
    p.inputs["Roughness"].default_value = roughness
    if "Anisotropic" in p.inputs:
        p.inputs["Anisotropic"].default_value = aniso
    return m


def mat_satin(name, color, roughness=0.45, specular=0.5, coat=0.0):
    m = bpy.data.materials.new(name)
    nt, p = _principled(m)
    p.inputs["Base Color"].default_value = hex_lin(color)
    p.inputs["Roughness"].default_value = roughness
    if "Specular IOR Level" in p.inputs:
        p.inputs["Specular IOR Level"].default_value = specular
    if coat and "Coat Weight" in p.inputs:
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Coat Roughness"].default_value = 0.25
    return m


def mat_image_card(name, image_path, emission=0.0, roughness=0.5):
    """Paper card face: image texture (sRGB) into base colour, a touch of emission so text reads."""
    m = bpy.data.materials.new(name)
    nt, p = _principled(m)
    img = bpy.data.images.load(image_path, check_existing=True)
    img.colorspace_settings.name = "sRGB"
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Cubic"
    tex.extension = "EXTEND"
    nt.links.new(tex.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = roughness
    if "Specular IOR Level" in p.inputs:
        p.inputs["Specular IOR Level"].default_value = 0.35
    if emission > 0:
        nt.links.new(tex.outputs["Color"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = emission
    return m


def add_area_light(name, loc, rot, size, size_y=None, energy=100.0, color="#ffffff",
                   shape="RECTANGLE", spread=180.0, scene=None):
    ld = bpy.data.lights.new(name, "AREA")
    ld.shape = shape
    ld.size = size
    if size_y is not None:
        ld.size_y = size_y
    ld.energy = energy
    ld.color = hex_lin(color)[:3]
    try:
        ld.spread = math.radians(spread)
    except Exception:
        pass
    try:
        ld.use_soft_falloff = True
    except Exception:
        pass
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    ob.rotation_euler = rot
    link(ob, scene)
    return ob


def look_at_quat(src, dst, roll=0.0):
    """Quaternion that points a camera/light (-Z forward, +Y up) from src to dst, with roll (radians)."""
    d = (Vector(dst) - Vector(src)).normalized()
    q = d.to_track_quat("-Z", "Y")
    if roll:
        from mathutils import Quaternion
        q = q @ Quaternion((0, 0, 1), roll)
    return q


# --------------------------------------------------------------------------- preview

def composite_over_ink(png_in, png_out, scale=None):
    """Composite an RGBA render over the film's ink background (for judging only)."""
    from PIL import Image
    im = Image.open(png_in)
    if im.mode not in ("RGBA", "RGB"):
        im = im.convert("RGBA")
    if im.mode == "RGB":
        im = im.convert("RGBA")
    bg = Image.new("RGBA", im.size, hex_rgb8(INK) + (255,))
    bg.alpha_composite(im)
    out = bg.convert("RGB")
    if scale:
        out = out.resize((int(out.width * scale), int(out.height * scale)), Image.LANCZOS)
    out.save(png_out)
    return png_out
