extends Control

## Burrow Brawl — Godot 4 Full-Screen Landscape Mobile Controller (Android & iOS)
## Global 1v1 Quick Match, Invite Friend Room Codes, Play Again Rematch, 22 Maps (16 Pro), & AdMob/IAP hooks.

const TOOL_LABELS := {
	"dig": "DIG", "stairs": "STAIR", "bomb": "BOMB",
	"mortar": "MORTAR", "mine": "MINE", "freeze": "FREEZE",
	"spring": "SPRING", "blocker": "BLOCK", "parachute": "CHUTE"
}

var net: NetworkClient
var arena: ArenaRenderer
var monetization: MonetizationManager

var my_team: int = 0
var selected_map_id: int = 0
var in_match: bool = false
var selected_slot: int = 0
var my_tools: Array = []

var dragging: bool = false
var anchor_critter_id: int = -1
var anchor_pos := Vector2.ZERO
var drag_angle: float = 0.0
var mortar_vel := Vector2.ZERO

var score_label: Label
var wind_label: Label
var status_label: Label
var lobby_panel: PanelContainer
var map_option: OptionButton
var pro_btn: Button
var rematch_btn: Button
var code_edit: LineEdit
var url_edit: LineEdit
var dock_buttons: Array[Button] = []

func _ready() -> void:
	monetization = MonetizationManager.new()
	add_child(monetization)
	monetization.pro_status_changed.connect(func(_p): _refresh_map_options(); _set_status("PRO Active! Ads removed & all 22 maps unlocked!"))

	net = NetworkClient.new()
	add_child(net)
	net.connected_to_server.connect(func(): _set_status("Connected! Play Anyone, Invite Friend, or Solo AI."))
	net.disconnected_from_server.connect(func(): _set_status("Disconnected — check server URL"))
	net.room_created.connect(func(code, _tid, _mid): _set_status("Friend Room %s created! Share code with Player 2." % code))
	net.waiting_quick_match.connect(func(): _set_status("Matching you with a player worldwide..."))
	net.match_started.connect(_on_match_started)
	net.state_received.connect(_on_state)
	net.rematch_status.connect(func(r, t, _by): _set_status("Play Again ready (%d/%d)..." % [r, t]))
	net.match_ended.connect(_on_match_ended)
	net.paywall_required.connect(func(_id, mname, price): _set_status("\"%s\" requires Pro Pack (%s) — tap Unlock Pro!" % [mname, price]))
	net.server_error.connect(func(m): _set_status("Error: " + m))

	arena = ArenaRenderer.new()
	add_child(arena)

	_build_ui()
	_refresh_map_options()
	net.connect_server()

func _build_ui() -> void:
	var top_bar := HBoxContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_top = 4; top_bar.offset_left = 10; top_bar.offset_right = -10; top_bar.offset_bottom = 30
	add_child(top_bar)

	score_label = Label.new()
	score_label.text = "P1 0/100 | 03:00 | P2 0/100"
	score_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_bar.add_child(score_label)

	wind_label = Label.new()
	wind_label.text = "WIND CALM"
	top_bar.add_child(wind_label)

	var dock := HBoxContainer.new()
	dock.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	dock.offset_top = -42; dock.offset_bottom = -6; dock.offset_left = 36; dock.offset_right = -36
	add_child(dock)

	for i in range(5):
		var b := Button.new()
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.text = "TOOL %d x5" % (i + 1)
		var slot_idx := i
		b.pressed.connect(func(): selected_slot = slot_idx; _refresh_dock())
		dock.add_child(b)
		dock_buttons.append(b)

	lobby_panel = PanelContainer.new()
	lobby_panel.set_anchors_preset(Control.PRESET_CENTER)
	lobby_panel.offset_left = -200; lobby_panel.offset_right = 200
	lobby_panel.offset_top = -148; lobby_panel.offset_bottom = 148
	add_child(lobby_panel)

	var vbox := VBoxContainer.new()
	lobby_panel.add_child(vbox)

	var title := Label.new()
	title.text = "BURROW BRAWL (22 Maps)"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vbox.add_child(title)

	url_edit = LineEdit.new()
	url_edit.text = net.server_url
	vbox.add_child(url_edit)

	map_option = OptionButton.new()
	map_option.item_selected.connect(_on_map_selected)
	vbox.add_child(map_option)

	var quick_btn := Button.new()
	quick_btn.text = "Play Anyone (Quick Match)"
	quick_btn.pressed.connect(func(): _ensure_url(); net.quick_match(selected_map_id, monetization.is_pro))
	vbox.add_child(quick_btn)

	var create_btn := Button.new()
	create_btn.text = "Invite Friend (Create Room)"
	create_btn.pressed.connect(func(): _ensure_url(); net.create_room(selected_map_id, monetization.is_pro))
	vbox.add_child(create_btn)

	var join_row := HBoxContainer.new()
	vbox.add_child(join_row)
	code_edit = LineEdit.new()
	code_edit.placeholder_text = "CODE"
	code_edit.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	join_row.add_child(code_edit)
	var join_btn := Button.new()
	join_btn.text = "Join"
	join_btn.pressed.connect(func(): _ensure_url(); net.join_room(code_edit.text))
	join_row.add_child(join_btn)

	var solo_btn := Button.new()
	solo_btn.text = "Solo Practice vs AI"
	solo_btn.pressed.connect(func(): _ensure_url(); net.solo_ai(selected_map_id, monetization.is_pro))
	vbox.add_child(solo_btn)

	rematch_btn = Button.new()
	rematch_btn.text = "Play Again (Swap Sides)"
	rematch_btn.visible = false
	rematch_btn.pressed.connect(func(): net.request_rematch())
	vbox.add_child(rematch_btn)

	pro_btn = Button.new()
	pro_btn.text = "Remove Ads + 16 Pro Maps ($3.99)"
	pro_btn.pressed.connect(func(): monetization.purchase_pro())
	vbox.add_child(pro_btn)

	status_label = Label.new()
	status_label.text = "Connecting..."
	status_label.autowrap_mode = TextServer.AUTOWRAP_WORD
	status_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vbox.add_child(status_label)

func _refresh_map_options() -> void:
	map_option.clear()
	for m in arena.map_catalog:
		var locked := bool(m.get("premium", false)) and not monetization.is_pro
		var tag := " [LOCKED PRO]" if locked else (" [PRO]" if bool(m.get("premium", false)) else " [FREE]")
		map_option.add_item("%d. %s%s" % [int(m.id) + 1, str(m.name), tag], int(m.id))
	pro_btn.text = "PRO UNLOCKED (Ad-Free + 22 Maps)" if monetization.is_pro else "Remove Ads + 16 Pro Maps ($3.99)"

func _on_map_selected(idx: int) -> void:
	if idx < 0 or idx >= arena.map_catalog.size():
		return
	var m: Dictionary = arena.map_catalog[idx]
	if not monetization.can_play_map(m):
		_set_status("\"%s\" is a Pro Map! Unlock all 16 Pro Maps + Remove Ads for $3.99." % str(m.name))
		map_option.select(selected_map_id)
		return
	selected_map_id = int(m.id)
	arena.load_map(selected_map_id)

func _ensure_url() -> void:
	if url_edit.text.strip_edges() != net.server_url:
		net.connect_server(url_edit.text.strip_edges())

func _set_status(txt: String) -> void:
	status_label.text = txt

func _on_match_started(msg: Dictionary) -> void:
	in_match = true
	my_team = int(msg.get("teamId", 0))
	my_tools = msg.get("myTools", [])
	arena.my_team = my_team
	arena.wind = float(msg.get("wind", 0.0))
	arena.load_map(int(msg.get("mapId", 0)))
	lobby_panel.visible = false
	rematch_btn.visible = false
	_refresh_dock()

func _on_state(msg: Dictionary) -> void:
	arena.wind = float(msg.get("wind", 0.0))
	arena.critters = msg.get("critters", [])
	arena.projectiles = msg.get("projectiles", [])
	arena.hazards = msg.get("hazards", [])
	arena.zones = msg.get("zones", [])
	my_tools = msg.get("myTools", my_tools)
	for op in msg.get("terrainOps", []):
		arena.apply_terrain_op(op)
	var t_arr: Array = msg.get("teams", [])
	if t_arr.size() >= 2:
		var secs := int(ceil(float(msg.get("remainingTicks", 0)) / 30.0))
		score_label.text = "P1 %d/100 | %02d:%02d | P2 %d/100" % [int(t_arr[0].exited), secs / 60, secs % 60, int(t_arr[1].exited)]
	var ws := int(round(absf(arena.wind) * 20.0))
	wind_label.text = "CALM" if ws <= 1 else (("WIND >>%d" % ws) if arena.wind > 0 else ("WIND <<%d" % ws))
	_refresh_dock()

func _on_match_ended(msg: Dictionary) -> void:
	in_match = false
	monetization.on_match_completed()
	var w := int(msg.get("winner", -1))
	var res := "DRAW!" if w == -1 else ("VICTORY!" if w == my_team else "DEFEAT!")
	_set_status("%s (%s)" % [res, str(msg.get("reason", ""))])
	rematch_btn.visible = true
	lobby_panel.visible = true

func _refresh_dock() -> void:
	for i in range(mini(5, my_tools.size())):
		var t: Dictionary = my_tools[i]
		var tid := str(t.get("id", ""))
		var prefix := "*" if bool(t.get("secret", false)) else ""
		var sel := "[%s]" if i == selected_slot else "%s"
		dock_buttons[i].text = (sel % (prefix + TOOL_LABELS.get(tid, tid.to_upper()))) + "\nx%d" % int(t.get("count", 0))

func _find_nearest_critter(pos: Vector2, max_d: float = 34.0) -> Array:
	var best: Array = []
	var best_d2 := max_d * max_d
	for c in arena.critters:
		if int(c[1]) != my_team: continue
		var d2 := pos.distance_squared_to(Vector2(float(c[2]), float(c[3]) - 5.0))
		if d2 < best_d2:
			best_d2 = d2
			best = c
	return best

func _input(event: InputEvent) -> void:
	if not in_match or selected_slot >= my_tools.size():
		return
	var slot: Dictionary = my_tools[selected_slot]
	if int(slot.get("count", 0)) <= 0:
		return
	var tid := str(slot.get("id", ""))

	if event is InputEventScreenTouch:
		var pos: Vector2 = event.position
		if pos.y > 320.0 or pos.y < 30.0: return
		if event.pressed:
			if tid == "dig":
				var c := _find_nearest_critter(pos, 34.0)
				if c.size() > 0:
					dragging = true; anchor_critter_id = int(c[0])
					anchor_pos = Vector2(float(c[2]), float(c[3]) - 4.0)
					drag_angle = PI * 0.5; arena.aim_mode = "dig"; arena.aim_origin = anchor_pos; arena.aim_angle = drag_angle
			elif tid == "mortar":
				var c := _find_nearest_critter(pos, 56.0)
				dragging = true; anchor_critter_id = int(c[0]) if c.size() > 0 else -1
				anchor_pos = Vector2(float(c[2]), float(c[3]) - 6.0) if c.size() > 0 else Vector2(float(arena.spawns[my_team].x), float(arena.spawns[my_team].y))
				_update_mortar(pos); arena.aim_mode = "mortar"; arena.aim_origin = anchor_pos
			elif tid == "mine" or tid == "spring" or tid == "freeze":
				net.use_tool(selected_slot, { "x": pos.x, "y": pos.y })
			else:
				var c := _find_nearest_critter(pos, 34.0)
				if c.size() > 0: net.use_tool(selected_slot, { "critterId": int(c[0]) })
		elif dragging:
			if tid == "dig": net.use_tool(selected_slot, { "critterId": anchor_critter_id, "angle": drag_angle })
			elif tid == "mortar": _update_mortar(pos); net.use_tool(selected_slot, { "critterId": anchor_critter_id, "vx": mortar_vel.x, "vy": mortar_vel.y })
			dragging = false; arena.aim_mode = ""
	elif event is InputEventScreenDrag and dragging:
		var pos: Vector2 = event.position
		if tid == "dig":
			var d := pos - anchor_pos
			if d.length() > 4.0: drag_angle = atan2(d.y, d.x); arena.aim_angle = drag_angle
		elif tid == "mortar":
			_update_mortar(pos)

func _update_mortar(pos: Vector2) -> void:
	var d := pos - anchor_pos
	var dist := maxf(1.0, d.length())
	mortar_vel = (d / dist) * clampf(dist * 0.056, 2.4, 10.5)
	arena.aim_vel = mortar_vel
