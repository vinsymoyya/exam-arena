"""Render the original race avatar and prize cups with Blender 4.5 in background mode."""
from math import radians
from pathlib import Path

import bpy
from mathutils import Vector

assets = Path(__file__).resolve().parents[1] / "public" / "assets"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.world = bpy.data.worlds.new("Softbox")
scene.world.color = (0.35, 0.40, 0.5)
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"


def material(name, rgb, metal=0, roughness=0.28):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = roughness
    return mat


ink = material("Carbon", (0.012, 0.025, 0.055), 0.4)
lime = material("Track lime", (0.52, 0.98, 0.006))
cream = material("Porcelain", (0.93, 0.95, 1))
visor = material("Visor", (0.008, 0.065, 0.095), 0.66, 0.13)
prize = material("Podium metal", (1, 0.53, 0.025), 0.77, 0.23)


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()


for x, y, z, power, size, colour in [
    (-4, -5, 7, 680, 4, (1, .91, .78)), (4, -3, 4, 420, 2, (.66, .86, 1)),
    (-2, 3, 5, 900, 3, (1, .89, .57)), (1, -4, .2, 150, 2, (1, .98, .9))
]:
    bpy.ops.object.light_add(type="AREA", location=(x, y, z))
    light = bpy.context.object
    light.data.energy, light.data.size, light.data.color = power, size, colour
    aim(light, (0, 0, 1.4))

bpy.ops.object.camera_add(location=(2.4, -10, 3.7))
scene.camera = camera = bpy.context.object
camera.data.type = "ORTHO"


def render(name, size, scale, height):
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    camera.data.ortho_scale = scale
    aim(camera, (0, 0, height))
    scene.render.filepath = str(assets / (name + ".png"))
    bpy.ops.render.render(write_still=True)


def finish(mat, bevel=0):
    obj = bpy.context.object
    obj.data.materials.append(mat)
    if bevel:
        edge = obj.modifiers.new("Rolled edges", "BEVEL")
        edge.width, edge.segments = bevel, 4
        obj.modifiers.new("Surface normals", "WEIGHTED_NORMAL")
    else:
        bpy.ops.object.shade_smooth()
    return obj


def ring(z, radius, thickness, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=thickness, location=(0, 0, z))
    finish(mat)


def taper(z, base, rim, depth, mat):
    bpy.ops.mesh.primitive_cone_add(vertices=80, radius1=base, radius2=rim, depth=depth, location=(0, 0, z))
    finish(mat, .035)


def orb(point, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=point)
    obj = finish(mat)
    obj.scale = scale
    return obj


def limb(start, end, thickness, mat):
    delta = Vector(end) - Vector(start)
    obj = orb((Vector(start)+Vector(end)) / 2, (thickness, thickness, delta.length / 2 + thickness*.65), mat)
    obj.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()


# Flared cup and rolled handles, with an enamel face and a raised lightning bolt.
taper(.17, .77, .68, .32, ink)
taper(.34, .67, .67, .09, prize)
taper(.46, .56, .38, .18, ink)
taper(.67, .5, .17, .32, prize)
taper(.99, .16, .24, .38, prize)
ring(.92, .19, .06, ink)
orb((0, 0, 1.83), (.86, .86, .74), prize)
taper(2.17, .82, 1, .61, prize)
ring(2.49, 1, .064, prize)
taper(2.475, .93, .93, .015, ink)
for side in (-1, 1):
    bpy.ops.mesh.primitive_torus_add(major_radius=.46, minor_radius=.08, location=(side*.91, 0, 1.99),
                                    rotation=(radians(90), 0, 0))
    handle = finish(prize)
    handle.scale.y = 1.12
orb((0, -.875, 1.99), (.385, .11, .385), ink)
outline = [(.035,.285),(-.195,-.035),(-.035,-.035),(-.09,-.29),(.207,.065),(.05,.065),(.143,.285)]
mesh = bpy.data.meshes.new("Flash")
mesh.from_pydata([(x, -1, 1.99+z) for x,z in outline], [], [list(range(len(outline)))])
flash = bpy.data.objects.new("Flash", mesh)
scene.collection.objects.link(flash)
flash.data.materials.append(prize)
for award, rgb in [("gold",(1,.52,.025)), ("silver",(.66,.78,.96)), ("bronze",(.87,.295,.09))]:
    prize.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*rgb,1)
    render("cup-"+award, 280, 3.12, 1.32)

for obj in list(scene.objects):
    if obj.type == "MESH":
        bpy.data.objects.remove(obj, do_unlink=True)

# Compact helmeted sprinter in the flight phase of a stride.
camera.location = (3.3, -12, 2.8)
limb((-.14,.12,1.31), (-.63,.16,.69), .20, ink)
limb((-.63,.16,.69), (-1.26,.14,.9), .155, cream)
orb((-1.27,.14,.82), (.18,.2,.32), lime).rotation_euler.y = -.42
limb((.19,.17,1.93), (.62,.2,1.45), .15, ink)
limb((.62,.2,1.45), (1,.22,1.99), .135, lime)
orb((1,.22,2.03), (.185,.17,.21), cream)
limb((-.2,0,1.25), (.24,0,2), .36, lime)
orb((-.17,0,1.23), (.365,.345,.255), ink)
limb((-.15,-.18,1.23), (.53,-.2,1.14), .215, ink)
limb((.53,-.2,1.14), (.25,-.24,.38), .15, cream)
orb((.4,-.24,.265), (.37,.22,.17), lime).rotation_euler.y = .16
limb((.12,-.29,1.92), (-.57,-.38,1.83), .17, ink)
limb((-.57,-.38,1.83), (-.83,-.42,1.36), .145, lime)
orb((-.86,-.42,1.31), (.19,.19,.22), cream)
orb((.4,0,2.49), (.595,.55,.57), lime)
orb((.625,-.088,2.51), (.49,.535,.36), visor)
orb((.21,-.5,2.45), (.19,.083,.19), ink)
orb((.21,-.573,2.45), (.115,.032,.115), cream)
orb((.83,-.55,2.58), (.053,.023,.095), cream)
render("runner", 144, 3.22, 1.55)
