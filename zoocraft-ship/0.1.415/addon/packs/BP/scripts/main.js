import { system, world, ItemStack } from "@minecraft/server";
import { info, log, reportError } from "./core/log.js";
import { setFlightNote } from "./animals/mover.js";
import { loop } from "./core/scheduler.js";
import { on, emit } from "./core/events.js";
import { db } from "./persistence/db.js";
import { validateData } from "./data/validate.js";
import { ITEMS, BLOCKS, ENTITIES, carrierByItem } from "./data/items.js";
import { speciesForWild } from "./data/species.js";
import { getPark, tickClock, can, denyText, insidePark, notePlayer, roleOf, parkEdge, forEachPark, scopedComponent, scopedItem, atBlock, forPlayer, forRecord, parksOf, memberOfAny, parkName, membersOnline, runLater, parkOfRecord, withPark, parkOf } from "./park/park.js";
import { welcomeText } from "./park/rules.js";
import { gateComponent, gatePartComponent } from "./park/gate.js";
import { aluminumFenceComponent, aluminumGateComponent, tickFence, initFence } from "./park/fence.js";
import { isPathBlock } from "./data/blocks.js";
import { initExhibits, controllerPlaced, controllerBroken, controllerAt, exhibitAt, blockChanged, serviceValidations, clean } from "./exhibits/exhibits.js";
import { selectController, markGround } from "./exhibits/marker.js";
import { initAnimals, watch, isZooAnimal, play, animalFromEntity, renameAnimal, fishFromBucket, bucketFor, bucketOut } from "./animals/animals.js";
import { initNursery } from "./animals/nursery.js";
import { pack, repack, release, reconcileTransport, crateFromDen } from "./transport/carriers.js";
import { feederComponent } from "./equipment/feeder.js";
import { fixtureComponent, keeperGateComponent, placeToy, placeGroundToy, pickUpToy, isToyEntity, trackToy, toyGone } from "./equipment/fixtures.js";
import { lavaFilterComponent, clearLavaBucketComponent, scoopClearLava } from "./equipment/lavaFilter.js";
import { endFenceComponent, fenceBlockChanged, initEndFence } from "./equipment/endFence.js";
import { tickLavaSwim, tickClearLavaBurn } from "./animals/lavaSwim.js";
import { tickFlight } from "./animals/flight.js";
import { tickMobFlight } from "./animals/mobFlight.js";
import { tickRift } from "./animals/rift.js";
import { tickNight } from "./animals/night.js";
import { tickRaccoons, tickRaccoonMoves } from "./animals/raccoon.js";
import { tickFlamingos, tickFlamingoMoves, initFlamingos } from "./animals/flamingo.js";
import { tickZebras, tickZebraMoves, initZebras } from "./animals/zebra.js";
import { holdingDenComponent, tickPredators, initPredators } from "./animals/predators.js";
import { tickLions, tickLionMoves, initLions } from "./animals/lion.js";
import { tickTigers, tickTigerMoves, initTigers } from "./animals/tiger.js";
import { tickTurns } from "./animals/tigerTurns.js";
import { tickCrocs, tickCrocMoves, initCrocs } from "./animals/croc.js";
import { initWeather } from "./core/weather.js";
import { tickSharks, tickSharkMoves, initSharks } from "./animals/shark.js";
import { tickPolarBears, tickPolarBearMoves, initPolarBears } from "./animals/polarBear.js";
import { tickRays, tickRayMoves } from "./animals/ray.js";
import { tickJellies } from "./animals/jelly.js";
import { tickCatfish, tickCatfishMoves } from "./animals/catfish.js";
import { tickManatees, tickManateeMoves } from "./animals/manatee.js";
import { tickPlaces } from "./world/places.js";
import { lavaSpringComponent } from "./world/lavaFalls.js";
import { gladeSpringComponent } from "./world/gladeFalls.js";
import { tickRedPandas, tickRedPandaMoves } from "./animals/redpanda.js";
import { tickGorillas, tickGorillaMoves, initGorillas } from "./animals/gorilla.js";
import { tickOwls, tickOwlMoves } from "./animals/owl.js";
import { tickGrazers, tickGrazerMoves, initGrazers } from "./animals/grazer.js";
import { tickGeckos, tickGeckoMoves } from "./animals/gecko.js";
import { tickBoars, tickBoarMoves, initBoars } from "./animals/boar.js";
import { tickMoths, tickMothMoves } from "./animals/moth.js";
import { tickBeetles, tickBeetleMoves } from "./animals/beetle.js";
import { tickHoppers, tickHopperMoves } from "./animals/hopper.js";
import { tickSnails, tickSnailMoves, initSnails } from "./animals/snail.js";
import { tickCrabs, tickCrabMoves, initCrabs } from "./animals/crab.js";
import { tickChorusMoths, tickChorusMothMoves } from "./animals/chorusMoth.js";
import { tickStarbacks, tickStarbackMoves, initStarbacks } from "./animals/starback.js";
import { tickOkapis } from "./animals/okapi.js";
import { tickMolebears } from "./animals/molebear.js";
import { tickSkulkers, tickAncientCities } from "./animals/skulker.js";
import { tickUnicorns } from "./animals/unicorn.js";
import { tickGlowhorns, tickGlowhornMoves } from "./animals/glowhorn.js";
import { tickBosses, tickLairs } from "./animals/boss.js";
import { tickYetis } from "./animals/yeti.js";
import { tickSloths } from "./animals/sloth.js";
import { tickSlothMoves } from "./animals/slothMoves.js";
import { tickGrabs } from "./animals/voidling.js";
import { tickDrakeMoves } from "./animals/babyDragonMoves.js";
import { tickDragons, tickDragonMoves } from "./animals/dragon.js";
import { tickGriffins, tickGriffinMoves } from "./animals/griffin.js";
import { tickDivingHelmets } from "./equipment/divingHelmet.js";
import { tickObsidianArmor } from "./equipment/obsidianArmor.js";
import { tickAshWear, tickAshGlow, ashHurtBefore, ashHurtAfter } from "./equipment/ashWear.js";
import { hanvilComponent, tickReinforced, tickUsed, tickHanvils, wireHanvil } from "./equipment/hanvil.js";
import { melderComponent, meldingBookComponent, tickMelders, wireMelder } from "./residents/melder.js";
import { tickFurnish } from "./residents/furnish.js";
import { explosiveArrowSpawn, explosiveArrowHitBlock, explosiveArrowHitEntity } from "./equipment/explosiveArrows.js";
import { tickLavaStrider, useStriderBook } from "./equipment/lavaStrider.js";
import { tickLavaRays } from "./animals/lavaRays.js";
import { tickMeadows, watchMeadowSpawns } from "./world/meadow.js";
import { tickGlade } from "./world/glade.js";
import { tickGoo, tickGooBubbles, tickGooMove, gooHurt } from "./world/goo.js";
import { scoopGoo, gooIntoCauldron, gooBucketComponent, gooCauldronComponent } from "./equipment/gooBucket.js";
import { soluteInteract, soluteCauldronComponent } from "./world/solute.js";
import { tickGauntletWearers, tickClimb, gripClick, gauntletHurt, gripStepComponent } from "./equipment/stickyGauntlets.js";
import { tickMidnightOwls } from "./world/midnightOwls.js";
import { tickSharkPeople, tickSharkGoo } from "./world/sharkPeople.js";
import { garnetHurt, garnetToolComponent, garnetUseBefore, garnetUseAfter } from "./equipment/garnetGear.js";
import { sunsetVineComponent } from "./world/sunsetVine.js";
import { hatcheryComponent } from "./equipment/hatchery.js";
import { initClearLavaFlow, flowAround, clearLavaFlowComponent, tickClearLavaFlow } from "./equipment/clearLavaFlow.js";
import { initVisitors, ratingNow } from "./visitors/visitors.js";
import { pointComponent } from "./visitors/points.js";
import { tickGuests, guestLoaded, clearGuests, talk, tickJourneys, setExtraSpots } from "./visitors/guests.js";
import { serviceComponent, servicePartComponent, sweepPath } from "./visitors/services.js";
import { tickPaths, pathsDirty } from "./visitors/network.js";
import { tickAustinShow, isFan } from "./residents/austinShow.js";
import { tickBusking, buskSpots, chickenShop } from "./residents/busking.js";
import { tickHopping } from "./residents/hopping.js";
import { flyerComponent } from "./equipment/contestFlyer.js";
import { tickSpeech } from "./residents/speech.js";
import { surveyBookComponent } from "./equipment/surveyBook.js";
import { tickWhiteHouse, plansComponent, libraryUseBefore } from "./residents/whiteHouse.js";
import { tickElection, wireElection } from "./residents/election.js";
import { tickCarrie, compassComponent, whistleComponent } from "./residents/carrie.js";
import { tickTrinkets, trinketComponent } from "./equipment/trinkets.js";
import { tickRealm, wireRealm, lightBunnyFrame, talkToRabbit } from "./contest/realm.js";
import { tickRace, wireRace } from "./contest/race.js";
import { tickTag } from "./contest/tag.js";
import { tickHunt } from "./contest/hunt.js";
import { noiseMakerComponent } from "./equipment/noiseMaker.js";
import { hugTry, hug, tickHugs } from "./residents/hugs.js";
import { wireSlap } from "./residents/slap.js";
import { guitarComponent, wireGuitar } from "./equipment/guitar.js";
import { tickConcert, wireConcert, isConcertGuest } from "./residents/concert.js";
import { prankCamComponent, headsetComponent, tickCamViews, camSpawn } from "./equipment/prankCam.js";
import { tickStream, streamSpawn } from "./residents/livestream.js";
import { streamerComponent, reviewerComponent, tickStreams } from "./equipment/streamerPro.js";
import { initTours, tickTours, tickTourWalk, tourDeskComponent, tourLoaded, talkToGuide, deskPlaced, isTourGuest } from "./visitors/tours.js";
import { tourMenu } from "./ui/tourMenu.js";
import { initRides, tickRides, tickRideFly, tickRideSafety, platformComponent, platformPlaced, rideLoaded, isRideGuest } from "./visitors/rides.js";
import { rideMenu } from "./ui/rideMenu.js";
import { tickMounts, tamedRay } from "./animals/mount.js";
import { tickCitySpawns } from "./animals/endCities.js";
import { initTutorial, tickTutorial } from "./quests/tutorial.js";
import { initOldParks, oldParkWelcome, tickOldParks, faceOldParkGate } from "./starter/site.js";
import { tickExpedition } from "./quests/expedition.js";
import { tickConservation } from "./quests/conservation.js";
import { initStaff, tickStaff, staffRoomComponent, keeperLoaded, talkToKeeper, staffBlockChanged, roomPlaced, setStaffHooks } from "./staff/staff.js";
import { initZookeepers, tickZookeepers } from "./staff/zookeepers.js";

// 0.1.361: who is at their post this shift, then the keepers' round.
function tickStaffRound() {
  tickZookeepers();
  tickStaff();
}
import { staffMenu } from "./ui/staffMenu.js";
import { initDiscovery, tickDiscovery, grandfatherPlayer } from "./discovery/discovery.js";
import { tickPrance } from "./animals/prance.js";
import { researchDeskComponent } from "./research/research.js";
import { researchMenu } from "./ui/researchMenu.js";
import { giftShopComponent, shopBlockChanged, shopPlaced } from "./visitors/giftShop.js";
import { giftShopMenu } from "./ui/giftShopMenu.js";
import { mobHouseComponent, houseBlockChanged, housePlaced } from "./visitors/mobHouse.js";
import { mobHouseMenu } from "./ui/mobHouseMenu.js";
import { initMobs, useSerum, useSerumAimed, serumTarget, tickMobSounds, refreshMobGuard } from "./animals/mobs.js";
import { initFarm, tickFarm } from "./animals/farm.js";
import { initPaddock, tickPaddock } from "./animals/paddock.js";
import { initLlamas } from "./animals/llama.js";
import { tickGoats, tickGoatMoves } from "./animals/goat.js";
import { tickDolphins, tickDolphinMoves } from "./animals/dolphin.js";
import { tickParrots } from "./animals/parrot.js";
import { tickBats, tickBatMoves } from "./animals/bat.js";
import { tickEndermen } from "./animals/ender.js";
import { initAllays, tickAllays } from "./animals/allay.js";
import { tickCopperGolems } from "./animals/copperGolem.js";
import { initCats, tickCatBeds } from "./animals/cats.js";
import { initCamels, tickCamels, tickCamelMoves } from "./animals/camel.js";
import { initTurtles, tickTurtles, tickTurtleMoves } from "./animals/turtle.js";
import { mailboxComponent, homePlaced, homeBlockChanged, tickHomes } from "./residents/homes.js";
import { workAnchorComponent, anchorPlaced, siteBlockChanged, siteBlockPlaced, tickSites } from "./residents/work.js";
import { disposeryComponent, portableComponent, wireDisposery } from "./disposery/disposery.js";
import { bowCaseComponent, wireBowCase } from "./guido/bowCase.js";
import { diamondBoxComponent, wireDiamondBox } from "./contest/diamondBox.js";
import { wireBowShots } from "./guido/bowShots.js";
import { rodComponent, wireRods } from "./fishing/rods.js";
import { tackleBoxComponent } from "./fishing/tackleBox.js";
import { buddingComponent, amethystComponent, wireAmethyst } from "./fishing/amethyst.js";
import { diamondShardsComponent, wireDiamonds } from "./fishing/diamonds.js";
import { totemComponent, wireVoid } from "./residents/totems.js";
import { pumpComponent, tickPumps, wirePump } from "./residents/pump.js";
import { tickLab, tickRopes, wireLab } from "./world/lab.js";
import { lighterComponent, wirePortals, tickPortals } from "./fishing/portal.js";
import { enderFlameComponent, wireVoidPortals, tickVoidPortals } from "./world/voidPortal.js";
import { giantBeefComponent, wireBeef } from "./residents/beef.js";
import { fossilComponent, wireFossils } from "./equipment/fossils.js";
import { fireQuartzComponent } from "./world/fireQuartz.js";
import { tickSilex, wireSilex, lightFireQuartzFrame } from "./world/silex.js";
import { tickSports, wireSports, lightSportsFrame } from "./sports/hub.js";
import { tickBalls } from "./sports/ball.js";
import { gameBallComponent } from "./sports/kit.js";
import { tickDen, tickBasketball, wireBasketball, scorerUseBefore } from "./sports/basketball.js";
import { tickPit, tickDodgeball, wireDodgeball, dodgeUseBefore } from "./sports/dodgeball.js";
import { tickLot, tickKickball, wireKickball, kickUseBefore } from "./sports/kickball.js";
import { tickVale, tickFlag, wireFlag, flagUseBefore } from "./sports/flag.js";
import { tickCove, tickVolley, wireVolley, volleyUseBefore } from "./sports/volley.js";
import { tickEmerald, tickSoccer, wireSoccer, soccerUseBefore } from "./sports/soccer.js";
import { tickFrost, tickHockey, wireHockey, hockeyUseBefore } from "./sports/hockey.js";
import { tickBowl, tickFootball, wireFootball, footballUseBefore } from "./sports/football.js";
import { tickRhynos, wireRhynos, mountTry, putMountOn, rhynoDrillBefore } from "./world/rhynos.js";
import { tickVoidDragon, wireVoidDragon } from "./world/voidDragon.js";
import { megaTntComponent, megaTntArrow, megaTntExplosion, tickMegaTnt, findLit } from "./world/megaTnt.js";
import { relicBroken, relicPlaced, rockHammerComponent, siftingPanComponent, magnifyingGlassComponent } from "./world/relics.js";
import { tickVisions, visionDeath, visionSpawn, frequencyStickSpawn, frequencyStickHit } from "./world/vision.js";
import { tickVillages, friendInteract, villageBreakBefore, villageInteractBefore, villageBlastBefore, prizeItemSpawn } from "./world/jungleVillage.js";
import { wireHammer, tickHammer, hammerHurt } from "./equipment/frequencyHammer.js";
import { tickAcurite, acuriteComponent } from "./world/acurite.js";
import { incubatorComponent } from "./equipment/incubator.js";
import { tickAcufend, tickAcuPortals, wireAcufend } from "./world/acufend.js";
import { tickKong, wireKong } from "./world/augustusKong.js";
import { relicComponent, statueItemComponent, tickFossExpedition, wireExpedition, ambushInteract } from "./residents/fossExpedition.js";
import { tickDamien, damienTalk, exhibitKitComponent } from "./residents/damien.js";
import { tickProtector } from "./residents/protector.js";
import { tickWand, freezingWandComponent, wandSpawn } from "./residents/wand.js";
import { brewComponent, tickPotions, wirePotions } from "./residents/potions.js";
import { tickShapeshift, wireShapeshift } from "./residents/shapeshift.js";
import { tickTimeWand, wireTimeWand, damienWandComponent } from "./residents/timeWand.js";
import { tickIslands } from "./fishing/islands.js";
import { tickIsleFog, chartComponent } from "./fishing/isleExtras.js";
import { tickTowns, talkToFolk, wireTowns } from "./fishing/town.js";
import { tickPondFish } from "./fishing/pondFish.js";
import { useHealingSerum, useHealingSerumOn, healable } from "./serum/healingSerum.js";
import { workMenu } from "./ui/workMenu.js";
import { tickResidents, tickResidentMoves, residentLoaded, residentAt, initResidents, homeRemoved, todayMet, residentDied, siteBusy, getResident } from "./residents/residents.js";
import { tickUnlocks } from "./residents/unlocks.js";
import { initGoals } from "./residents/goals.js";
import { residentById, PLEASED, BOTHERED } from "./data/residents.js";
import { BALANCE } from "./data/balance.js";
import { mailboxMenu } from "./ui/mailboxMenu.js";
import { residentMenu, quickGift, enchantedOf } from "./ui/residentMenu.js";
import { loadCure, isCureUse, usePotionOn } from "./residents/cure.js";
import { bankComponent, bankPlaced } from "./economy/bank.js";
import { bankMenu } from "./ui/bankMenu.js";
import { tickHud } from "./ui/hud.js";
import { openExhibit, openFromEntity, openNearest } from "./ui/clipboard.js";
import { openDeed, holding, boothMenu, standMenu, noticeboardMenu } from "./ui/parkMenu.js";
import { registerCommands } from "./commands.js";
import { recordingRegistry } from "./bench/benchmark.js";
import { setLoadMs } from "./core/perf.js";
import { heldItem, message, onlinePlayers } from "./platform/mc.js";

// Catch attempts arrive twice (entity interaction and item use) and repeat while use is held,
// so one attempt per player per half second.
const lastCatch = new Map();
function catchCooldown(player) {
  const last = lastCatch.get(player.id) ?? -100;
  if (system.currentTick - last < 10) return true;
  lastCatch.set(player.id, system.currentTick);
  return false;
}

// Placing, scooping or flowing Clear Lava changes the ground like building does.
function groundChanged(dimensionId, pos) {
  blockChanged(dimensionId, pos);
  pathsDirty(dimensionId, pos);
}
// A bucket poured or scooped Clear Lava: the lava there and around it starts to flow (or dry up).
function lavaPoured(dimensionId, pos) {
  groundChanged(dimensionId, pos);
  flowAround(world.getDimension(dimensionId), pos);
}

// ZooCraft Tycoon entry point. Startup registers components and commands (no world access yet);
// worldLoad starts the modules in dependency order: core -> persistence -> data -> park ->
// exhibits -> animals -> transport -> visitors -> ui.
//
// 0.1.114 (several parks a world, park/park.js): every handler here runs for one park. A block's or item's component
// is registered scoped (scopedComponent, scopedItem: the park the block stands in, else the player's), a player's
// interaction runs forPlayer or for the animal's park, a world block event atBlock, and the park loops run once a
// park (forEachPark). Work put off with runLater keeps the scope it was put off in.

system.beforeEvents.startup.subscribe((init) => {
  const itemRegistry = init.itemComponentRegistry;
  const items = { registerCustomComponent: (name, component) => itemRegistry.registerCustomComponent(name, scopedItem(component)) };
  const blockRegistry = recordingRegistry(init.blockComponentRegistry); // the benchmark builder runs their onPlace (bench/)
  const blocks = { registerCustomComponent: (name, component) => blockRegistry.registerCustomComponent(name, scopedComponent(component)) };

  itemRegistry.registerCustomComponent("zoocraft:goo_bucket", gooBucketComponent()); // pours goo, fills a cauldron (0.1.237); anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:portable_disposery", portableComponent()); // its page, anywhere (0.1.245): no park scope
  itemRegistry.registerCustomComponent("zoocraft:rock_hammer", rockHammerComponent()); // Dr. Foss's archaeology tools (0.1.337): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:sifting_pan", siftingPanComponent());
  itemRegistry.registerCustomComponent("zoocraft:magnifying_glass", magnifyingGlassComponent());
  itemRegistry.registerCustomComponent("zoocraft:garnet_tool", garnetToolComponent()); // Garnet tools wear as diamond ones do (0.1.235); anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:rod", rodComponent()); // ZooCraft's fishing rods (0.1.269): cast and reel, anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:sea_chart", chartComponent()); // the Gilded Sea Chart says where the Shark People's town is (0.1.284)
  itemRegistry.registerCustomComponent("zoocraft:volatile_totem", totemComponent()); // Chasm's four totems (0.1.291): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:wizard_exhibit_kit", exhibitKitComponent()); // Damien's exhibit goes up where it is used, inside a zoo (0.1.319)
  itemRegistry.registerCustomComponent("zoocraft:freezing_wand", freezingWandComponent()); // Darian's Freezing Wand (0.1.320): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:damien_wand", damienWandComponent()); // Damien's Wand (0.1.332): zaps the one holding it
  itemRegistry.registerCustomComponent("zoocraft:frequency_statue", statueItemComponent()); // the Frequency Friends' statue stands up where it is used (0.1.344): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:giant_beef", giantBeefComponent()); // the Giant Beef hangs near the lit Void Portal (0.1.317): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:ender_flame", enderFlameComponent()); // an Ender Flame lights the Void Portal (0.1.316): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:brew", brewComponent()); // the advanced potions, drunk (0.1.330): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:sea_lighter", lighterComponent()); // Jack's Flint and Steel lights a sea portal (0.1.272): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:contest_flyer", flyerComponent()); // Carrot's flyer for the rabbits' contest (0.1.380): read anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:old_survey_book", surveyBookComponent()); // Teddy's survey of the neighbours' likes (0.1.398): read anywhere
  itemRegistry.registerCustomComponent("zoocraft:white_house_plans", plansComponent()); // Teddy's list for the white house (0.1.399): read anywhere
  itemRegistry.registerCustomComponent("zoocraft:miners_compass", compassComponent()); // Carrie's (0.1.401): used anywhere
  itemRegistry.registerCustomComponent("zoocraft:leaders_whistle", whistleComponent());
  itemRegistry.registerCustomComponent("zoocraft:game_ball", gameBallComponent()); // 0.1.408: a ball in hand in the Sports dimension: used, it is thrown
  itemRegistry.registerCustomComponent("zoocraft:trinket", trinketComponent()); // 0.1.402: every used trinket (data/trinkets.js)
  itemRegistry.registerCustomComponent("zoocraft:fossil", fossilComponent()); // a complete fossil stands where it is used (0.1.393): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:guitar", guitarComponent()); // Zach's Guitar (0.1.373): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:streamer_pro", streamerComponent()); // Austin the resident's StreamerPro (0.1.368): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:stream_reviewer", reviewerComponent());
  itemRegistry.registerCustomComponent("zoocraft:vr_headset", headsetComponent()); // looks through a Prank Cam (0.1.366): anywhere, so no park scope
  items.registerCustomComponent("zoocraft:park_deed", {
    onUse: (e) => {
      const player = e.source;
      runLater(() => openDeed(player));
    },
  });
  items.registerCustomComponent("zoocraft:habitat_marker", {
    onUseOn: (e) => {
      if (e.block.typeId === BLOCKS.controller) return; // the controller's own interact handles it
      const player = e.source;
      const block = e.block;
      if (player.typeId === "minecraft:player") runLater(() => markGround(player, block));
    },
  });
  items.registerCustomComponent("zoocraft:clipboard", {
    onUse: (e) => {
      const player = e.source;
      runLater(() => {
        const look = player.getBlockFromViewDirection({ maxDistance: 6 });
        if (look?.block.typeId === BLOCKS.controller) return; // opened by the controller
        openNearest(player);
      });
    },
  });
  items.registerCustomComponent("zoocraft:cleaning_rake", {
    onUseOn: (e) => {
      const player = e.source;
      const block = e.block;
      runLater(() => {
        if (!can(player, "care")) return message(player, denyText("care"));
        const ex = exhibitAt(block.dimension.id, { x: block.x, y: block.y + 1, z: block.z });
        if (ex) return clean(player, ex);
        // On a guest path: sweep up litter.
        if (isPathBlock(block.typeId) && insidePark(block.dimension.id, block.location)) return sweepPath(player);
        message(player, "§eUse the rake on the ground inside an exhibit, or on a guest path to sweep up litter.");
      });
    },
  });
  items.registerCustomComponent("zoocraft:floating_toy", {
    onUse: (e) => {
      const player = e.source;
      runLater(() => placeToy(player, exhibitAt));
    },
  });
  items.registerCustomComponent("zoocraft:enrichment_ball", {
    onUse: (e) => {
      const player = e.source;
      runLater(() => placeGroundToy(player, exhibitAt, ITEMS.enrichmentBall));
    },
  });
  // Blaze Bone and Wither Skull Ball: the held item says which toy goes down.
  items.registerCustomComponent("zoocraft:nether_toy", {
    onUse: (e) => {
      const player = e.source;
      const itemId = e.itemStack?.typeId;
      runLater(() => placeGroundToy(player, exhibitAt, itemId));
    },
  });
  items.registerCustomComponent("zoocraft:clear_lava_bucket", clearLavaBucketComponent(lavaPoured));
  // The Lava Strider Book (0.1.160): used while wearing boots, it gives them Lava Strider.
  items.registerCustomComponent("zoocraft:lava_strider_book", {
    onUse: (e) => {
      const player = e.source;
      runLater(() => useStriderBook(player));
    },
  });
  // The Passivity Serum (0.1.163, animals/mobs.js): used on a weakened zombie or skeleton, aimed by the player's view (the
  // game sends no entity interaction for a mob that offers none; the interaction below catches the rest).
  // The Full Healing Serum (0.1.250, serum/healingSerum.js): the living thing looked at, else the player. Anywhere: no park scope.
  items.registerCustomComponent("zoocraft:healing_serum", {
    onUse: (e) => {
      const player = e.source;
      if (player?.typeId === "minecraft:player") runLater(() => useHealingSerum(player));
    },
  });
  items.registerCustomComponent("zoocraft:serum", {
    onUse: (e) => {
      const player = e.source;
      runLater(() => {
        if (catchCooldown(player)) return;
        useSerumAimed(player);
      });
    },
  });
  items.registerCustomComponent("zoocraft:carrier", {
    // Backup for catching: the client only sends an entity interaction when the mob offers one
    // for the held item, so an empty carrier pointed at a rabbit can arrive here as a plain use.
    onUse: (e) => {
      const player = e.source;
      runLater(() => {
        const held = heldItem(player);
        if (!held || carrierByItem(held.typeId)?.full !== false) return;
        if (catchCooldown(player)) return;
        const target = player.getEntitiesFromViewDirection({ maxDistance: 5 }).map((hit) => hit.entity).find((ent) => ent.isValid && (speciesForWild(ent.typeId) || isZooAnimal(ent)));
        if (!target) message(player, "§eLook at an animal up close, then use the carrier.");
        else if (isZooAnimal(target)) repack(player, target);
        else pack(player, target);
      });
    },
    onUseOn: (e) => {
      const player = e.source;
      const block = e.block;
      runLater(() => release(player, block).catch((err) => reportError("release", err)));
    },
  });

  blocks.registerCustomComponent("zoocraft:exhibit_controller", {
    onPlace: (e) => {
      const block = e.block;
      runLater(() => {
        const { exhibit, reconnected } = controllerPlaced(block);
        if (reconnected) for (const p of membersOnline(parkOfRecord(exhibit) ?? getPark())) message(p, `§a${exhibit.name} reconnected to its new controller.`);
      });
    },
    onPlayerInteract: (e) => {
      const player = e.player;
      if (!player) return;
      const block = e.block;
      runLater(() => {
        if (heldItem(player)?.typeId === ITEMS.habitatMarker) return selectController(player, block);
        const ex = controllerAt(block.dimension.id, { x: block.x, y: block.y, z: block.z });
        if (ex) openExhibit(player, ex.id);
      });
    },
    onPlayerBreak: (e) => {
      const dimId = e.block.dimension.id;
      const pos = { x: e.block.x, y: e.block.y, z: e.block.z };
      const player = e.player;
      runLater(() => {
        const ex = controllerBroken(dimId, pos);
        if (ex && player) message(player, `§e${ex.name} lost its controller. Its animals are safe; place a controller nearby to reconnect.`);
      });
    },
  });
  blockRegistry.registerCustomComponent("zoocraft:noise_maker", noiseMakerComponent()); // Zach's Redstone Noise Maker (0.1.371): anywhere, so no park scope
  blockRegistry.registerCustomComponent("zoocraft:prank_cam", prankCamComponent()); // Austin the resident's Prank Cam (0.1.366): anywhere, so no park scope
  blocks.registerCustomComponent("zoocraft:feeder", feederComponent());
  blocks.registerCustomComponent("zoocraft:fixture", fixtureComponent());
  blocks.registerCustomComponent("zoocraft:hatchery", hatcheryComponent());
  blocks.registerCustomComponent("zoocraft:lava_filter", lavaFilterComponent());
  blocks.registerCustomComponent("zoocraft:clear_lava_flow", clearLavaFlowComponent());
  // The Lava Falls' springs (0.1.141) belong to no park: registered unscoped.
  blockRegistry.registerCustomComponent("zoocraft:lava_spring", lavaSpringComponent());
  blockRegistry.registerCustomComponent("zoocraft:glade_spring", gladeSpringComponent());
  blocks.registerCustomComponent("zoocraft:keeper_gate", keeperGateComponent());
  blocks.registerCustomComponent("zoocraft:holding_den", holdingDenComponent());
  blocks.registerCustomComponent("zoocraft:end_fence", endFenceComponent());
  blocks.registerCustomComponent("zoocraft:aluminum_fence", aluminumFenceComponent());
  blocks.registerCustomComponent("zoocraft:aluminum_fence_gate", aluminumGateComponent());
  blocks.registerCustomComponent("zoocraft:guest_point", pointComponent());
  blocks.registerCustomComponent("zoocraft:guest_service", serviceComponent());
  blocks.registerCustomComponent("zoocraft:guest_service_part", servicePartComponent());
  // The Zoo Workshop is a crafting table for zoo equipment; the script only notes it was built.
  blocks.registerCustomComponent("zoocraft:zoo_workshop", {
    onPlace: () => runLater(() => emit("workshopPlaced", {})),
  });
  blocks.registerCustomComponent("zoocraft:staff_room", staffRoomComponent(staffMenu));
  blocks.registerCustomComponent("zoocraft:research_desk", researchDeskComponent(researchMenu));
  blocks.registerCustomComponent("zoocraft:gift_shop", giftShopComponent(giftShopMenu));
  blocks.registerCustomComponent("zoocraft:mob_house", mobHouseComponent(mobHouseMenu)); // the Hostile Mob House (0.1.163)
  blockRegistry.registerCustomComponent("zoocraft:resident_mailbox", mailboxComponent(mailboxMenu, homeRemoved)); // a resident's home (0.1.182): often outside every park, so no park scope
  blockRegistry.registerCustomComponent("zoocraft:melder", melderComponent()); // Darian's Melder (0.1.315): anywhere, so no park scope
  itemRegistry.registerCustomComponent("zoocraft:book_of_melding", meldingBookComponent()); // its page of recipes, anywhere
  blockRegistry.registerCustomComponent("zoocraft:relic", relicComponent()); // the statue's blocks (0.1.344): taken in the cave, taken down at home; in no park
  blockRegistry.registerCustomComponent("zoocraft:acurite", acuriteComponent()); // the moon's Acurite: back to rock away from the frequency, its mining written down (0.1.355)
  blockRegistry.registerCustomComponent("zoocraft:incubator", incubatorComponent()); // the Acufend Incubator: the Mysterious Egg warms in it (0.1.355): anywhere, so no park scope
  blockRegistry.registerCustomComponent("zoocraft:mega_tnt", megaTntComponent()); // Tim's Mega TNT (0.1.335): lit like TNT, anywhere, so no park scope
  blockRegistry.registerCustomComponent("zoocraft:hanvil_and_hammer", hanvilComponent()); // Han Lock's Hanvil and Hammer (0.1.305): used by friendship, anywhere, so no park scope
  blockRegistry.registerCustomComponent("zoocraft:volatile_pump", pumpComponent()); // Chasm's Volatile Pump (0.1.292): in the End, so no park scope
  blockRegistry.registerCustomComponent("zoocraft:tackle_box", tackleBoxComponent()); // the Tackle Box (0.1.271): lures on rods, anywhere, so no park scope
  blockRegistry.registerCustomComponent("zoocraft:budding_amethyst", buddingComponent()); // red and blue budding amethyst grow buds (0.1.274): anywhere, so no park scope
  blockRegistry.registerCustomComponent("zoocraft:amethyst", amethystComponent()); // red and blue amethyst drop as the game's (0.1.274): anywhere
  blockRegistry.registerCustomComponent("zoocraft:diamond_shards", diamondShardsComponent()); // Diamond Shards drop a shard (0.1.276): anywhere
  blockRegistry.registerCustomComponent("zoocraft:grip_step", gripStepComponent()); // the Sticky Gauntlets' unseen foothold (0.1.303): one left by a crash goes
  blockRegistry.registerCustomComponent("zoocraft:solute_cauldron", soluteCauldronComponent()); // the Milk Cauldron and the Melding Solute Cauldron (0.1.322; 0.1.331: and the Dragon Seeker Cauldron); in no park
  blockRegistry.registerCustomComponent("zoocraft:goo_cauldron", gooCauldronComponent()); // dip Leather Gauntlets for Sticky ones (0.1.237); in no park
  blockRegistry.registerCustomComponent("zoocraft:sunset_vine", sunsetVineComponent()); // a hung Sunset Vine takes the next colour down (0.1.234); in no park
  blockRegistry.registerCustomComponent("zoocraft:disposery", disposeryComponent()); // its store entity (0.1.245): anywhere, so no park scope
  blockRegistry.registerCustomComponent("zoocraft:diamond_shulker", diamondBoxComponent()); // the Rabbit King's prize (0.1.386)
  blockRegistry.registerCustomComponent("zoocraft:fire_quartz_block", fireQuartzComponent()); // a furnace on a Fire Quartz Block needs no fuel (0.1.394): anywhere, so no park scope
  blockRegistry.registerCustomComponent("zoocraft:bow_case", bowCaseComponent()); // Guido's collection (0.1.261): it checks his house itself
  blockRegistry.registerCustomComponent("zoocraft:work_anchor", workAnchorComponent(workMenu)); // a resident's work site (0.1.224): outside every park, so no park scope
  blocks.registerCustomComponent("zoocraft:bank", bankComponent(bankMenu));
  blocks.registerCustomComponent("zoocraft:tour_desk", tourDeskComponent(tourMenu));
  blocks.registerCustomComponent("zoocraft:expedition_platform", platformComponent(rideMenu));
  // The Noticeboard (0.1.176): the caretaker's board, the old park's claim and the park's tutorial (ui/parkMenu.js).
  blocks.registerCustomComponent("zoocraft:noticeboard", {
    onPlayerInteract: (e) => {
      const player = e.player;
      const block = e.block;
      if (player) runLater(() => noticeboardMenu(player, block));
    },
  });
  blocks.registerCustomComponent("zoocraft:entrance_gate", gateComponent());
  blocks.registerCustomComponent("zoocraft:entrance_gate_part", gatePartComponent());

  registerCommands(init);
});

// A fish bucket emptied into an aquarium (0.1.119): the fish joins the tank's school of its kind (animals.js
// fishFromBucket decides; a fish that appears anywhere else is left alone).
world.afterEvents.entitySpawn.subscribe(({ entity, cause }) => {
  if (cause === "Loaded" || !speciesForWild(entity.typeId)?.school) return;
  runLater(() => {
    try {
      fishFromBucket(entity);
    } catch (err) {
      reportError("fishFromBucket", err);
    }
  });
});

// Endermen spawning on a Chorus Meadow's ground are sent away (0.1.142, world/meadow.js).
watchMeadowSpawns();

// A wild horse or donkey offers a ride whatever the player holds (0.1.175: the game's rideable and tamemount). Should a
// carrier used on one mount the player instead of reaching the catch below (the test server's simulated player was put
// on its back, no interaction event reaching the script), a player on a wild one with an empty carrier in hand is set
// down and the carrier tried on it, as on any other animal. Never a tamed one, nor any other mount.
function crateMounts() {
  for (const player of onlinePlayers()) {
    let mount;
    try {
      mount = player.getComponent("minecraft:riding")?.entityRidingOn;
    } catch {
      continue;
    }
    if (!mount?.isValid) continue;
    const species = speciesForWild(mount.typeId);
    const held = heldItem(player)?.typeId;
    const carrier = held ? carrierByItem(held) : undefined;
    if (!(species?.run || species?.wildMount) || !carrier || carrier.full || (mount.getComponent("minecraft:is_tamed") && !species.freeTamed && !(species.wildMount && species.bornTamed))) continue; // llamas too (0.1.193); the skeleton horse and camel husk, tame from birth (0.1.198)
    try {
      mount.getComponent("minecraft:rideable")?.ejectRider(player);
    } catch {
      continue;
    }
    withPark(parkOf(player), () => mount.isValid && !catchCooldown(player) && pack(player, mount));
  }
}

// The Disposery (0.1.245): sneak and use for its Dispose page, two hits to pick it up.
wireDisposery();

// Guido's Bow Case and what ZooCraft's bows add to an arrow (0.1.261).
wireBowCase();
wireDiamondBox();
wireSlap(ENTITIES.resident, residentAt); // 0.1.378: a hit on Ron for Sheila
wireMelder(); // 0.1.315: a Melder's store is named as it loads; two hits pick a Melder up
wireHanvil(); // 0.1.309: two hits pick a Hanvil up; Han brings his own to his house
wireBowShots();

// ZooCraft's fishing rods (0.1.269): a bobber caught in a block or on a mob, and any left from before a reload.
wireRods();

// The sea portal (0.1.272): a broken frame puts its portal out.
wirePortals();
wireRealm(); // 0.1.381: a contest portal goes out when its frame of Bunny Blocks is broken
wireRace(); // 0.1.382: the king takes a ticket and starts stage 1
wireVoidDragon(); // 0.1.318: blows to the Void Dragon and its eyes, and a player's death in its fight
wireBeef(); // 0.1.317: the hung Giant Beef comes down whole
wireFossils(); // 0.1.393: two hits pick a standing fossil up
wireRhynos();
wireElection(); // 0.1.400: the ballot and the result in the white house's library
wireSilex(); // 0.1.395: a Silex portal goes out when its frame of Fire Quartz Blocks is broken
wireSports(); // 0.1.407: a sports portal goes out when its frame of Stripped Oak Wood is broken
wireBasketball(); // 0.1.408: the Lions' Den is built with the clubhouse; a hit on the rival is a reach for the ball
wireDodgeball(); // 0.1.409: the Crucible is built with the clubhouse
wireKickball(); // 0.1.410: and the Sandlot
wireFlag(); // 0.1.411: and the Vale
wireVolley(); // 0.1.412: and the Cove
wireSoccer(); // 0.1.413: and the Emerald
wireHockey(); // 0.1.414: and Frostfall
wireFootball(); // 0.1.415: and the Lantern Bowl
wireVoidPortals(); // 0.1.316: a Void Portal whose frame is broken goes out
wireAcufend(); // 0.1.341: an Acufend portal whose frame is broken goes out
wireHammer(); // 0.1.354: the Frequency Hammer's swing at a block and its use in the air
wireKong(); // 0.1.343: blows to Augustus Kong (never his last point of health: that beats him)
wireExpedition(); // 0.1.344: Dr. Foss's expedition: home with the statue, blows to the Frequency Friends, the statue's blocks broken

// Red and blue amethyst (0.1.274): a bud or cluster pops off when the block it grows from is broken or blown up.
wireAmethyst();

// Diamond Shards (0.1.276): they pop off when the block they grow from is broken or blown up.
wireDiamonds();

// The Volatile Totems (0.1.291): the Nether portals players go through are remembered for the Totem of Nether.
wireVoid();
wirePotions(); // 0.1.330: the advanced potions' events (milk, the poison's stings, the game's bow)
wireConcert(); // 0.1.374: Zach's show counts the player's Guitar notes
wireGuitar(); // 0.1.373: a left click with the Guitar changes its note
wireShapeshift(); // 0.1.331: the dragon shape's events (the fire on a swing, the sneak key)
wireTimeWand(); // 0.1.332: dying lets time run again
// The Volatile Pump (0.1.292): only its owner breaks it.
wirePump();
wireLab(); // 0.1.297: the Skeleton Scientist's laboratories

// The Shark People of the mythic towns (0.1.278): a death holds that place empty till the next day; a word when hurt.
wireTowns();

// Entity interactions: catching wild animals, playing with and inspecting zoo animals.
world.beforeEvents.playerInteractWithEntity.subscribe((e) => {
  const held = e.itemStack?.typeId;
  const target = e.target;
  const player = e.player;
  const carrier = held && carrierByItem(held);
  // The park the action is for: the animal's own (a zoo animal, through its record), else the player's.
  const animalPark = () => (isZooAnimal(target) ? parkOfRecord(animalFromEntity(target)) : undefined);
  const scoped = (fn) => () => withPark(animalPark() ?? parkOf(player), fn);
  // A Frequency Friend (0.1.340): a word in chat for a player with the vision, and nothing else for anyone.
  // 0.1.372: a hug, for a player Zach has told of the wardens: sneaking, an empty hand, on any mob
  if (hugTry(player, target, held)) {
    e.cancel = true;
    runLater(() => target.isValid && hug(player, target));
    return;
  }
  if (mountTry(target, held)) {
    e.cancel = true;
    runLater(() => target.isValid && putMountOn(player, target)); // 0.1.397: Amanda's Fire Quartz Mount on a Drill Beak Rhyno
    return;
  }
  if (target.typeId === ENTITIES.rabbitPerson) {
    e.cancel = true;
    runLater(() => target.isValid && talkToRabbit(player, target)); // 0.1.381: the contest realm's king and crowd
    return;
  }
  if (target.typeId === ENTITIES.buskStand) {
    e.cancel = true;
    runLater(() => chickenShop(player)); // 0.1.370: Zach's fried chicken, at his stand
    return;
  }
  if (target.typeId === "zoocraft:frequency_friend") {
    e.cancel = true;
    runLater(() => ambushInteract(player, target) || friendInteract(player, target)); // 0.1.344: or one come for the statue
    return;
  }
  // The Full Healing Serum on a living thing (0.1.250): its own use, before anything else that entity offers.
  if (held === ITEMS.healingSerum && healable(target)) {
    e.cancel = true;
    runLater(() => useHealingSerumOn(player, target));
    return;
  }
  // The Passivity Serum on a mob (0.1.163): the serum's own use (animals/mobs.js).
  if (held === ITEMS.passivitySerum && serumTarget(target)) {
    e.cancel = true;
    runLater(() => withPark(parkOf(player), () => target.isValid && !catchCooldown(player) && useSerum(player, target)));
    return;
  }
  if (carrier && !carrier.full && speciesForWild(target.typeId)) {
    e.cancel = true;
    runLater(scoped(() => target.isValid && !catchCooldown(player) && pack(player, target)));
    return;
  }
  // An empty carrier on one of the park's own animals picks it up again (an escapee, or a move).
  if (carrier && !carrier.full && isZooAnimal(target)) {
    e.cancel = true;
    runLater(scoped(() => target.isValid && !catchCooldown(player) && repack(player, target)));
    return;
  }
  if (isToyEntity(target)) {
    e.cancel = true;
    runLater(() => {
      if (!target.isValid) return;
      atBlock(target.dimension.getBlock(target.location) ?? { dimension: target.dimension, location: target.location }, player, () => {
        if (!can(player, "care")) return message(player, denyText("care"));
        pickUpToy(player, target);
      });
    });
    return;
  }
  // The frozen or exhibited wizard (0.1.319): his story, the choice, his plea.
  if (target.typeId === ENTITIES.damien) {
    e.cancel = true;
    runLater(() => target.isValid && damienTalk(player));
    return;
  }
  // One of the Shark People in a mythic town (0.1.278): a word from them in chat, now and then a gift.
  if (target.typeId === ENTITIES.sharkFolk) {
    e.cancel = true;
    runLater(() => target.isValid && talkToFolk(player, target));
    return;
  }
  // A resident (0.1.182): their page, with a word from them (0.1.217: now and then about their day). 0.1.223 (stage C):
  // their menu: Talk, Give a Gift, Follow Me and the rest (ui/residentMenu.js), with a word from them at the top.
  if (target.typeId === ENTITIES.resident) {
    e.cancel = true;
    const sneakGift = player.isSneaking && e.itemStack ? { typeId: e.itemStack.typeId, nameTag: e.itemStack.nameTag, enchanted: enchantedOf(e.itemStack) } : undefined;
    runLater(() => {
      if (!target.isValid) return;
      const rec = residentAt(target);
      if (rec && isCureUse(held, rec.id)) return usePotionOn(player, target); // 0.1.299: the Potion of Life on Subject 10
      if (rec && residentById(rec.id) && sneakGift) return quickGift(player, rec.id, sneakGift); // 0.1.302: sneak + use gives what's in the hand
      if (rec && residentById(rec.id)) residentMenu(player, rec.id);
    });
    return;
  }
  if (target.typeId === ENTITIES.guest) {
    e.cancel = true;
    runLater(() => {
      if (!target.isValid) return;
      atBlock({ dimension: target.dimension, location: target.location }, player, () => {
        const r = ratingNow();
        talk(player, target, r.complaint, r.services.detail);
      });
    });
    return;
  }
  if (target.typeId === ENTITIES.keeper) {
    e.cancel = true;
    runLater(scoped(() => target.isValid && talkToKeeper(player, target)));
    return;
  }
  // A water bucket on a shown zoo fish (0.1.121): the fish leaves its school in a fish bucket (animals.js bucketOut);
  // the game's own pickup knows only its own fish types, so the script does it.
  if (held === "minecraft:water_bucket" && bucketFor(target.typeId)) {
    e.cancel = true;
    runLater(scoped(() => target.isValid && bucketOut(player, target)));
    return;
  }
  if (target.typeId === ENTITIES.tourGuide) {
    e.cancel = true;
    runLater(scoped(() => target.isValid && talkToGuide(player, target)));
    return;
  }
  // Shears or an empty bucket on a zoo animal (0.1.168): the game's own shearing and milking, for those who may care for the
  // park's animals.
  if ((held === "minecraft:shears" || held === "minecraft:bucket") && isZooAnimal(target) && !withPark(animalPark() ?? parkOf(player), () => can(player, "care"))) {
    e.cancel = true;
    runLater(scoped(() => message(player, denyText("care"))));
    return;
  }
  if (isZooAnimal(target)) {
    // A vanilla name tag renames the animal; the name goes into its record once the game applies it.
    if (held === "minecraft:name_tag") {
      if (!withPark(animalPark() ?? parkOf(player), () => can(player, "care"))) {
        e.cancel = true;
        runLater(scoped(() => message(player, denyText("care"))));
        return;
      }
      system.runTimeout(
        scoped(() => {
          const a = target.isValid ? animalFromEntity(target) : undefined;
          if (a && target.nameTag && target.nameTag !== a.name) renameAnimal(a, target.nameTag, player);
        }),
        2,
      );
      return;
    }
    if (held === ITEMS.clipboard) {
      e.cancel = true;
      runLater(scoped(() => openFromEntity(player, target)));
    } else if (!held) {
      e.cancel = true;
      runLater(scoped(() => target.isValid && play(player, target)));
    } else if (target.typeId === "zoocraft:void_ray") {
      e.cancel = true; // a zoo ray carries riders only from the Expedition Platform (visitors/rides.js)
    }
  }
});

// An empty bucket pointed at Clear Lava scoops it up (it's a block, so the bucket can't on its own).
// The click can arrive as a plain use or as a use on the block behind the lava.
// Garnet armor is as tough as diamond (0.1.235): the game gives custom armor no toughness, so the blow is eased first.
world.beforeEvents.entityHurt.subscribe((e) => {
  try {
    garnetHurt(e);
  } catch (err) {
    reportError("garnetHurt", err);
  }
  try {
    gooHurt(e); // goo breaks a fall (0.1.252: it used Slow Falling for this)
  } catch (err) {
    reportError("gooHurt", err);
  }
  try {
    hammerHurt(e); // the Frequency Hammer's launch and slam: the fall does no harm (0.1.354)
  } catch (err) {
    reportError("hammerHurt", err);
  }
  try {
    gauntletHurt(e); // a climber's fall counts from where they let go (0.1.251)
  } catch (err) {
    reportError("gauntletHurt", err);
  }
  try {
    ashHurtBefore(e); // Ash's Wither Star Necklace: the damage its wearer took, added to their next hit (0.1.304)
  } catch (err) {
    reportError("ashHurtBefore", err);
  }
});
world.afterEvents.entityHurt.subscribe((e) => {
  try {
    ashHurtAfter(e); // ... and kept as they take it
  } catch (err) {
    reportError("ashHurtAfter", err);
  }
});
// Explosive Arrows (0.1.306): an arrow fired with them in the off hand is armed, and blows up where it lands.
world.afterEvents.entitySpawn.subscribe((e) => {
  try {
    prizeItemSpawn(e); // a village's Frequency Hammer out of its frame: taken (0.1.354)
  } catch (err) {
    reportError("prizeItemSpawn", err);
  }
  try {
    frequencyStickSpawn(e); // Dr. Foss's stick, thrown (0.1.338)
  } catch (err) {
    reportError("frequencyStickSpawn", err);
  }
  try {
    explosiveArrowSpawn(e);
  } catch (err) {
    reportError("explosiveArrowSpawn", err);
  }
});
world.afterEvents.projectileHitBlock.subscribe((e) => {
  try {
    explosiveArrowHitBlock(e);
  } catch (err) {
    reportError("explosiveArrowHitBlock", err);
  }
  try {
    frequencyStickHit(e); // Dr. Foss's stick goes off where it lands (0.1.338)
  } catch (err) {
    reportError("frequencyStickHit", err);
  }
  try {
    megaTntArrow(e); // a burning arrow lights Mega TNT (0.1.335)
  } catch (err) {
    reportError("megaTntArrow", err);
  }
});
world.afterEvents.projectileHitEntity.subscribe((e) => {
  try {
    frequencyStickHit(e);
  } catch (err) {
    reportError("frequencyStickHit", err);
  }
  try {
    explosiveArrowHitEntity(e);
  } catch (err) {
    reportError("explosiveArrowHitEntity", err);
  }
});

// Mega TNT (0.1.335) caught in any blast is lit with a short fuse, not blown to bits.
world.beforeEvents.explosion.subscribe((e) => {
  try {
    megaTntExplosion(e);
  } catch (err) {
    reportError("megaTntExplosion", err);
  }
});

// The Frequency Friends' tree house village (0.1.347): while it stands, its blocks can't be broken, blown up or
// stripped with an axe (each goes back to what was there when it comes down).
world.beforeEvents.playerBreakBlock.subscribe((e) => {
  try {
    villageBreakBefore(e);
  } catch (err) {
    reportError("villageBreak", err);
  }
});
world.beforeEvents.explosion.subscribe((e) => {
  try {
    villageBlastBefore(e);
  } catch (err) {
    reportError("villageBlast", err);
  }
});
world.beforeEvents.playerInteractWithBlock.subscribe((e) => {
  try {
    villageInteractBefore(e);
  } catch (err) {
    reportError("villageInteract", err);
  }
});

// 0.1.381: a Flint and Steel on a Bunny Block lights the frame it is part of (no fire on the fur)
world.beforeEvents.playerInteractWithBlock.subscribe((e) => {
  try {
    if (lightBunnyFrame(e)) e.cancel = true;
    else if (lightFireQuartzFrame(e)) e.cancel = true; // 0.1.395: a frame of Fire Quartz Blocks, to Silex
    else if (lightSportsFrame(e)) e.cancel = true; // 0.1.407: a frame of Stripped Oak Wood, to the Sports dimension (once Don L. has told his dream)
    else if (rhynoDrillBefore(e)) e.cancel = true; // 0.1.397: a rider's use on a block: the Drill Beak Rhyno drills
    else if (libraryUseBefore(e)) e.cancel = true; // 0.1.399: the white house's lectern is the library
    else if (scorerUseBefore(e)) e.cancel = true; // 0.1.408: the lectern in the Lions' Den is the scorer's table
    else if (dodgeUseBefore(e)) e.cancel = true; // 0.1.409: and the one in the Crucible
    else if (kickUseBefore(e)) e.cancel = true; // 0.1.410: and the one in the Sandlot
    else if (flagUseBefore(e)) e.cancel = true; // 0.1.411: and the one in the Vale
    else if (volleyUseBefore(e)) e.cancel = true; // 0.1.412: and the one in the Cove
    else if (soccerUseBefore(e)) e.cancel = true; // 0.1.413: and the one in the Emerald
    else if (hockeyUseBefore(e)) e.cancel = true; // 0.1.414: and the one at Frostfall
    else if (footballUseBefore(e)) e.cancel = true; // 0.1.415: and the one in the Lantern Bowl
  } catch (err) {
    reportError("bunnyFrame", err);
  }
});
world.beforeEvents.playerInteractWithBlock.subscribe((e) => {
  try {
    garnetUseBefore(e);
  } catch (err) {
    reportError("garnetUse", err);
  }
});
world.afterEvents.playerInteractWithBlock.subscribe((e) => {
  try {
    garnetUseAfter(e);
  } catch (err) {
    reportError("garnetUse", err);
  }
});

world.beforeEvents.itemUse.subscribe((e) => {
  if (e.itemStack?.typeId === "minecraft:bucket" && (scoopClearLava(e.source, lavaPoured) || scoopGoo(e.source))) e.cancel = true; // goo too (0.1.237)
});
world.beforeEvents.playerInteractWithBlock.subscribe((e) => {
  if (e.itemStack?.typeId === "minecraft:bucket" && (scoopClearLava(e.player, lavaPoured) || scoopGoo(e.player))) e.cancel = true;
  else if (gooIntoCauldron(e.player, e.block, e.itemStack)) e.cancel = true; // a Goo Bucket fills an empty cauldron (0.1.237)
  else if (soluteInteract(e.player, e.block, e.itemStack)) e.cancel = true; // a Milk Bucket into an empty cauldron, or onto a full Goo Cauldron: Melding Solute (0.1.322); Shifting Dragons onto a full Goo Cauldron: Dragon Seeker (0.1.331)
  else if (gripClick(e.player, e.block)) e.cancel = true; // Sticky Gauntlets take hold of the wall (0.1.251)
});
// Water (or anything else) put down from a bucket next to Clear Lava: the lava re-checks itself.
world.afterEvents.playerInteractWithBlock.subscribe((e) => {
  if (!e.beforeItemStack?.typeId.endsWith("bucket")) return;
  const f = String(e.blockFace).toLowerCase();
  const d = { up: [0, 1, 0], down: [0, -1, 0], north: [0, 0, -1], south: [0, 0, 1], west: [-1, 0, 0], east: [1, 0, 0] }[f] ?? [0, 0, 0];
  const l = e.block.location;
  flowAround(e.block.dimension, { x: l.x + d[0], y: l.y + d[1], z: l.z + d[2] });
});

world.afterEvents.entityLoad.subscribe(({ entity }) => {
  trackToy(entity);
  if (!isTourGuest(entity.id) && !isRideGuest(entity.id) && !isFan(entity.id) && !isConcertGuest(entity.id)) guestLoaded(entity); // a guest behind a Tour Guide or on a ray is that module's
  keeperLoaded(entity);
  residentLoaded(entity); // a resident's body from before a reload goes (0.1.182)
  tourLoaded(entity);
  rideLoaded(entity);
});
world.afterEvents.entityDie.subscribe(({ deadEntity }) => {
  try {
    visionDeath(deadEntity); // Transcending Vision ends with a death, as any effect does (0.1.338)
  } catch (err) {
    reportError("visionDeath", err);
  }
  toyGone(deadEntity);
  residentDied(deadEntity); // a resident's body lost after all: back in bed (0.1.220)
});
// A wild Void Ray taking to its feeder (its tameable component's tame_event) tells the feeder.
world.afterEvents.dataDrivenEntityTrigger.subscribe(
  ({ entity, eventId }) => {
    if (eventId === "zoocraft:on_tame") tamedRay(entity);
  },
  { entityTypes: ["zoocraft:wild_void_ray"], eventTypes: ["zoocraft:on_tame"] },
);

world.afterEvents.playerBreakBlock.subscribe((e) => {
  try {
    relicBroken(e); // 0.1.337: now and then a find in natural stone, anywhere
  } catch (err) {
    reportError("relicBroken", err);
  }
  atBlock(e.block, e.player, () => {
    flowAround(e.dimension, e.block.location); // Clear Lava beside it flows into the gap
    blockChanged(e.dimension.id, e.block.location);
    pathsDirty(e.dimension.id, e.block.location);
    staffBlockChanged(e.dimension.id, e.block.location);
    shopBlockChanged(e.dimension.id, e.block.location);
    houseBlockChanged(e.dimension.id, e.block.location); // a Mob House's hall (0.1.163)
    fenceBlockChanged(e.dimension.id, e.block.location); // End Fences beside it drop their arm
    homeBlockChanged(e.dimension.id, e.block.location); // a resident's house or its path (0.1.182)
    siteBlockChanged(e.dimension.id, e.block.location); // a resident's work site (0.1.224)
  });
});
world.afterEvents.playerPlaceBlock.subscribe((e) => {
  try {
    relicPlaced(e); // 0.1.337: a natural stone set down by a player never gives a find
  } catch (err) {
    reportError("relicPlaced", err);
  }
  atBlock(e.block, e.player, () => {
    flowAround(e.dimension, e.block.location); // a block put into flowing Clear Lava cuts it off
    blockChanged(e.dimension.id, e.block.location);
    pathsDirty(e.dimension.id, e.block.location);
    staffBlockChanged(e.dimension.id, e.block.location);
    shopBlockChanged(e.dimension.id, e.block.location);
    houseBlockChanged(e.dimension.id, e.block.location); // a Mob House's hall (0.1.163)
    fenceBlockChanged(e.dimension.id, e.block.location); // End Fences beside it reach out to it
    homeBlockChanged(e.dimension.id, e.block.location); // a resident's house or its path (0.1.182)
    siteBlockChanged(e.dimension.id, e.block.location); // a resident's work site (0.1.224)
    if (e.block.typeId === BLOCKS.residentMailbox) homePlaced(e.player, e.block);
    if (e.block.typeId === BLOCKS.workAnchor) anchorPlaced(e.player, e.block);
    siteBlockPlaced(e.dimension.id, e.block.location, e.block.typeId); // a sapling on a woodlot's floor (0.1.225)
    if (e.block.typeId === BLOCKS.staffRoom) roomPlaced(e.player, e.block);
    if (e.block.typeId === BLOCKS.giftShop) shopPlaced(e.player, e.block);
    if (e.block.typeId === BLOCKS.mobHouse) housePlaced(e.player, e.block);
    if (e.block.typeId === BLOCKS.tourDesk) deskPlaced(e.player, e.block);
    if (e.block.typeId === BLOCKS.platform) platformPlaced(e.player, e.block);
    if (e.block.typeId === BLOCKS.bank) bankPlaced(e.player, e.block);
  });
});

// Joining: every player is noted (so an owner can set roles for offline players), a park's members hear their role
// in each park they belong to, and a player who belongs to no park gets one Park Deed the first time they join
// (0.1.114: whether or not the world has a park already; one park an owner, any number a world).
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  streamSpawn(player); // 0.1.367: Austin the resident's stream scene cut short by leaving the world is lifted
  camSpawn(player); // 0.1.366: a Prank Cam view cut short by leaving the world is lifted
  wandSpawn(player); // 0.1.320: a Freezing Wand hold cut short by leaving the world is lifted
  visionSpawn(player); // 0.1.338: back with Transcending Vision left, back in its haze
  if (!initialSpawn) return;
  notePlayer(player);
  grandfatherPlayer(player); // 0.1.117: the first join since the Field Journal became each player's own
  const mine = parksOf(player);
  for (const park of mine) {
    const several = mine.length > 1 || !memberOfAny(player);
    message(player, `${several ? `§6${parkName(park)}: §f` : ""}${welcomeText(roleOf(player.id, park), park.settings)}`);
    // 0.1.106 (Austin: "The zoo should just be where aluminum fences enclose"): a park from before 0.1.101 kept a
    // 500-block circle until it was fenced. Its record still says so; the first member in hears it once, then it's gone.
    if (park.radius !== undefined) {
      delete park.radius;
      delete park.needsFence;
      db.put("park", park);
      if (parkEdge(park) !== "fence") message(player, "§eThe park is only the ground inside its Aluminum Fence now: §fthe 500-block circle is gone, so it has no ground until a fence closes round the Park Deed's spot. Exhibits outside a fence still work for their animals; guests reach them again once the fence is round them.");
    }
  }
  if (mine.length) return;
  // 0.1.176: a world with an old park nobody has claimed (the starter world's) says where it is.
  const oldPark = oldParkWelcome(player);
  if (oldPark) message(player, oldPark);
  // 0.1.177: the first join by the starter world's spawn: set down outside the old park's gate, facing it.
  if (oldPark && !db.get("players", player.id)?.gotDeed) faceOldParkGate(player);
  const others = db.col("park").size > 0;
  if (others) message(player, "§6Welcome to ZooCraft! §fThis world has a zoo already; its owner can make you a keeper or manager from the Park Ledger, or claim a park of your own with a Park Deed outside its fence.");
  if (db.get("players", player.id)?.gotDeed) return;
  db.put("players", { ...db.get("players", player.id), id: player.id, gotDeed: true });
  player.getComponent("minecraft:inventory")?.container?.addItem(new ItemStack(ITEMS.parkDeed, 1));
  if (!others) message(player, oldPark ? "§6Welcome to ZooCraft! §fClaim the old park at its Noticeboard, or use the Park Deed to start a park of your own somewhere else." : "§6Welcome to ZooCraft! §fUse the Park Deed to claim your wildlife park.");
});

world.afterEvents.worldLoad.subscribe(() => {
  const loadStart = Date.now();
  initEndFence((id) => world.getDimension(id));
  try {
    const errors = validateData();
    for (const err of errors) log(`DATA ERROR: ${err}`);
    initExhibits();
    initAnimals();
    initNursery();
    initFlamingos();
    initZebras();
    initPredators();
    initMobs(); // the spawn guard and the mobs' hurt sounds (0.1.163)
    initFarm(); // the zoo sheep's shearing kept on their records (0.1.168)
    initCats(); // a zoo ocelot's or cat's trust kept on its record (0.1.189)
    initPaddock(); // a horse's or donkey's grooming kept on its record (0.1.175)
    initLlamas(); // a llama's carpet kept on its record, and handed back when shears take it off (0.1.193)
    initAllays(); // an amethyst shard on a dancing zoo allay: it splits in two (0.1.194)
    initCamels(); // a wild camel's own sitting heard, for the Field Journal's kneel (0.1.181)
    initTurtles(); // a wild sea turtle's own nesting heard, for the Field Journal (0.1.183)
    initLions();
    initTigers();
    initCrocs();
    initWeather(); // the weather as each change is heard, for the residents' days (0.1.222)
    initSharks();
    initPolarBears(); // a wild polar bear hurt stops going to a thrown fish (0.1.174)
    initGorillas();
    initGrazers();
    initBoars();
    initSnails();
    initCrabs();
    initStarbacks();
    initVisitors();
    initTutorial();
    initOldParks();
    initStaff();
    initZookeepers(); // 0.1.361: the named zookeepers
    setStaffHooks({ talk: (player, k) => (getResident(k.zoo) ? (residentMenu(player, k.zoo), true) : false) });
    initTours();
    initGoals(); // 0.1.258: the residents' goals that take time (streaks, zoo problems)
    initRides();
    initDiscovery();
    initFence();
    initClearLavaFlow(groundChanged);
    reconcileTransport();
    on("animalOutside", ({ animal, exhibit }) => {
      for (const p of membersOnline(parkOfRecord(exhibit) ?? getPark())) message(p, `§c${animal.name} is outside ${exhibit.name}! Check the fence.`);
    });
    on("animalToHolding", ({ animal, why }) => {
      log(`${animal.name} moved to recovery holding (${why})`);
      if (why !== "unwell") return;
      for (const p of membersOnline(parkOfRecord(animal) ?? getPark())) {
        message(p, `§c${animal.name} was too unwell to stay on show and went to recovery holding. §fA Recovery Station nurses it back; then bring it back from the Park Ledger.`);
      }
    });
    on("openHolding", ({ player }) => forPlayer(player, () => holding(player)));
    on("crateFromDen", ({ player, den }) => crateFromDen(player, den));
    on("openBooth", ({ player, booth }) => boothMenu(player, booth));
    on("openStand", ({ player, stand }) => standMenu(player, stand));
    clearGuests();
    initResidents(); // everyone starts at home; stale bodies go (0.1.182)
  } catch (error) {
    reportError("startup", error);
  }
  setLoadMs(Date.now() - loadStart); // the benchmark readout's start-up time
  loop("clock", 20, 0, tickClock);
  loop("hud", 10, 3, tickHud);
  loop("watch", 100, 5, watch);
  loop("validate", 40, 7, serviceValidations);
  loop("save", 200, 11, () => db.checkpoint());
  loop("tutorial", 40, 13, () => forEachPark(tickTutorial));
  loop("oldparks", 200, 37, tickOldParks); // 0.1.176: an old park's wild rabbits, while its tutorial needs one
  loop("expedition", 40, 27, () => forEachPark(tickExpedition));
  loop("conservation", 40, 35, () => forEachPark(tickConservation));
  loop("guests", 40, 17, () => forEachPark(tickGuests));
  loop("journeys", 1, 6, tickJourneys);
  loop("paths", 40, 19, () => forEachPark(tickPaths));
  loop("fence", 20, 25, tickFence);
  loop("staff", 40, 23, () => forEachPark(tickStaffRound));
  loop("tours", 40, 21, () => forEachPark(tickTours));
  loop("tourwalk", 1, 8, tickTourWalk);
  loop("austinstream", 2, 1, tickStream); // 0.1.367: Austin the resident's stream scene, and his days at the gate when banned
  loop("streamerpro", 20, 7, tickStreams); // 0.1.368: StreamerPro streams, a beat at a time
  loop("camviews", 2, 0, tickCamViews); // 0.1.366: a VR Headset's view follows the player's look
  setExtraSpots(buskSpots);
  loop("zachconcert", 20, 13, tickConcert); // 0.1.374: Zach's show with the player ends at dawn or when they wander off
  loop("hugs", 20, 9, tickHugs); // 0.1.372: notes rise from a hugged warden while it sings
  loop("carrothop", 2, 1, tickHopping); // 0.1.379: Carrot hops about with the rabbits in their exhibit
  loop("teddyspeech", 2, 1, tickSpeech); // 0.1.398: Teddy speaks in the town by day
  loop("whitehouse", 100, 37, tickWhiteHouse); // 0.1.399: a white house the player builds is found by itself
  loop("election", 100, 61, tickElection); // 0.1.400: the campaign, the polls, the count, the president at work
  loop("carrie", 20, 7, tickCarrie); // 0.1.401: her lantern's light, and the sunset walk looked for
  loop("trinkets", 20, 13, tickTrinkets); // 0.1.402: what a held trinket gives
  loop("zachbusk", 2, 0, tickBusking); // 0.1.370: Zach sings on the zoo paths at night, his guitar case and fried chicken beside him
  loop("austinshow", 2, 1, tickAustinShow); // 0.1.365: Austin the resident's selfie stick, stream lines and crowd
  loop("rides", 40, 22, () => forEachPark(tickRides));
  loop("ridefly", 1, 9, tickRideFly);
  loop("ridesafety", 5, 12, tickRideSafety);
  loop("mounts", 1, 10, () => tickMounts(system.currentTick));
  loop("cities", 200, 33, () => tickCitySpawns(system.currentTick));
  loop("discovery", 10, 29, tickDiscovery);
  loop("prance", 10, 31, () => tickPrance(system.currentTick));
  loop("lavaswim", 1, 2, () => tickLavaSwim(system.currentTick));
  loop("flight", 1, 4, () => tickFlight(system.currentTick));
  loop("mobflight", 1, 5, () => tickMobFlight(system.currentTick));
  loop("rift", 10, 33, () => tickRift(system.currentTick));
  loop("night", 10, 39, () => tickNight(system.currentTick));
  loop("raccoons", 10, 41, () => tickRaccoons(system.currentTick));
  loop("raccoonmove", 1, 14, tickRaccoonMoves);
  loop("flamingos", 10, 43, () => tickFlamingos(system.currentTick));
  loop("flamingomove", 1, 16, tickFlamingoMoves);
  loop("zebras", 10, 45, () => tickZebras(system.currentTick));
  loop("zebramove", 1, 18, tickZebraMoves);
  loop("predators", 10, 47, () => tickPredators(system.currentTick));
  loop("lions", 10, 49, () => tickLions(system.currentTick));
  loop("lionmove", 1, 20, tickLionMoves);
  loop("tigers", 10, 51, () => tickTigers(system.currentTick));
  loop("tigermove", 1, 22, tickTigerMoves);
  loop("tigerturns", 40, 53, tickTurns);
  loop("crocs", 10, 57, () => tickCrocs(system.currentTick));
  loop("crocmove", 1, 24, tickCrocMoves);
  loop("sharks", 10, 75, () => tickSharks(system.currentTick));
  loop("sharkmove", 1, 38, tickSharkMoves);
  loop("polarbears", 10, 139, () => tickPolarBears(system.currentTick)); // 0.1.174: 2 ticks after predators.js (its strike's timing)
  loop("polarbearmove", 1, 137, tickPolarBearMoves);
  loop("redpandas", 10, 59, () => tickRedPandas(system.currentTick));
  loop("redpandamove", 1, 26, tickRedPandaMoves);
  loop("gorillas", 10, 61, () => tickGorillas(system.currentTick));
  loop("gorillamove", 1, 28, tickGorillaMoves);
  loop("owls", 10, 63, () => tickOwls(system.currentTick));
  loop("owlmove", 1, 30, tickOwlMoves);
  loop("grazers", 10, 65, () => tickGrazers(system.currentTick));
  loop("grazermove", 1, 32, tickGrazerMoves);
  loop("geckos", 10, 67, () => tickGeckos(system.currentTick));
  loop("geckomove", 1, 34, tickGeckoMoves);
  loop("boars", 10, 69, () => tickBoars(system.currentTick));
  loop("boarmove", 1, 36, tickBoarMoves);
  loop("moths", 10, 71, () => tickMoths(system.currentTick));
  loop("mothmove", 1, 38, tickMothMoves);
  loop("beetles", 10, 73, () => tickBeetles(system.currentTick));
  loop("beetlemove", 1, 40, tickBeetleMoves);
  loop("hoppers", 10, 75, () => tickHoppers(system.currentTick));
  loop("hoppermove", 1, 42, tickHopperMoves);
  loop("snails", 10, 77, () => tickSnails(system.currentTick));
  loop("snailmove", 1, 44, tickSnailMoves);
  loop("crabs", 10, 79, () => tickCrabs(system.currentTick));
  loop("crabmove", 1, 46, tickCrabMoves);
  loop("chorusmoths", 10, 81, () => tickChorusMoths(system.currentTick));
  loop("chorusmothmove", 1, 48, tickChorusMothMoves);
  loop("starbacks", 10, 83, () => tickStarbacks(system.currentTick));
  loop("starbackmove", 1, 50, tickStarbackMoves);
  loop("rays", 10, 85, () => tickRays(system.currentTick)); // Giant Stingrays down to the sand (0.1.127)
  loop("raymove", 1, 52, tickRayMoves);
  loop("jellies", 10, 87, tickJellies); // a jellyfish's flash when someone swims close (0.1.127)
  loop("catfish", 10, 89, () => tickCatfish(system.currentTick)); // catfish foraging on the floor (0.1.129)
  loop("catfishmove", 1, 54, tickCatfishMoves);
  loop("manatees", 10, 91, () => tickManatees(system.currentTick)); // manatees breathing and grazing (0.1.129)
  loop("manateemove", 1, 56, tickManateeMoves);
  loop("okapis", 10, 99, () => tickOkapis(system.currentTick)); // Lush Okapis browsing, licking clay, nursing (0.1.137)
  loop("molebears", 10, 101, () => tickMolebears(system.currentTick)); // Earth Molebears tunnelling, sniffing, hiding (0.1.138)
  loop("skulkers", 10, 103, () => tickSkulkers(system.currentTick)); // Skulkers listening, walking over to sniff, resting in sculk (0.1.139)
  loop("ancientCities", 20, 107, () => tickAncientCities(system.currentTick)); // a park member walking into an Ancient City (0.1.139)
  loop("unicorns", 10, 113, () => tickUnicorns(system.currentTick)); // Unicorns grazing the glowing flowers, dipping their horns, rearing (0.1.149)
  loop("dragons", 10, 115, () => tickDragons(system.currentTick)); // Dragons flying round their hall, landing to bask, roar and breathe fire (0.1.150)
  loop("dragonmove", 1, 58, () => tickDragonMoves(system.currentTick));
  loop("griffins", 10, 117, () => tickGriffins(system.currentTick)); // Griffins flying round their hall, diving, landing to guard their gold, screech and preen (0.1.151)
  loop("griffinmove", 1, 60, () => tickGriffinMoves(system.currentTick));
  loop("glowhorns", 10, 119, () => tickGlowhorns(system.currentTick)); // Glowhorn Stags grazing, rubbing their antlers, bellowing, showing their glow (0.1.152)
  loop("glowhornmove", 1, 62, () => tickGlowhornMoves(system.currentTick));
  loop("bosses", 2, 64, () => tickBosses(system.currentTick)); // the Giant Yeti's fights: provoked, the moves, angry, tired out (0.1.159)
  loop("lairs", 20, 121, () => tickLairs(system.currentTick)); // the yeti lairs: made in the taigas, found, their yetis kept
  loop("yetis", 10, 123, () => tickYetis(system.currentTick)); // zoo yetis eating, tossing snowballs, roaring, sitting, asleep
  loop("sloths", 10, 127, () => tickSloths(system.currentTick)); // zoo sloths hanging from their beams, eating, raking, yawning (0.1.161)
  loop("slothmove", 1, 66, tickSlothMoves); // Soul Sloths climbing their posts, turning onto the beam, walking to the post (0.1.161)
  loop("voidgrab", 1, 70, tickGrabs); // a wild Voidling walking whom it grabbed to the island's edge (0.1.167)
  loop("drakemove", 1, 68, () => tickDrakeMoves(system.currentTick)); // wild Baby Dragons in the air: circling, diving, gliding home (0.1.162)
  loop("mobsounds", 20, 129, tickMobSounds); // the zoo's zombies groaning, skeletons rattling (0.1.163)
  loop("farm", 100, 133, tickFarm); // the zoo sheep's wool growing back (0.1.168)
  loop("paddock", 20, 141, tickPaddock); // horses and donkeys grazing and galloping (0.1.175)
  loop("cratemounts", 5, 143, crateMounts); // a carrier used on a wild horse or donkey that mounted the player (0.1.175)
  loop("goats", 10, 147, tickGoats); // goats leaping onto their ledges and butting heads (0.1.180)
  loop("goatmove", 1, 0, tickGoatMoves); // the goats' leaps flown a push a tick (0.1.180)
  loop("camels", 20, 149, tickCamels); // camels kneel now and then, into the shade at midday, dust baths on sand (0.1.181)
  loop("camelmove", 1, 0, tickCamelMoves); // the camels walked into the shade a push a tick (0.1.181)
  loop("turtles", 20, 151, tickTurtles); // a sea turtle carrying eggs walked up the beach at night to nest (0.1.183)
  loop("turtlemove", 1, 0, tickTurtleMoves); // the turtles walked up the beach and back a push a tick (0.1.183)
  loop("dolphins", 10, 157, () => tickDolphins(system.currentTick)); // zoo dolphins leaping out of the water now and then (0.1.186)
  loop("dolphinmove", 1, 0, tickDolphinMoves); // their leaps carried along the arc a point a tick (0.1.186)
  loop("parrots", 20, 163, () => tickParrots(system.currentTick)); // zoo parrots dancing to a jukebox and imitating monsters (0.1.188)
  loop("bats", 10, 169, () => tickBats(system.currentTick)); // zoo bats hanging from their roosts and flying off (0.1.194)
  loop("batmove", 1, 0, tickBatMoves); // a bat flown up to its roost a point a tick (0.1.194)
  loop("endermen", 20, 175, tickEndermen); // zoo endermen blinking about their pens now and then (0.1.209)
  loop("allays", 20, 171, tickAllays);
  loop("coppergolems", 20, 173, tickCopperGolems); // a zoo copper golem's record follows its copper, wax and statue (0.1.195) // a zoo allay ready to split in two again once its rest is over (0.1.194)
  loop("catbeds", 40, 167, tickCatBeds); // a zoo cat awake on a bed sits down on its foot now and then (0.1.189)
  loop("homes", 20, 153, tickHomes); // residents' homes checked: room, bed, door, the path to a zoo (0.1.182)
  loop("residents", 20, 151, tickResidents); // residents' days by the time of day, and their bodies near players (0.1.182)
  loop("residentwalk", 1, 0, tickResidentMoves); // residents walked along their way a step a tick (0.1.182)
  loop("protector", 10, 153, tickProtector); // Damien's spells on enemy mobs near him (0.1.329)
  loop("potions", 20, 157, tickPotions); // the advanced potions count down; Demeter's Aura grows plants (0.1.330)
  loop("shapeshift", 2, 159, tickShapeshift);
  loop("timewand", 10, 161, tickTimeWand); // Damien's Wand: effects held at their time (0.1.332) // the dragon shape: riders kept on, lean and fire, landings (0.1.331)
  loop("worksites", 20, 159, () => tickSites(siteBusy)); // residents' work sites measured: fence, gate, chest, ores, the path from home (0.1.224)
  loop("unlocks", 100, 157, tickUnlocks); // Austin's residents unlocked by the zoo's goals, and moving into ON homes (0.1.220)
  loop("mobguard", 100, 131, refreshMobGuard); // where wild monsters may not spawn: the Mob Houses' halls and the pens (0.1.163)
  // The Deep Trench's abyss is made with the world since 0.1.133 (features/ and feature_rules/trench_*): no digging job.
  loop("places", 40, 95, tickPlaces); // the Field Journal's Places: found the Deep Trench (0.1.130)
  loop("diving", 10, 97, tickDivingHelmets); // the Diving Helmet's clear water and night vision (0.1.136)
  loop("obsidian", 10, 104, () => tickObsidianArmor(system.currentTick)); // Obsidian Armor: safe in lava as a set, the helmet's clear view in lava (0.1.158)
  loop("strider", 10, 106, tickLavaStrider); // Lava Strider boots: walking pace in lava (0.1.160)
  loop("lavarays", 40, 125, () => tickLavaRays(system.currentTick)); // Lava Rays put where you can see them in the Lava Falls (0.1.160)
  loop("meadows", 20, 109, tickMeadows); // the End patches' fog, particles, sounds and names (Chorus Meadow 0.1.142, Rift Willows 0.1.143); endermen sent away from the meadows
  loop("goo", 2, 1, tickGoo); // wading through the Exotic Formation's goo (0.1.234), and running out of breath in it (0.1.237)
  loop("goomove", 1, 0, tickGooMove); // the pushes that make goo thick, for the players in it (0.1.252)
  loop("goobubbles", 10, 3, tickGooBubbles); // goo bubbles and pops near players (0.1.237)
  loop("gauntlets", 10, 7, tickGauntletWearers); // who has Sticky Gauntlets in the off hand (0.1.237)
  loop("climb", 1, 0, tickClimb); // and their climbing, every tick, for them only
  loop("midnightowls", 100, 57, tickMidnightOwls); // Midnight Owls kept in the Exotic Formation hall a player is in (0.1.238)
  loop("sharkpeople", 100, 83, tickSharkPeople); // and its Shark People, by difficulty (0.1.240)
  loop("sharkgoo", 2, 1, tickSharkGoo); // who swim in goo; only the halls with a player in them
  loop("glade", 20, 111, tickGlade); // the Mythical Glade's motes, chimes and name on screen (0.1.147)
  loop("lavaburn", 5, 37, tickClearLavaBurn);
  loop("lavaflow", 1, 0, tickClearLavaFlow);
  loop("voiddragon", 1, 5, () => tickVoidDragon(system.currentTick)); // the Void Dragon, while a player is in the void (0.1.318)
  loop("damien", 40, 23, tickDamien); // the wizard the dragon was: frozen by the portal, or in his exhibit (0.1.319)
  loop("wand", 1, 0, () => tickWand()); // what the Freezing Wand holds (0.1.320): nothing to do while nothing is held
  loop("acuportal", 4, 1, tickAcuPortals); // who stands in an Acufend portal, or falls out of Acufend (0.1.341)
  loop("voidportal", 4, 3, tickVoidPortals); // who stands in a Void Portal (0.1.316)
  loop("rhynos", 20, 13, tickRhynos); // 0.1.396: the herd on Silex, and a wild one drilling at the rock under it
  loop("silex", 4, 2, tickSilex); // 0.1.395: who stands in a Silex portal, or has fallen off the planet
  loop("sports", 4, 1, tickSports); // 0.1.407: who stands in a sports portal, or has fallen out of the clubhouse
  loop("den", 10, 3, tickDen); // 0.1.408: who is in the Lions' Den (basketball)
  loop("balls", 1, 0, tickBalls); // every ball in play makes its move (nothing to do with none in play)
  loop("basketball", 1, 0, tickBasketball); // the ball's holder, pick-ups and the game, only while someone is in the den
  loop("pit", 10, 7, tickPit); // 0.1.409: who is in the Crucible (dodgeball)
  loop("dodgeball", 1, 0, tickDodgeball); // pick-ups, hits and the squad, only while someone is in the Crucible
  loop("lot", 10, 3, tickLot); // 0.1.410: who is in the Sandlot (kickball)
  loop("vale", 10, 9, tickVale); // 0.1.411: who is in the Vale (capture the flag)
  loop("flag", 1, 0, tickFlag); // the band, the keeper, the tags and the flags, only while a game is on there
  loop("cove", 10, 4, tickCove); // 0.1.412: who is in the Cove (volleyball)
  loop("volley", 1, 0, tickVolley); // the ball, its touches and the game, only while someone is there
  loop("emerald", 10, 6, tickEmerald); // 0.1.413: who is in the Emerald (soccer)
  loop("soccer", 1, 0, tickSoccer); // the ball, whose it is and the game, only while someone is there
  loop("frost", 10, 8, tickFrost); // 0.1.414: who is at Frostfall (hockey), and who has a stick
  loop("hockey", 1, 0, tickHockey); // the puck, whose it is and the game, only while someone is there
  loop("bowl", 10, 5, tickBowl); // 0.1.415: who is in the Lantern Bowl (football)
  loop("football", 1, 0, tickFootball); // the ball, the down and the game, only while someone is there
  loop("kickball", 1, 0, tickKickball); // the pitch, the kick, the bases and the fielders, only while someone is in the Sandlot
  loop("contestrealm", 4, 3, tickRealm); // 0.1.381: who stands in a contest portal; the stadium's crowd while someone is there
  loop("contestrace", 4, 1, tickRace); // 0.1.382: stage 1, the parkour race: the flag that is up, the time left
  loop("contesttag", 4, 2, tickTag); // 0.1.383: stage 2, tag: rabbits caught, rabbits let out, the time left
  loop("contesthunt", 2, 1, tickHunt); // 0.1.384: the final, Rabbit Hunt: the others run, the hunter tags
  loop("seaportal", 4, 2, tickPortals); // who stands in a sea portal, or falls out of the fishing sky (0.1.272)
  loop("islefog", 10, 7, tickIsleFog); // the mist on the fishing sky's exotic islands (0.1.284)
  loop("fishingsky", 20, 13, tickIslands); // the islands near players in the fishing dimension get built (0.1.272)
  loop("lab", 20, 171, tickLab); // fortresses sensed, laboratories built, Scientists and fights (0.1.297)
  loop("labropes", 2, 1, tickRopes); // the ropes of anyone tied in a laboratory (nobody: nothing)
  loop("reinforced", 10, 113, tickReinforced); // reinforced pieces held or worn: wear paid back from the reserve (0.1.305)
  loop("melders", 10, 123, tickMelders); // a recipe lying in a Melder is joined (0.1.315)
  loop("hanvils", 10, 119, tickHanvils); // what lies on a Hanvil is made into what it makes (0.1.309)
  loop("furnish", 100, 137, tickFurnish); // Han sets his Hanvil down in his house, Guido his Bow Case (0.1.309)
  loop("used", 100, 127, tickUsed); // a piece carried with wear on it is marked as used, once
  loop("ashwear", 10, 107, tickAshWear); // Ash's pieces: effects while worn, the Wither Star's count (0.1.304)
  loop("ashglow", 2, 1, tickAshGlow); // the Shroomlight Necklace's light follows its wearer (nobody wearing one: nothing)
  loop("vision", 20, 13, tickVisions); // Transcending Vision wears down a second at a time (0.1.338)
  loop("acufend", 20, 17, tickAcufend); // Acufend's land built round the players there (0.1.341; nobody there: nothing)
  loop("kong", 1, 0, () => tickKong(system.currentTick)); // Augustus Kong in the great cave (0.1.343; nobody in Acufend: nothing)
  loop("foss", 1, 3, () => tickFossExpedition(system.currentTick)); // Dr. Foss along in Acufend, home with the statue, the ambush (0.1.344)
  loop("acurite", 40, 23, tickAcurite); // the moon's Acurite shown near players on the frequency (0.1.355; nobody on it in Acufend: nothing)
  loop("hammer", 1, 0, tickHammer); // the Frequency Hammer: only while someone is in the air by it (0.1.354)
  loop("villages", 40, 29, tickVillages); // the Frequency Friends' villages up near the vision, down away from it (0.1.340)
  loop("megatnt", 2, 1, tickMegaTnt); // lit Mega TNT: fuses burn down, then the blast (0.1.335; nothing lit: nothing)
  loop("megafind", 100, 41, findLit); // lit Mega TNT in loaded places, found again after a reload
  loop("pump", 20, 163, tickPumps); // the Volatile Pumps (0.1.292): one essence per 120 s of loaded running
  loop("pondfish", 100, 61, tickPondFish); // two of each island's own fish in its pond (0.1.289)
  loop("sharktowns", 40, 15, tickTowns); // the mythic towns' people in their places, a greeting a day (0.1.278)
  setFlightNote(info); // 0.1.219: a flier moving by steps is information, not an error
  loadCure(); // 0.1.299: Subject 10 cured in this world is Aurora
  info("ZooCraft Tycoon loaded");
});
