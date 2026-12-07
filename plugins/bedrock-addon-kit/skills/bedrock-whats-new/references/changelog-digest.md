# Creator-relevant changes by release

Curated from the official changelogs on feedback.minecraft.net (links in `current-versions.md`). Newest first. Each entry keeps only what changes how add-ons are built: new stable APIs and components, things that left experiments, and stricter parsing that can break existing files. The refresh routine appends new releases here.

Last curated: 2026-12-07 (through stable 26.63 and Preview 27.0.20).

## 27.0 (in Preview since 2026-12-02; latest Preview 27.0.20)

Preview moved from 26.70.26 to 27.0.20 before 26.70 reached stable, so 26.70 should ship stable first, with 27.0 the release after it. Script API: `@minecraft/server` 2.13.0 released in Preview (npm `rc` 2.13.0-rc.1.27.0-preview.20) and 2.14.0-beta added; `server-ui` 2.5.0 released and 2.6.0-beta added.
- **Script API 2.13.0:** `BlockEntityStorageComponent`, `BlockEntityStorageInfo` and `ItemBlockEntityStorageComponent` leave beta; `world.afterEvents.portalActivate` (`player`, `dimension`, `location`; `portalType` stays beta); `PlayerDimensionChangeAfterEvent.source` and `PlayerDimensionChangeSource`; `Entity.getItemInHandSlot`, `setItemInHandSlot`, `isHoldingItem` and the `HandSlot` enum (`Mainhand`, `Offhand`). `server-ui` 2.5.0 releases `CustomFormOptions.topCloseButtonVisibility`.
- **No longer need Upcoming Creator Features:** `minecraft:block_entity` `entity_storage`, and the `carry_over_block_entity_data` loot function with `dynamic_properties` and `entity_storage`.
- **Can break packs:** script modules declaring `script_eval` need explicit host approval before they run (on Bedrock Dedicated Server, `"allow_eval": true` in `config/<module-uuid>/permissions.json` or `config/default/permissions.json`); `onPlayerInteract` and `beforeOnPlayerPlace` only fire from block permutations that list the custom component. `PlayerSwingStartAfterEvent.heldItemStack` reports the swinging hand's item.
- **`minecraft:behavior.summon_entity`:** `sphere` shape, `shape_y_offset`, `random_offset`, `randomize_rotation`, `snap_to_ground_reach` (required with `sphere` or `shape_y_offset`), `on_step_start`, `spawn_particle`, `require_target_to_start` / `require_target_to_continue`, `look_at_target`, `facing`. **At format 1.27.0** steps without `base_delay` summon on the same tick, and choice `weight` defaults to 1 and must be a whole number from 1 to 10000000.
- Look goals (`look_at_target`, `look_at_player`, `look_at_entity`, `look_at_trading_player`, `random_look_around`, `random_look_around_and_sit`) gain `turn_speed_vertical` / `turn_speed_horizontal`.
- Entity `minecraft:projectile` at format 1.26.70+: `lifetime` (min/max seconds) and `on_expire` (`spawn_aoe_cloud`, `spawn_chance`). New `minecraft:immovable` component. New filter `is_owned_by_self`. `minecraft:rideable` seat `rotate_rider_by` / `lock_rider_rotation` work again at format 1.26.60+.
- Beta entity format only: `minecraft:on_collision` (runs an event when collision boxes touch; `triggers` with `event`, `filters`, `target`, `collides_with`, `trigger_mode` `once_per_contact` or `continuous`; needs `minecraft:is_collidable`) and `minecraft:deals_no_collision_damage` (stops `fly_into_wall` damage). Entity event response `spawn_group` is listed but still under development.
- **Particles at format 1.27.0** validate curves: `linear` 1 to 100 nodes, `bezier` exactly 4, `catmull_rom` 4 to 100; names can't be empty; bezier chains use a `nodes` array. `particle_lifetime_events` now fire in timeline order.
- Molang: hand slot queries accept `'slot.weapon.mainhand'` / `'slot.weapon.offhand'`, equipment slot queries accept `'main_hand'` / `'off_hand'` (so `query.cooldown_time_remaining('main_hand')` now reads the held item, not a category named main_hand). `MolangVariableMap` accepts `v.` prefixes and uppercase names. Block culling with `cull_against_full_and_opaque: false` is fixed.
- Experimental: `alternatives` loot pool entry and optional `minecraft:` prefixes on entry types (Upcoming Creator Features, loot table format 1.27.0) with beta `LootAlternativesEntry`; block `minecraft:flammable` `infinite_burning` (Upcoming Creator Features) and beta `BlockFlammableComponent`; `climbable` `speed_modifier` (to be removed again); voxel-shape collision boxes fall back to a full cube when out of bounds and transformed boxes are clamped; beta `handSlot` on item, interact, place and swing events, `Entity.getHitboxes()`, `world.afterEvents.chunkLoad` / `chunkUnload`, namespace filters on `ItemFilter`, `SoundDefinitionFilter`, `EntityEventOptions`, `BlockEventOptions`, `PortalType`, `debug-utilities` profiler API; more Off-hand Parity fixes.

## 26.70 (in Preview 2026-10-13 to 2026-12-01; last Preview 26.70.26; not yet stable)

Script API: `@minecraft/server` 2.12.0 released in Preview (stable when 26.70 ships); 2.13.0-beta added. Stable is 2.11.0 since 26.60 shipped on 2026-10-23.
- **Points of interest leave experiments:** POI types with hierarchical tags in behavior packs and `/locate poi`. POI definitions follow behavior pack stacking order.
- New block component `minecraft:jukebox_playlist_source` (a container above a jukebox feeds it music discs; needs a compatible single container). New entity component `minecraft:can_stand_on_brittle_ice: {}`.
- `Container.setItem` and `ContainerSlot.setItem` clamp stack sizes to the item's max stack size. Script strings keep embedded NUL characters. Exceptions inside event callbacks carry more context.
- Vanilla block states: the upper half of a door now reports the real `open_bit`; repeaters expose `locked`, scaffolding exposes `bottom`, and both trigger neighbor updates in worlds with base game version 1.26.60+.
- Block permutations can now override `destruction_particles` and `precipitation_interactions`. `minecraft:transformation` with `preserve_equipment` keeps empty slots. `damage_absorption` items absorb damage when Unbreaking skips durability loss.
- Packs: system packs can no longer be overridden by development packs with the same identity; Marketplace downloads no longer delete development packs with matching UUIDs; malformed JSON UI (unknown controls, bad anchors, binding loops) is reported in the content log. Structure blocks get a Keep Structure Void option.
- 26.70.21: `@minecraft/server-ui` 2.4.0 released (`CustomForm.multiButtonRow`, `ButtonData`, `MultiButtonRowOptions`, `MessageBoxOptions.showHorizontalButtons`); 2.5.0-beta added. Block POI APIs and primitive shape `hiddenFrom` / `defaultVisibleToAll` released to 2.12.0. `BlockSearchOptions` replaces `BlockRaycastOptions` for `getBlockAbove` / `getBlockBelow` (old objects still work); raycast `maxDistance` outside 32-bit range throws; `InputMode.GamePadAndMouse`; item-hopper pickup events fire correctly.
- **Renames in 26.70.21 that can break packs once 26.70 ships:** block `minecraft:destructible_by_mining` `seconds_to_destroy` is now `base_time_to_destroy` (the notes don't say whether older format versions keep the old name), and item component `minecraft:block_actor_dynamic_properties` is now `minecraft:block_dynamic_properties`; `ItemBlockDynamicPropertiesComponent` and `ItemBlockEntityStorageComponent` no longer work on vanilla items.
- Projectiles at entity format 1.26.70+: `on_hit.impact_damage.scale_damage_with_difficulty` (default true; earlier formats keep difficulty scaling off).
- Mojang's built-in "Music Features Add-On" (Disc Press, blank and track discs, Pocket Jukebox) ships in Preview as a free pack you add to a world.
- 26.70.22: **`collision_box` boxes change at format 1.26.70:** `min`/`max` become the standard form with no experiment (up to 32 boxes, empty values rejected), `origin`/`size` are deprecated, and `min`/`max` no longer load at format 1.26.60. Keep `origin`/`size` arrays for stable 26.60 packs.
- 26.70.22: `minecraft:teleport` gains `target_teleport_distance`, `target_teleport_offset`, `on_teleport_sound`, `can_teleport_into_liquid`; `minecraft:trail` has a new schema at format 1.26.70 (`block_type`, `shape` corners/square/circle, `extent`, `offset`, `placement_filter`, `placement_checks`, `placement_conditions`, `place_only_on_block_position_change`); `transformation_sound` follows entity sound mappings; `behavior.move_to_land` only targets reachable land. `BlockMapColorComponent` works on any block; primitive and debug text ignore the "In Game Player Names" option; a "Close Creator Screens" keybinding force-closes DDUI screens. New item tag `minecraft:sulfur_cube_archetype_cold`. Entity event response `place_feature` is internal only.
- **26.70.23 graduations:** `minecraft:block_entity` `container` (format 1.26.20+, `slot_count` 1 to 54, `title`, `show_ui_on_interaction`; custom containers get `BlockInventoryComponent` with no experiment), `minecraft:neighbor_change`, `minecraft:vibration_properties` (`dampen_vibrations`, `occlude_vibrations`) and `minecraft:enchantment_power_transmitter` (format 1.26.60+). Script API 2.12.0 adds named ticks (`scheduleNamedTick`, `hasScheduledNamedTick`, `removeScheduledNamedTicks`, `getScheduledNamedTickCount`, `getAllScheduledNamedTicks`, `BlockComponentNamedTickEvent`), `BlockComponentNeighborChangedAfterEvent` / `NeighborChange` and `BlockVibrationPropertiesComponent`.
- 26.70.23: projectile `on_hit.impact_damage.death_message_override` (entity format 1.26.70+, `%1$s` victim, `%2$s` owner); Mojang asks creators not to modify the data-driven container UI (`ui/data_driven_container_screen.json`, `data_driven_container` namespace), which has no compatibility guarantee; dedicated server PackOptimizer takes an output mode (`brpak`, `brarchive`, `unpacked`). Experimental: `collision_box` can name a voxel shape (`minecraft:unit_cube`, `minecraft:empty` or a custom shape) at format 1.26.70 with the Voxel Shapes experiment.
- 26.70.24: script 2.12.0 also gains `playerCursorItemGrab` / `playerCursorItemRelease`, `playerCraftRecipe`, `BlockRecipeCraftingComponent`, `BlockRecipeProcessingComponent`, `RecipeCraftingContext`, `InvalidRecipeError`. Timer flag goals get `trigger_on_end_when_interrupted`. New Invisible Armor world setting and `invisibleArmor` game rule. Packs with an explicit `@minecraft/common` or `server-graphics` dependency now load on Realms and dedicated servers.
- **Changes at format 1.26.70 (26.70.24):** item `minecraft:projectile` `minimum_critical_power` defaults to `-1` (no critical hits) instead of `0`; tridents no longer set `variable.is_brandishing_spear` for non-player mobs other than drowned, and the trident throw pose reads the holder's `variable.is_brandishing_spear`, which the holder's client entity must declare `public`.
- Experimental in 26.70.24: `VirtualContainer` (chest-style screens with no block), block `minecraft:climbable` (beta format, Upcoming Creator Features), shulker boxes in `ItemInventoryComponent`, entity-attached `playSound`.
- 26.70.26: new **Off-hand Parity** experiment (hold, use and place any item or block from the off hand, swap key F). No technical or script changes in this build.
- `minecraft:crevasse_feature` appears in the notes but is internal only; creators can't use it.
- Experimental (beta API or Upcoming Creator Features): `Entity.startPassengerOfBlock` / `stopPassengerOfBlock` / `isPassengerOfBlock` with Standing, Riding or Laying poses and `query.is_laying`; `ItemBlockEntityStorageComponent`; `carry_over_block_entity_data` `entity_storage`; `block_entity.container.show_ui_on_interaction`; entity `minecraft:time_marker_sensor`; `playMusic` returns a `SoundInstance`; `CustomFormOptions.topCloseButtonVisible`; `usePreciseRaycast` (26.70.21); experimental entity filters `speed`, `horizontal_speed`, `vertical_speed` (26.70.21); GameTest `runset` takes multiple tags and `withoutTags`, and `rotationSteps` must now be named; `BlockItemFrameComponent` with `getRotation`/`setRotation` (26.70.22); namespace filters on biome, block and entity queries, `portalActivate`, `PlayerDimensionChangeAfterEvent.source`, `ItemCustomComponent.onReleaseUse`, entity storage `remove`/`totalSize`, beta-format entity components `entity_rotation_always_follows_head` and `spherical_look_control` (26.70.23). **Breaking for beta users:** `removeScheduledNamedTick` renamed to `removeScheduledNamedTicks` and the named-tick event's `isName` split into `name` and `isMine()`.
- Gameplay (Drop 4 toggle): brittle ice, crevasses in Ice Caves, jukebox playlists, new sound events `convert_to_frostbite` / `convert_to_zombie`. New "Nether Spawning Rebalancing" experiment.

## 26.60 (stable 2026-10-23; hotfixes 26.62 on 2026-11-05 and 26.63 on 2026-11-11, no creator changes)

Script API: `@minecraft/server` 2.11.0 and `@minecraft/server-ui` 2.3.0 become stable; 2.12.0-beta / 2.4.0-beta added.
- Also in the release notes (2026-10-23): `SoundInstance.setVolume` and `fade` multiply the sound definition's volume instead of replacing it; multiselect pack settings take an optional `selection_text`; tree `mega_trunk.trunk_width` accepts int ranges; ore features no longer skip replacement rules when `may_replace` is omitted; custom dimension `minecraft:clouds` accepts heights from -512 to 512; version 2 `.mcstructure` files can be zlib-compressed (exported structures now are); bitmap fonts can set `ascii_character_height` / `ascii_character_y_offset`. `minecraft:timer` `time` takes a min/max object from format 1.26.50.
- **World clocks leave experiments**: `StartupEvent.worldClockRegistry.registerClock`, `World.getClock`, `WorldClock` (time, isPaused, set, skipTo, rewindTo, add/removeTimeMarker), `TimeMarker`, clock after-events and `worldClockOnRestart` before-event. Commands `/time of <clock> ...`, `/time pause|resume|query time`, `/time set <TimeMarker> next|previous|stay` no longer need the Creator World Clocks experiment (26.60.29).
- Sound control: `SoundInstance.setVolume/setPitch/fade/seekTo/pause/resume`, `loopCount` on Player/WorldSoundOptions (`-1` loops until the last handle is dropped), `WorldSoundOptions.isBroadcast`; server sound definitions released at format 1.26.60.
- `Dimension.spawnXp`, `TextPrimitive.lineGapHeight`, `EntityIsTamedComponent.tamedToPlayer` / `tamedToPlayerId`.
- DDUI (server-ui 2.3.0): `tooltip` on dropdown/slider/textField/text/toggle options; button icons via `ButtonOptions.imageDetails`, `MessageBox.button1WithOptions`/`button2WithOptions`.
- Rideables: new `dismount_mode: "look_direction"`.
- Loot tables at format 1.26.60 keep applying functions after a count reaches 0.
- Trail component: `replaceable_blocks`, `radius`, `force_replace_matched_blocks`.
- Item sound fields (`durability_sensor.sound_event`, `swing_sounds.*`, `use_modifiers.start_sound`) accept any sound_definitions event at format 1.26.50+, no experiment.
- Geometry: boolean bone visibility restored. Development packs now take precedence over other copies with an equal or older version.
- JSON documents capped at 128 MB; invalid JSON UI expressions now raise content errors.
- **Stricter at format 1.26.60 (file fails to load if wrong):** `movement.basic/sway/skip/generic/amphibious/fly/hover/dolphin/glide`, `movement.jump` (`jump_delay` float range), `behavior.tempt`, `float_tempt`, `panic`, `send_event`, `attack` (`damage` scalar or `{min,max}`, no arrays), `inventory`, `spell_effects`, `transformation` (`delay` object form, sound fields arrays), `healable` (`items` objects only, `effects` arrays), `buoyant` (`movement_type` none/waves/bobbing), `economy_trade_table`, `strength`, `teleport`, `rideable` (`seats` array only), `dash_action`, `rail_movement`, `scale_by_age`, `shareables` (`items` array only), `trail`, `annotation.break_door`. Blocks: `minecraft:collision_box` array only.
- Still experimental in 26.60: block containers (`block_entity.container`, `entity_storage`), points of interest and `/locate poi`, collision_box min/max form, several RenderDragon features.

## 26.50 "Wilderness Bound" (stable 2026-09-11; hotfixes 26.51, 26.52)

Script API: `@minecraft/server` 2.10.0 stable.
- New stable: `Dimension.cloneBlocks` + `CloneMode`; `BlockQueryOptions` for `Dimension.getBlocks`; `BlockVolumeBase.getClosest/getFarthest`; `Camera.addShake/stopShaking`; `entityTamed` before/after events; `entityStartSneaking/StopSneaking` after-events; `Player.fogSettings`; `BlockDynamicPropertiesComponent` and `ItemBlockDynamicPropertiesComponent` (block dynamic properties); `BlockInstrumentComponent`; `PrimitiveShapesManager.getShapes`; sound tracking (`SoundInstance.id/soundEventId/recipient/durationInfo`, `world.afterEvents.soundCompleted`, `world.soundDefinitionRegistry`, `Player.playSound` accepts a `SoundDefinition`); `DimensionTypes` includes custom dimensions.
- `@minecraft/server-graphics` 1.0.0 stable (needs server 2.3.0+).
- `@minecraft/server-ui` 2.2.0 stable: `CustomForm.image` + `ImageOptions`, `fixedFormatDigits` on sliders; DDUI works in split screen; hiding one CustomForm and showing another no longer returns UserBusy.
- `Entity.teleport` throws across dimensions while the entity has passengers.
- Custom dimensions can be defined in JSON with custom heights and `minecraft:default_biome`.
- `minecraft:block_entity` no longer needs an experiment from format 1.26.20; horizontal multi-blocks released at format 1.26.50; `minecraft:sound` block component out of experimental. Replacing a custom block that has a block entity with a different block creates a new block entity (its dynamic properties don't carry over).
- Vanilla fences, panes, iron bars, tripwire, chorus, fire and stairs expose connection/corner block states.
- Pack settings: new `multiselect` type, `query.is_pack_setting_selected`.
- Structure files v2 (smaller, faster). Loot conditions take `operator`.
- New entity components: `can_stand_on_powder_snow`, `block_movement_slowdown_immunity`, `freezing_immune`, `freezing_vulnerable`; `teleport` gains `teleports_on_projectile_hit`. `ambient_sound_interval` is now taken literally (no implicit water/air/baby event swaps). Projectiles: `multiple_targets` defaults false; owner immunity is spatial.
- `behavior.ranged_attack`: `attack_range` float range, `in_range_movement_mode` (hold_position / follow_target).
- Molang: `query.head_is_in_water`, `query.has_all_biome_tags`, `query.has_any_biome_tags`.
- Script debugger listens on loopback by default.
- **Stricter at format 1.26.50:** `anger_level`, `barter`, `boss`, `collision_box`, `damage_over_time`, `exhaustion_values`, `flocking`, `game_event_movement_tracking`, `grows_crop`, `home`, `trade_table`, `physics`, `interact` (`interactions`, `spawn_entities`, `play_sounds` arrays only), `projectile` (string `anchor`, `impact_damage.damage` `{min,max}`, `mob_effects.effects` array, chances 0-1), `tamemount`, `preferred_path`, `behavior.follow_mob`, `insomnia`, `instant_despawn`, `timer` (`time` `{min,max}`).
- Experimental in 26.50: world clocks (stable in 26.60), DDUI tooltips and button icons (stable in 26.60), block containers, POI, debugger live diagnostics, `chatSend` can edit `targets` (still beta).

## 26.40 (stable 2026-07-31)

- `@minecraft/server` 2.9.0: `Block.getParts`, `playerStartBreakingBlock` / `playerCancelBreakingBlock` after-events, `Dimension.calculateClosestBiomeFromSeed` (renamed from findClosestBiome), `LootItem.conditions`.
- `minecraft:multi_block` trait released (vertical; horizontal needed the experiment until 26.50). N-way rotation on geometry and `sixteen_way_rotation` no longer need the experiment. `minecraft:instrument_sound` released. New `minecraft:not_pickable_from_inside`.

## 26.30 (2026; from the official 1.26.30 creator video, not re-checked against its changelog)

- `@minecraft/server-ui` 2.1.0: **Data-Driven UI** (`CustomForm`, `MessageBox`, `ObservableBoolean/Number/String`) stable.
- **Custom dimensions** stable (`dimensionRegistry.registerCustomDimension`), with `world.tickingAreaManager` for preloading.
- Custom projectiles without `runtime_identifier`; `isolated_physics` defaults true for format 1.26.30+.
- Physics: `bounciness`, `air_drag_modifier`, `uses_uniform_air_drag`, `pushable_by_entity` presets; `minecraft:pushable` removed (use `pushable_by_entity` / `pushable_by_block`). Items need at least one component.
- `apply_knockback_rules` still in progress; avoid.

## 26.20 and 26.10 (from official creator videos)

- 26.20: `minecraft:on_equipment_changed`; `friction_modifier` fixed (`uses_legacy_friction` to opt out); `damage_sensor.deals_damage` is a string (`yes` / `no` / `no_but_entity_effects_apply`).
- 26.10: cancellable `world.beforeEvents.entityHurt`; `entityHeal` before/after; `entityItemPickup` before/after and `entityItemDrop` after; `world.tickingAreaManager`; `world.seed`, `containsBiomes`, `BiomeFilter`; camera spline animations (`CatmullRomSpline`, `camera.playAnimation`).

## Earlier milestones still relevant

- 1.21.100: custom slash commands stable (`customCommandRegistry`); 1.26 added `cheatsRequired` and the `origin` first callback argument.
- 1.21.90: custom components V2 (component ids as keys with params; the `minecraft:custom_components` list is rejected); `leashable_to`.
- 1.21.50: entity events can `play_sound` and `emit_particle`.
- Script API 2.0: `system.beforeEvents.startup` replaces `worldInitialize`; `runCommandAsync` removed; `isValid` is a property; new `applyKnockback` signature.
- 1.21.120: Windows moved to the GDK build; packs live under `%APPDATA%\Minecraft Bedrock\Users\Shared\games\com.mojang`.

## Announced but not shipped (as of 2026-10-06)

From Mojang's creator talks (unverified until they appear in a changelog): entity-block links (bee/hive style), AI transition improvements, entity lights, audio instancing, more custom-dimension features, block entities with inventories (experimental now). No client-side scripting is planned in the short or medium term.
