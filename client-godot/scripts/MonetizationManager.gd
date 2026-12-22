extends Node
class_name MonetizationManager

## Handles AdMob Interstitials (between matches) + "Remove Ads & 16 Pro Maps" Non-Consumable IAP
## Product ID for Google Play Console & App Store Connect: "burrow_brawl_pro_pack" ($3.99)

signal pro_status_changed(is_pro: bool)
signal purchase_failed(reason: String)

const PRO_SKU := "burrow_brawl_pro_pack"
const SAVE_PATH := "user://pro_entitlement.cfg"

var is_pro: bool = false
var matches_since_ad: int = 0

var _android_billing = null
var _ios_store = null
var _admob = null

func _ready() -> void:
	_load_entitlement()
	_init_store_plugins()

func _load_entitlement() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(SAVE_PATH) == OK:
		is_pro = bool(cfg.get_value("pro", "unlocked", false))

func _save_entitlement() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("pro", "unlocked", is_pro)
	cfg.save(SAVE_PATH)

func _init_store_plugins() -> void:
	# Android: GodotGooglePlayBilling plugin (enable in Android Export Preset)
	if Engine.has_singleton("GodotGooglePlayBilling"):
		_android_billing = Engine.get_singleton("GodotGooglePlayBilling")
		_android_billing.purchases_updated.connect(_on_android_purchases)
		_android_billing.startConnection()
	# iOS: Godot InAppStore plugin (enable in iOS Export Preset)
	if Engine.has_singleton("InAppStore"):
		_ios_store = Engine.get_singleton("InAppStore")
	# AdMob plugin (optional; interstitials auto-skipped when is_pro == true)
	if Engine.has_singleton("PoingGodotAdMob"):
		_admob = Engine.get_singleton("PoingGodotAdMob")

func can_play_map(map_def: Dictionary) -> bool:
	return is_pro or not bool(map_def.get("premium", false))

func purchase_pro() -> void:
	if _android_billing != null:
		_android_billing.purchase(PRO_SKU)
	elif _ios_store != null:
		_ios_store.purchase({ "product_id": PRO_SKU })
	else:
		# Desktop/Editor sandbox preview unlock
		_grant_pro()

func restore_purchases() -> void:
	if _android_billing != null:
		_android_billing.queryPurchases("inapp")
	elif _ios_store != null:
		_ios_store.restore_purchases()
	else:
		emit_signal("pro_status_changed", is_pro)

func on_match_completed() -> void:
	if is_pro:
		return
	matches_since_ad += 1
	# Show interstitial after every 2nd match (never after match #1!)
	if matches_since_ad >= 2:
		matches_since_ad = 0
		if _admob != null and _admob.has_method("show_interstitial"):
			_admob.show_interstitial()

func _on_android_purchases(purchases: Array) -> void:
	for p in purchases:
		if str(p.get("sku", "")) == PRO_SKU and int(p.get("purchase_state", 0)) == 1:
			_grant_pro()

func _grant_pro() -> void:
	is_pro = true
	_save_entitlement()
	emit_signal("pro_status_changed", true)
