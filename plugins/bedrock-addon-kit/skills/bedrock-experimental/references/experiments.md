# Experiment toggles and what they unlock

Curated 2026-10-06 against official changelogs through Minecraft Preview 26.60.30, and updated weekly since (last: 2026-12-07, stable game 26.60, Preview 27.0.20). Toggle names are as they appear in world settings > Experiments. Exact wording and history: `../../bedrock-whats-new/references/experimental-changelog.md`. Script names: `../../bedrock-whats-new/references/preview-api.md`.

## Rules that apply to every toggle

- An experiment can't be turned off in a world once on. Always use a copy or a dedicated test world.
- Marketplace add-ons may not use experiments (Learn's cooperative add-on guidelines). Whether Realms accepts worlds with experiments is not confirmed by an official source; test before promising it. Shipped add-ons should have none.
- Experimental JSON and beta APIs can change or disappear in any weekly Preview. Re-test after each Preview build.
- Beta module versions are tied to one game build. A pack that requests `@minecraft/server` `2.14.0-beta` (Preview 27.0) won't load in 26.60 stable, where the beta is `2.12.0-beta`, or in 26.70 (`2.13.0-beta`). Pin the beta that matches the build you test on (`current-versions.md` lists it).
- Beta typings: `npm i -D @minecraft/server@beta @minecraft/server-ui@beta` in the project folder (official Mojang npm packages). Ask before installing anything on the user's computer.

## Beta APIs

Unlocks beta versions of the script modules. What's in beta now (as of `@minecraft/server` 2.14.0-beta and `server-ui` 2.6.0-beta, Preview 27.0.20; the stable 26.60 game has its own 2.12.0-beta):

- **Blocks:** named ticks (`Block.scheduleNamedTick`, `hasScheduledNamedTick`, `removeScheduledNamedTicks`, `getScheduledNamedTickCount`, `getAllScheduledNamedTicks`, the `onNamedTick` custom component event; up to 4 per block, names up to 31 characters; **released to stable 2.12.0 in Preview 26.70.23**, so stable when 26.70 ships). **26.70.20 broke this beta API:** `removeScheduledNamedTick` became `removeScheduledNamedTicks`, and the event's `isName` was split into a `name` string and an `isMine()` method; `onNeighborChanged` with `BlockComponentNeighborChangedAfterEvent.getChanges` (needs the `minecraft:neighbor_change` component for direction filtering; also released to 2.12.0 in 26.70.23, with `BlockVibrationPropertiesComponent`); `Block.canPlace`, `isSolid`, `getMapColor`, `trySetPermutation`; `BlockBoundingBoxUtils`.
- **Block storage and crafting:** `BlockEntityStorageComponent` (`store`, `transfer`, `release`, `getEntities`, `size`; up to 4 entities per block); `ItemBlockEntityStorageComponent` on item stacks (same methods, `release` takes a position; filled by the `carry_over_block_entity_data` loot function with `entity_storage: true`); `BlockInventoryComponent` now covers the vanilla chiseled bookshelf; `BlockRecipeCraftingComponent` (stonecutter), `BlockRecipeProcessingComponent` (crafter), `BlockVibrationPropertiesComponent` (these three and `RecipeCraftingContext` released to 2.12.0 in 26.70.23/24); `ItemInventoryComponent` on shulker box items and `BlockClimbableComponent` (`canClimb`, `canHoldPositionWhileSneaking`) (26.70.24).
- **New in Preview 27.0.20:** `handSlot` on `ItemUseBeforeEvent` / `ItemUseAfterEvent`, `ItemStartUse`, `ItemCompleteUse`, `ItemReleaseUse`, `ItemStopUse`, item custom component `onUse` / `onUseOn`, player interact-with-block/entity, `playerPlaceBlock`, `BlockComponentPlayerInteractEvent`, `BlockComponentPlayerPlaceBeforeEvent` and `PlayerSwingStartAfterEvent`; `Entity.getHitboxes()`; `world.afterEvents.chunkLoad` / `chunkUnload`; `BlockFlammableComponent`; `BlockClimbableComponent.speedModifier`; `LootAlternativesEntry`; `PortalType` / `PortalActivateAfterEvent.portalType` (portalActivate now also fires for End portals); `includeNamespaces` / `excludeNamespaces` on `ItemFilter`, `SoundDefinitionFilter`, `EntityEventOptions` and `BlockEventOptions`; `Dimension.playSound` broadcast for entity locations; `@minecraft/debug-utilities` `profilerManager`. Released to stable 2.13.0 in the same build: block and item entity storage components, `portalActivate`, `PlayerDimensionChangeAfterEvent.source`, `Entity.getItemInHandSlot` / `setItemInHandSlot` / `isHoldingItem`, `HandSlot`; `server-ui` 2.5.0 `CustomFormOptions.topCloseButtonVisibility`.
- **Virtual containers (26.70.24):** `world.virtualContainerManager`, `VirtualContainer` (`title`, `getViewers`, `open`, `close`), `virtualContainerItemChange` / `virtualContainerClose` after-events: a chest-style screen with no block behind it. See `bedrock-ui/references/containers.md`.
- **Sound:** `Dimension.playSound` with an entity as the location attaches the sound to that entity (26.70.24; not broadcastable).
- **Events:** `world.beforeEvents.chatSend` / `afterEvents.chatSend`, `playerPlaceBlock` (before, cancellable), `playerItemAttackEntity` (before, cancellable), `playerCraftRecipe`, `playerCursorItemGrab` / `Release` (these two released to 2.12.0 in 26.70.24), `playerUseNameTag`, `packSettingChange`, `system.beforeEvents.watchdogTerminate`.
- **Points of interest:** `PoiManager`, `PoiBlockManager`, `PoiBlockType` (`hasTag`), filters by name, tag and occupancy. The block POI APIs move to stable 2.12.0 with 26.70 (Preview 26.70.21).
- **Item frames:** `BlockItemFrameComponent` reads, sets, replaces and clears the framed item (optionally dropping it) and has `getRotation` / `setRotation` in 45-degree steps (26.70.22).
- **Raycasts:** `usePreciseRaycast` on `BlockRaycastOptions` and `EntityRaycastOptions` keeps fractional distances and checks the full ray (26.70.21; negative `maxDistance` throws for entity raycasts).
- **Entities:** `Entity.startPassengerOfBlock(blockPosition, offset, rotation, rotationLimit, emote)` with `PassengerOfBlockEmoteType` Standing, Riding or Laying, `stopPassengerOfBlock()`, `isPassengerOfBlock` (26.70.20; sit or lie an entity on a block, with `query.is_laying` for animation. From 26.70.23 the entity stops being a passenger when the block is removed or replaced with another type, and the rotation limit is respected).
- **Filters and events (26.70.23):** `includeNamespace` / `excludeNamespace` on `BiomeFilter` and `BlockFilter`, `namespaces` / `excludeNamespaces` on `EntityFilter`; `world.afterEvents.portalActivate` (Nether portal lit: dimension, location, player); `PlayerDimensionChangeAfterEvent.source` (`Portal`, `TeleportCommand`, `PlayerRespawn`, `Unknown`); `ItemCustomComponent.onReleaseUse`; `remove` and `totalSize` on the block and item entity storage components.
- **Music:** `Player.playMusic` / `World.playMusic` return a `SoundInstance` when there is no fade, and accept a sound definition as `trackId` (26.70.20).
- **Other:** `EntityNpcComponent`, `PlayerWaypointsMode`, debug and primitive shape visibility (`hiddenFrom`, `defaultVisibleToAll`).
- **Forms (`server-ui` 2.6.0-beta):** `MessageBoxBodyOptions`, `CustomFormOptions.topCloseButtonVisible` (released as `topCloseButtonVisibility` in 2.5.0, Preview 27.0.20), `SliderOptions.fixedFormatDigits`. `CustomForm.multiButtonRow`, `ButtonData`, `MessageBoxOptions.showHorizontalButtons` and `button3WithOptions` left beta in 26.70.21 (rc 2.4.0).
- **Beta modules:** `@minecraft/server-gametest` (automated tests, simulated players), `@minecraft/server-admin` and `@minecraft/server-net` (Bedrock Dedicated Server: secrets, server variables, HTTP requests, level storage), `@minecraft/debug-utilities` (debug shapes and diagnostics).

## Upcoming Creator Features

The main toggle for new JSON. Current contents (format version 1.26.60 unless noted):

- `minecraft:block_entity` `container` (block inventories, up to 54 slots) with an optional `title` and, from 26.70.20, `show_ui_on_interaction: false` (no built-in UI, so `onPlayerInteract` runs instead), and `entity_storage: true` (entities stored inside a block). Custom containers follow chest open permissions.
- Block `minecraft:flammable` `infinite_burning` (27.0.20): fire on top burns forever. Loot pool entry type `alternatives` (first child whose conditions pass) and `minecraft:`-prefixed entry types, both at loot table format 1.27.0 (27.0.20).
- `entity_storage` and `carry_over_block_entity_data` (with `dynamic_properties` and `entity_storage`) leave this toggle in Preview 27.0.20.
- Entity filters `speed`, `horizontal_speed` and `vertical_speed` (meters per second) appeared under Experimental Technical Updates in Preview 26.70.21 with no toggle named: treat them as experimental.
- `carry_over_block_entity_data` loot function `entity_storage: true` (26.70.20): stored entities travel with the dropped item and come back when it is placed.
- Entity `minecraft:time_marker_sensor` (26.70.20, beta entity format version): runs an entity event each time a named time marker fires on a named world clock.
- Block `minecraft:climbable` (26.70.24, beta block format version): `can_climb`, `can_hold_position_while_sneaking`.
- Beta entity format version only (27.0.20): `minecraft:on_collision` (event when collision boxes touch) and `minecraft:deals_no_collision_damage`.
- Beta entity format version only (26.70.23): `minecraft:entity_rotation_always_follows_head` (body yaw follows the head, for mobs that turn in place), `minecraft:spherical_look_control` (`pitch_limits`, `pitch_recovery_speed`, `reference_distance`), and the description field `clear_behaviors_on_component_changes`.
- `minecraft:collision_box` `min`/`max` corner form at format 1.26.60 (stable 26.60). The `origin`/`size` form works without the toggle. From 1.26.60 the component must be an **array** of boxes in every case (a breaking change, not experimental). **Preview 26.70.22 changes this:** `min`/`max` become standard with no toggle at format 1.26.70 (up to 32 boxes), `origin`/`size` are deprecated there, and `min`/`max` stop loading at 1.26.60.
- `minecraft:enchantment_power_transmitter`, `minecraft:vibration_properties` (`dampen_vibrations`, `occlude_vibrations`; the 26.70.23 release note confirms `dampen_vibrations`, although Mojang's docs schema says `damper_vibrations`), `minecraft:neighbor_change` (`neighbor_directions`).
- Point-of-interest types and hierarchical tags in behavior packs, plus `/locate poi`. **Released in Preview 26.70.20**, so they leave the toggle when 26.70 ships; still experimental in stable 26.52 and 26.60.
- Item `minecraft:storage_item` and `minecraft:bundle_interaction`, and block `destructible_by_mining.item_specific_speeds`, which Mojang's definitions still mark experimental.

## RenderDragon Features for Creators

Unlocks Vibrant Visuals creator features: point lights and their quality sliders, block light quality options, and lighting tweaks. Some of these options moved to the normal video settings in 26.50.

## Voxel Shapes

Unlocks `culling_shape` and voxel-shape culling for custom blocks. From Preview 26.70.23 it also lets `minecraft:collision_box` name a voxel shape (`"custom:collision_shape"`, `minecraft:unit_cube` or `minecraft:empty`) at format 1.26.70; shapes beyond [0,0,0] to [16,24,16] are clamped with a warning. Since 26.50, vanilla blocks with shapes cull against custom voxel shapes without the toggle.

## Game drop previews

Each upcoming game drop has its own toggle. "Drop 4 of 2026" (Preview 26.60.29 onward) adds the Ice Cave biome, ice crystals, icicles, the Freezing effect, the Frostbite zombie variant and the ice ball. Vanilla ids from a drop preview may change before release, so don't reference them from shipped packs. "Villager Trade Rebalancing" changes villager trades. Preview 26.70.20 adds brittle ice and crevasses to Drop 4, plus a "Nether Spawning Rebalancing" toggle (lower Nether mob density, fortress spawning closer to Java Edition) that changes gameplay, not creator content.

## Off-hand Parity

New toggle in Preview 26.70.26, aimed at a release next year: any block or item can be held and used from the off hand (place blocks, strip logs), a swap key (F on keyboard; the left face button on controller now swaps instead of opening the inventory), and a touch Shield button. Gameplay only for now, with no new creator fields. Custom items still opt in with `minecraft:allow_off_hand` in stable; test them with the toggle on, since items that never expected the off hand may now be used from it.

## Custom dimensions and biomes

- Script-registered custom dimensions (`dimensionRegistry.registerCustomDimension` in `system.beforeEvents.startup`) were **Beta API** in 26.20 and are **Stable** since 26.30 (`@minecraft/server` 2.8.0). Add-ons built on the 26.20 beta should follow the migration section in `bedrock-dimensions-biomes/references/dimensions.md`.
- JSON dimension files and `minecraft:default_biome` are **Stable** since 26.50 (void generator only).
- `minecraft:clouds` for dimensions is listed under Experimental Technical Updates in the 26.60 release notes with no toggle named, while its height fix is in the normal Gameplay section. Test it in a world with no experiments before relying on it.
- Custom biomes through `minecraft:replace_biomes` are **Stable**. Biome `environment_attributes` appears only in the beta biome schema. `Dimension.getWeather`, `getGeneratedStructures` and `poiManager` are **Beta API**.

## Recently graduated (now stable or next stable)

- **27.0 (in Preview 27.0.20, `@minecraft/server` 2.13.0, `server-ui` 2.5.0):** block `entity_storage`, `carry_over_block_entity_data` `entity_storage`, block and item entity storage script components, `portalActivate`, dimension change `source`, hand slot methods, `topCloseButtonVisibility`.
- **26.70 (in Preview, `@minecraft/server` 2.12.0, `server-ui` 2.4.0):** `block_entity.container` (format 1.26.20+, with `title` and `show_ui_on_interaction`; `BlockInventoryComponent` without experiments), `minecraft:neighbor_change`, `minecraft:vibration_properties`, `minecraft:enchantment_power_transmitter` (format 1.26.60+), named ticks and `onNeighborChanged` in script (26.70.23); point-of-interest types with hierarchical tags and `/locate poi`, block POI script APIs, primitive shape `hiddenFrom` / `defaultVisibleToAll`, `server-ui` `multiButtonRow` and `MessageBoxOptions`; new stable block component `minecraft:jukebox_playlist_source`; entity component `minecraft:can_stand_on_brittle_ice`.
- **26.60 (stable since 2026-10-23, `@minecraft/server` 2.11.0):** world clocks (`WorldClockRegistry`, `World.getClock`, time markers, `/time` overloads; the Creator World Clocks Features toggle was removed), `SoundInstance` controls, `loopCount`, `Dimension.spawnXp`, `EntityIsTamedComponent.tamedToPlayer`, `TextPrimitive.lineGapHeight`, server sound definitions at format 1.26.60; `server-ui` 2.3.0 (`MessageBox`, `ImageDetails`, option objects).
- **26.50 (stable, 2.10.0):** `cloneBlocks`, `BlockQueryOptions`, camera shake, `entityTamed` events, sneaking events, `Player.fogSettings`, block dynamic properties, `server-graphics` 1.0.0, horizontal multi-blocks, `minecraft:sound` block component, custom `sound_event` names (format 1.26.50).
- **Earlier:** `minecraft:block_entity` without the toggle from format 1.26.20, the `minecraft:multi_block` trait, `minecraft:instrument_sound`.
