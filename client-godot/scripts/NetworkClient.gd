extends Node
class_name NetworkClient

## Authoritative WebSocket client for Burrow Brawl (matches shared/protocol.json)

signal connected_to_server
signal disconnected_from_server
signal room_created(code: String, team_id: int, map_id: int)
signal waiting_quick_match
signal match_started(payload: Dictionary)
signal state_received(payload: Dictionary)
signal rematch_status(ready: int, total: int, requested_by: int)
signal match_ended(payload: Dictionary)
signal paywall_required(map_id: int, map_name: String, price: String)
signal server_error(message: String)

@export var server_url: String = "wss://burrow-brawl.fly.dev"

var _ws := WebSocketPeer.new()
var _was_open := false

func connect_server(url: String = "") -> void:
	if url != "":
		server_url = url
	_was_open = false
	var err := _ws.connect_to_url(server_url)
	if err != OK:
		emit_signal("server_error", "Could not connect to %s (err %d)" % [server_url, err])

func _process(_delta: float) -> void:
	_ws.poll()
	var st := _ws.get_ready_state()
	if st == WebSocketPeer.STATE_OPEN:
		if not _was_open:
			_was_open = true
			emit_signal("connected_to_server")
		while _ws.get_available_packet_count() > 0:
			_handle_packet(_ws.get_packet().get_string_from_utf8())
	elif st == WebSocketPeer.STATE_CLOSED and _was_open:
		_was_open = false
		emit_signal("disconnected_from_server")

func _handle_packet(raw: String) -> void:
	var parsed = JSON.parse_string(raw)
	if typeof(parsed) != TYPE_DICTIONARY:
		return
	var msg: Dictionary = parsed
	match str(msg.get("type", "")):
		"room_created":
			emit_signal("room_created", str(msg.get("code", "")), int(msg.get("teamId", 0)), int(msg.get("mapId", 0)))
		"waiting_quick_match":
			emit_signal("waiting_quick_match")
		"match_start":
			emit_signal("match_started", msg)
		"state":
			emit_signal("state_received", msg)
		"rematch_status":
			emit_signal("rematch_status", int(msg.get("ready", 0)), int(msg.get("total", 2)), int(msg.get("requestedBy", -1)))
		"match_end":
			emit_signal("match_ended", msg)
		"paywall_required":
			emit_signal("paywall_required", int(msg.get("mapId", 0)), str(msg.get("mapName", "")), str(msg.get("price", "$3.99")))
		"error":
			emit_signal("server_error", str(msg.get("message", "Unknown server error")))

func send_json(data: Dictionary) -> void:
	if _ws.get_ready_state() == WebSocketPeer.STATE_OPEN:
		_ws.send_text(JSON.stringify(data))

func create_room(map_id: int = 0, is_pro: bool = false) -> void:
	send_json({ "type": "create_room", "mapId": map_id, "isPro": is_pro })

func join_room(code: String) -> void:
	send_json({ "type": "join_room", "code": code.strip_edges().to_upper() })

func quick_match(map_id: int = 0, is_pro: bool = false) -> void:
	send_json({ "type": "quick_match", "mapId": map_id, "isPro": is_pro })

func solo_ai(map_id: int = 0, is_pro: bool = false) -> void:
	send_json({ "type": "solo_ai", "mapId": map_id, "isPro": is_pro })

func use_tool(slot: int, params: Dictionary = {}) -> void:
	var payload := { "type": "use_tool", "slot": slot }
	for k in params.keys():
		payload[k] = params[k]
	send_json(payload)

func request_rematch() -> void:
	send_json({ "type": "rematch" })
