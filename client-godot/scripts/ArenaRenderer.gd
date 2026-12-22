extends Node2D
class_name ArenaRenderer

## Destructible 640x320 Landscape Cavern Renderer — Loads all 22 maps & 7 biomes from res://data/maps.json

const W := 640
const H := 320

const EMPTY := 0
const DIRT := 1
const ROCK := 2
const STEEL := 3
const STAIRS := 4
const HAZARD := 5

var map_catalog: Array = []
var biomes: Dictionary = {}
var current_biome_key: String = "meadow"
var current_biome: Dictionary = {}

var grid := PackedByteArray()
var terrain_img: Image
var terrain_tex: ImageTexture

var map_id: int = 0
var my_team: int = 0
var wind: float = 0.0
var spawns: Array = [{ "x": 40, "y": 108, "dir": 1 }, { "x": 600, "y": 176, "dir": -1 }]
var goals: Array = [{ "x": 592, "y": 126 }, { "x": 48, "y": 224 }]
var critters: Array = []
var projectiles: Array = []
var hazards: Array = []
var zones: Array = []

var aim_mode: String = ""
var aim_origin := Vector2.ZERO
var aim_angle: float = 0.0
var aim_vel := Vector2.ZERO

var _wind_streaks: Array = []

func _ready() -> void:
	grid.resize(W * H)
	terrain_img = Image.create(W, H, false, Image.FORMAT_RGBA8)
	terrain_tex = ImageTexture.create_from_image(terrain_img)
	for i in range(32):
		_wind_streaks.append(Vector3(randf() * W, 20.0 + randf() * (H - 40.0), 10.0 + randf() * 16.0))
	_load_maps_json()
	load_map(0)

func _load_maps_json() -> void:
	if not FileAccess.file_exists("res://data/maps.json"):
		return
	var f := FileAccess.open("res://data/maps.json", FileAccess.READ)
	var parsed = JSON.parse_string(f.get_as_text())
	if typeof(parsed) == TYPE_DICTIONARY:
		map_catalog = parsed.get("maps", [])
		biomes = parsed.get("biomes", {})

func _process(delta: float) -> void:
	for i in range(_wind_streaks.size()):
		var s: Vector3 = _wind_streaks[i]
		s.x += wind * 140.0 * delta
		if s.x > W + 20.0: s.x = -20.0
		if s.x < -20.0: s.x = W + 20.0
		_wind_streaks[i] = s
	queue_redraw()

func load_map(id: int) -> void:
	if map_catalog.is_empty():
		return
	map_id = posmod(id, map_catalog.size())
	var def: Dictionary = map_catalog[map_id]
	current_biome_key = str(def.get("biome", "meadow"))
	current_biome = biomes.get(current_biome_key, {})
	spawns = def.get("spawns", spawns)
	goals = def.get("goals", goals)

	grid.fill(EMPTY)
	_fill_rect(0, 0, W, 6, STEEL)
	_fill_rect(0, H - 6, W, 6, STEEL)
	_fill_rect(0, 0, 6, H, STEEL)
	_fill_rect(W - 6, 0, 6, H, STEEL)

	for poly in def.get("polys", []):
		var pts: Array[Vector2] = []
		for p in poly:
			pts.append(Vector2(float(p[0]), float(p[1])))
		_fill_poly(pts, DIRT)

	for cv in def.get("carves", []):
		var cx := float(cv[0]); var cy := float(cv[1]); var r := float(cv[2])
		for y in range(maxi(6, int(cy - r)), mini(H - 6, int(cy + r) + 1)):
			for x in range(maxi(6, int(cx - r)), mini(W - 6, int(cx + r) + 1)):
				if (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r and grid[y * W + x] == DIRT:
					grid[y * W + x] = EMPTY

	for rk in def.get("rocks", []):
		var rep := [DIRT] if bool(rk[3]) else [DIRT, EMPTY]
		_fill_rock(float(rk[0]), float(rk[1]), float(rk[2]), rep)

	for hz in def.get("hazards", [[6, H - 22, W - 12, 16]]):
		_fill_rect(int(hz[0]), int(hz[1]), int(hz[2]), int(hz[3]), HAZARD)

	for st in def.get("steel", []):
		_fill_rect(int(st[0]), int(st[1]), int(st[2]), int(st[3]), STEEL)

	_rebuild_texture(0, 0, W - 1, H - 1)

func apply_terrain_op(op: Dictionary) -> void:
	var kind := str(op.get("op", ""))
	if kind == "boom" or kind == "dig":
		var cx := float(op.get("x", 0))
		var cy := float(op.get("y", 0))
		var r := float(op.get("r", 12))
		var x0 := maxi(6, int(cx - r))
		var x1 := mini(W - 7, int(cx + r))
		var y0 := maxi(6, int(cy - r))
		var y1 := mini(H - 7, int(cy + r))
		for y in range(y0, y1 + 1):
			for x in range(x0, x1 + 1):
				var dx := x - cx
				var dy := y - cy
				if dx * dx + dy * dy <= r * r:
					var m := grid[y * W + x]
					if m == DIRT or m == STAIRS or (kind == "boom" and m == ROCK):
						grid[y * W + x] = EMPTY
		_rebuild_texture(x0 - 3, y0 - 6, x1 + 3, y1 + 3)
	elif kind == "stairs":
		var bx := int(op.get("x", 0))
		var by := int(op.get("y", 0))
		var dir := int(op.get("dir", 1))
		for ox in range(6):
			var px := bx + dir * ox
			if px >= 0 and px < W and by >= 0 and by < H and grid[by * W + px] == EMPTY:
				grid[by * W + px] = STAIRS
			if px >= 0 and px < W and by + 1 < H and grid[(by + 1) * W + px] == EMPTY:
				grid[(by + 1) * W + px] = STAIRS
		_rebuild_texture(bx - 6, by - 2, bx + 6, by + 3)

func _fill_rect(x: int, y: int, w: int, h: int, m: int) -> void:
	for yy in range(maxi(0, y), mini(H, y + h)):
		for xx in range(maxi(0, x), mini(W, x + w)):
			grid[yy * W + xx] = m

func _fill_poly(pts: Array, m: int) -> void:
	var min_y := H
	var max_y := 0
	for p in pts:
		min_y = mini(min_y, int(p.y))
		max_y = maxi(max_y, int(p.y))
	for y in range(maxi(0, min_y), mini(H, max_y + 1)):
		var xs: Array[float] = []
		var j := pts.size() - 1
		for i in range(pts.size()):
			var pi: Vector2 = pts[i]
			var pj: Vector2 = pts[j]
			if (pi.y > y) != (pj.y > y):
				xs.append(pi.x + (float(y) - pi.y) * (pj.x - pi.x) / (pj.y - pi.y))
			j = i
		xs.sort()
		for k in range(0, xs.size() - 1, 2):
			for x in range(maxi(0, int(xs[k])), mini(W, int(xs[k + 1]) + 1)):
				grid[y * W + x] = m

func _fill_rock(cx: float, cy: float, r: float, replace_list: Array) -> void:
	var pad := int(r) + 5
	var seed := cx * 0.13 + cy * 0.07
	for y in range(maxi(0, int(cy) - pad), mini(H, int(cy) + pad + 1)):
		for x in range(maxi(0, int(cx) - pad), mini(W, int(cx) + pad + 1)):
			var dx := x - cx
			var dy := y - cy
			var ang := atan2(dy, dx)
			var lim := r * (0.9 + 0.14 * sin(ang * 3.0 + seed) + 0.08 * cos(ang * 5.0 - seed * 1.4))
			if dx * dx + dy * dy <= lim * lim and replace_list.has(grid[y * W + x]):
				grid[y * W + x] = ROCK

func _rebuild_texture(x0: int, y0: int, x1: int, y1: int) -> void:
	var bx0 := maxi(0, x0); var by0 := maxi(0, y0)
	var bx1 := mini(W - 1, x1); var by1 := mini(H - 1, y1)
	var top_rgb: Array = current_biome.get("top", [56, 184, 84])
	var soil_rgb: Array = current_biome.get("soil", [138, 88, 52])
	var rock_rgb: Array = current_biome.get("rock", [98, 108, 128])
	var haz_rgb: Array = current_biome.get("hazard", [248, 86, 26])
	for y in range(by0, by1 + 1):
		for x in range(bx0, bx1 + 1):
			var m := grid[y * W + x]
			if m == EMPTY:
				terrain_img.set_pixel(x, y, Color(0, 0, 0, 0))
				continue
			var up_empty := y > 0 and grid[(y - 1) * W + x] == EMPTY
			var up2_empty := y > 2 and grid[(y - 2) * W + x] == EMPTY
			var c: Color
			if m == DIRT:
				if up_empty or up2_empty:
					c = Color(float(top_rgb[0]) / 255.0, float(top_rgb[1]) / 255.0, float(top_rgb[2]) / 255.0)
				elif current_biome_key == "cyber" and (x % 14 == 0 or y % 14 == 0):
					c = Color(0.11, 0.45, 0.62)
				else:
					var st := sin(y * 0.22) * 0.05
					c = Color(float(soil_rgb[0]) / 255.0 + st, float(soil_rgb[1]) / 255.0 + st * 0.6, float(soil_rgb[2]) / 255.0 + st * 0.4)
			elif m == ROCK:
				var hi := 0.12 if up_empty else 0.0
				c = Color(float(rock_rgb[0]) / 255.0 + hi, float(rock_rgb[1]) / 255.0 + hi, float(rock_rgb[2]) / 255.0 + hi)
			elif m == STEEL:
				c = Color(0.28, 0.33, 0.40)
			elif m == STAIRS:
				c = Color(0.89, 0.63, 0.27)
			else:
				c = Color(float(haz_rgb[0]) / 255.0, float(haz_rgb[1]) / 255.0, float(haz_rgb[2]) / 255.0)
			terrain_img.set_pixel(x, y, c)
	terrain_tex.update(terrain_img)

func _draw() -> void:
	var sky_arr: Array = current_biome.get("sky", ["#1d4ed8", "#60a5fa", "#fef3c7", "#1e293b"])
	draw_rect(Rect2(0, 0, W, H * 0.5), Color.html(str(sky_arr[0])))
	draw_rect(Rect2(0, H * 0.5, W, H * 0.5), Color.html(str(sky_arr[3])))

	if absf(wind) > 0.05:
		for s in _wind_streaks:
			draw_line(Vector2(s.x, s.y), Vector2(s.x + signf(wind) * s.z * (0.4 + absf(wind)), s.y), Color(0.82, 0.94, 1.0, 0.26), 1.4)

	draw_texture(terrain_tex, Vector2.ZERO)

	for tid in range(2):
		var sp: Dictionary = spawns[tid]
		var col := Color(0.18, 0.83, 0.75) if tid == 0 else Color(0.98, 0.57, 0.24)
		draw_rect(Rect2(float(sp.x) - 10, float(sp.y) - 15, 20, 20), Color(0.06, 0.09, 0.16), true)
		draw_rect(Rect2(float(sp.x) - 10, float(sp.y) - 15, 20, 20), col, false, 2.0)
		var gl: Dictionary = goals[tid]
		draw_circle(Vector2(float(gl.x), float(gl.y)), 13.0, Color(col.r, col.g, col.b, 0.3))
		draw_arc(Vector2(float(gl.x), float(gl.y)), 11.0, 0, TAU, 24, col, 2.2)

	for z in zones:
		draw_circle(Vector2(float(z[0]), float(z[1])), float(z[2]), Color(0.22, 0.74, 0.97, 0.18))
	for h in hazards:
		var hc := Color(0.37, 0.92, 0.83) if int(h[0]) == 0 else Color(0.65, 0.55, 0.98)
		draw_circle(Vector2(float(h[2]), float(h[3]) - 2.0), 5.0, hc)

	for c in critters:
		var tid := int(c[1])
		var pos := Vector2(float(c[2]), float(c[3]) - 5.0)
		var col := Color(0.08, 0.72, 0.65) if tid == 0 else Color(0.98, 0.45, 0.09)
		if int(c[6]) == 1 and int(c[5]) == 1:
			draw_arc(pos + Vector2(0, -10), 7.5, PI, TAU, 12, Color(0.3, 0.9, 0.5), 3.0)
		draw_circle(pos, 4.8, col)
		draw_circle(pos + Vector2(float(c[4]) * 1.8, -0.5), 1.1, Color(0.06, 0.09, 0.16))
		if int(c[8]) > 0:
			draw_rect(Rect2(pos.x - 6, pos.y - 6, 12, 12), Color(0.49, 0.83, 0.99, 0.5), true)
		if int(c[7]) > 0:
			draw_circle(pos + Vector2(0, -11), 5.5, Color(0.98, 0.8, 0.08))

	for p in projectiles:
		draw_circle(Vector2(float(p[1]), float(p[2])), 4.8, Color(0.06, 0.09, 0.16))
		draw_arc(Vector2(float(p[1]), float(p[2])), 4.8, 0, TAU, 14, Color(0.99, 0.94, 0.54), 1.8)

	if aim_mode == "dig":
		draw_line(aim_origin, aim_origin + Vector2(cos(aim_angle), sin(aim_angle)) * 30.0, Color(0.99, 0.94, 0.54), 2.6)
	elif aim_mode == "mortar":
		var sx := aim_origin.x
		var sy := aim_origin.y
		var svx := aim_vel.x
		var svy := aim_vel.y
		for step in range(32):
			svy += 0.19
			svx += wind * 0.068
			sx += svx
			sy += svy
			if step % 2 == 0:
				draw_circle(Vector2(sx, sy), 2.2, Color(0.99, 0.94, 0.54, 1.0 - float(step) / 34.0))
