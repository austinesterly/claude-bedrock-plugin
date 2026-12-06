# Don L.: the Sports dimension

## Austin's words (verbatim)

2026-12-06 03:10Z:

> Let's have Donnell unlock a dimension for Sports, there will be a main hub and then plenty of tunnels that lead to games like basketball, dodgeball, kickball, capture the flag, volleyball, soccer, hockey, football, etc. He tells you that he had a dream of a place where sports were loved and valued, it was a place built with a stripped oak wood and lit with a flint and steel, the portal should be brown.

2026-12-06 03:11Z:

> Take your time, I want these sports to be clean, smooth, and the spaces you play to be unique and cool

This changes one line of Austin's own earlier spec for Don L. ("Does not unlock a basketball minigame, court, or other sports system"). The earlier line stays in the code as he wrote it, with a note beside it.

## Step 1, built in 0.1.407: the dream, the portal, the clubhouse

Everything below that Austin did not say is Claude's choice, listed for his review in playtest/NPC_batch3_suggestions.md (1152 on).

- The dream. At 100 friendship, the talk after Don L. hands over the Basketball Prototype, he tells the dream: a place where everybody loved and valued sports, with tunnels running off to every game, and a door of stripped oak wood lit with a flint and steel that glowed brown. His page then says how to build the frame.
- The portal. An upright frame of Stripped Oak Wood (Stripped Oak Logs count too), 4 by 5 or bigger like the other portals, lit on the inside with a Flint and Steel (or a Fire Charge). It fills with a brown portal block. Only a player who has heard the dream can light it; for anyone else the lighter makes fire as usual. Once lit, anyone can walk through. For someone who has heard the dream, the lighter never sets Stripped Oak on fire: a frame that is not whole gets a reminder in chat instead. Breaking the frame puts the portal out.
- The clubhouse (dimension zoocraft:sports). A round hall of stripped oak, 33 blocks across, under a glass dome on oak ribs. The way home stands on a quartz dais in the middle. Eight tunnels leave the hall, one to each game, each with its colour over its mouth and a line of that colour along the floor from the ring in the middle of the hall to the game's gate:
  - north Basketball (orange), north-east Soccer (lime), east Hockey (light blue), south-east Football (brown), south Volleyball (yellow), south-west Capture the Flag (purple), west Dodgeball (red), north-west Kickball (cyan).
- A sign by each tunnel names its game. Eight quartz plinths ring the dais: each game's trophy will stand on its plinth once that game is won.
- Until a game is built its tunnel ends at a barred gate and its sign says "Opening soon".
- No rain and no mobs in the dimension. Falling out of the building sets a player back on the dais.

## The plan for the games (Claude's, to be built one at a time)

Each game gets its own hall at the end of its tunnel, built to look like nowhere else, and is shipped only when it plays cleanly on the test server. Order: Basketball first (it is Don L.'s game, and the Basketball Prototype he gave is the ball), then the others.

Ideas for the halls, open to change:

- Basketball: the Lions' Den, a hardwood court with stands, Don L.'s team colours. BUILT in 0.1.408 (below).
- Hockey: a frozen lake in an ice cave. BUILT in 0.1.414 (below).
- Volleyball: a beach cove at sunset. BUILT in 0.1.412 (below).
- Dodgeball: Don L.'s "Lava Dodgeball", a glass floor over lava. BUILT in 0.1.409 (below).
- Soccer: a green stadium with stands. BUILT in 0.1.413 (below).
- Football: a gridiron under lights. BUILT in 0.1.415 (below).
- Capture the Flag: two forts across a wooded valley. BUILT in 0.1.411 (below).
- Kickball: a schoolyard sandlot. BUILT in 0.1.410 (below).

"etc.": there is room to add more games later.

## Basketball: the Lions' Den (0.1.408, Claude's design)

Austin, 6 Dec: "Take your time, I want these sports to be clean, smooth, and the spaces you play to be unique and cool".

The place. The orange tunnel opens into an arena 47 by 33 blocks, open to the sky. A stripped birch court, 29 by 15, with quartz lines, orange keys, an orange centre spot and a three point line seven blocks from each ring. A low spruce and orange wall rings the court with one gap, facing the tunnel. Four rows of orange and gold seats climb to a stripped oak wall with froglights in it. A lion's face, 15 by 11, is on the far wall. Each end wall carries a scoreboard of lamps, 31 by 5. Each hoop is a blackstone post and arm, a white glass backboard, and a ring block with a net. A lectern by the gap is the scorer's table.

Nothing leaves the court: over the low wall is an unseen wall, with an unseen roof ten blocks up, and unseen lamps light the floor evenly.

The ball. One entity the script moves every tick: it falls, bounces lower each time off the floor, comes off walls, rolls and stops. The ring is a real ring: the ball must drop through it from above, and it bounces off the bar. A ball thrown up through the net from below comes back down and does not count.

Playing.
- Walk onto the ball to pick it up: it goes in your hand as an item locked to you. Use it to throw it.
- Looking at a hoop (within 22 degrees), the throw is a shot. The arc is worked out for you; how true it is depends on what you did:
  - a set shot from the floor is fair: nearly sure close in, about two in three from the three point line;
  - a jump shot let go at the very top of the jump is perfect (a chime plays), and drops from almost anywhere;
  - letting go early or late in the jump, running, a defender in your face, and distance past the three point line all scatter it.
- Jump right under the ring and use the ball for a dunk.
- With nobody at the scorer's table the den is a free shoot-around on both hoops.

The game. The lectern opens a menu: how to play, and a game of one on one, full court, two minutes. You shoot east, the rival west; three points from past the line, two inside, two for a dunk. The ball is yours first; after a basket it goes to the one scored on. Level at the buzzer: next basket wins. A shot in the air at the buzzer still counts. Walking off the court ends the game.
- The rival runs loose balls down, dribbles to a spot in its range (round you if you stand in the way), sets and shoots. A ball it picks up under the ring it takes out before shooting.
- It guards between you and your ring, sags off when you are far, and crowds you when you stand still; stand still next to it long enough and it knocks the ball loose (a quickening tick warns you). Ten seconds with the ball and it is given to the other one.
- Hit the rival to reach for its ball: sometimes it comes loose; a miss leaves you slowed for a moment.
- Blocks: a defender in the shooter's face and off the floor may get a hand to the shot, more surely the higher they are. The rival answers your jump a moment late, so a release at the first instant of the top beats it. You can block its shots the same way.
- Three rivals, each opened by beating the one before: the Rookie (slow, shoots from close, loses the ball easily), the Pro, the All-Star (nearly as fast as you, shoots from deep, answers most jumps).
- Winning puts a block of the trophy's metal on the Basketball plinth in the clubhouse: waxed copper, iron, gold. The best one stays.

Measured on Mojang's server (1.26.66), no errors in the log: the arena builds and matches its plan block for block (6,533 blocks); updating a world that has the 0.1.407 clubhouse takes the bars and the far wall away; whole games on all three tiers start, score, reach the buzzer, go to next-basket-wins when level, end, and place the trophy; set shots from 3 blocks went in 10 of 10, from the three point line 7 of 10, perfect jump shots from 9 blocks 8 of 8, from 16 blocks 0 of 6.

Not seen by anyone yet (the test server shows no picture and plays no sound): the hoop's ring and net, the rival's poses and dribble, the ball's spin, the ball in a hand, every sound. The test plan lists them.

## Dodgeball: the Crucible (0.1.409, Claude's design)

Don L.: "I invented Lava Dodgeball last week. It worked great for about four seconds."

The place. The red tunnel opens into a roofed hall of blackstone, 36 by 37 blocks. The court is glass, 26 by 15, with white glass lines and a red glass line two blocks wide across its middle; under every block of it is lava, so the floor glows. A low wall of polished and gilded blackstone rings the court with one gap, facing the tunnel. Three steps of red and dark nether brick seats run down each side. Both side walls have windows of lava behind orange glass between basalt pillars. The far wall carries a flame 15 by 9 in red, orange and yellow with a white-hot heart, and over it a scoreboard of lamps. Shroomlights are set in the roof.

Safe by construction: every lava block is shut in on all six sides by stone or glass (a test checks each one), the lava goes in last when the hall is built, and an older hall is emptied from the top down. On the test server: 502 lava blocks, none out of place, no fire.

Nothing leaves the court: over the low wall is an unseen wall, with an unseen roof nine blocks up.

Playing.
- Five balls, always: two at each end and one on the red line. Walk into a ball to pick it up; use it to throw it hard where you look (it drops a little: look up for a long throw).
- A thrown ball that reaches someone before it touches the floor or a wall is a hit. A ball that has touched anything is dead and can be picked up.
- With nobody at the scorer's table the court is free play.

The game. The lectern opens a menu: how to play, and a game against a squad of three, three minutes. You have three lives; each of them is out when hit. Each side keeps to its own half: half a second over the red line costs a life. Hit all three and you win; lose three lives and they do. When the clock runs out, whoever has more left wins (lives against players); level, the next hit wins.
- Crouch to let a high ball pass over you.
- A catch: empty handed, facing the ball, crouch in the half second before it arrives. The ball is yours and the thrower is out.
- The squad runs for the balls on its half, weaves and never stands still, and takes turns to throw: the one whose turn it is comes forward, stands still with its arm drawn back, and throws. It cannot dodge while it winds up. That is the moment to hit it.
- A rival that sees your throw coming steps off its line after a moment. The better squads see more, react sooner, keep back while you hold a ball, leave a ball lying under your nose, and now and then catch your throw, which costs you a life.

The squads: the Rookies (slow lobs, poor aim, a long wind-up near the line), the Pros, the All-Stars (hard throws aimed exactly where you are running, a short wind-up from well back). Each one beaten opens the next and puts a trophy block on the Dodgeball plinth in the clubhouse: copper, iron, gold.

Played on the test server with a test player: whole games against all three squads, hits, ducks, catches that put the thrower out, sudden death, the red line, walking off, and the hall rebuilt over an older one. A perfect test player beats the Rookies and the Pros without losing a life and the All-Stars with one life left: tell me after playing how each feels.

Shared kit (so later games cost almost no files): the ball in a hand, sounds and "said once" lines are in sports/kit.js; the dodgeball is a second kind of the one ball entity and the squad a second team of the one athlete, each painted from its own part of one shared picture.

## Kickball: the Sandlot (0.1.410, Claude's design)

The place. The cyan tunnel (north-west) opens onto a schoolyard under the open sky, 52 by 52 blocks. Behind you are the school's brick walls with lit windows; in their corner is a blacktop with hopscotch and four square, a tree, and the scorer's table. The field is a diamond with home plate nearest the tunnel: a round sand infield, white wool bases fourteen blocks apart set flush in the ground, a pitcher's mound in the middle, white foul lines, and striped grass out to a curved board fence with a yellow top, 35 blocks from home plate and three high. Iron bars five high stand behind the plate as a backstop, with three rows of seats and a bench beside them. The scoreboard is on the west fence: runs on the left, a lamp for each strike, outs on the right. Lamps nobody can see light the whole yard at night.

Nothing leaves the yard on foot except by the tunnel; a ball that leaves it comes back.

Playing with nobody at the scorer's table: one red ball lies in the infield. Run into it to kick it where you look; look up for height, take a run-up for distance.

The game. The lectern opens a menu: how to play, and a game against seven in the field. You are the kicker, every time.
- The pitcher rolls the ball at home plate. Run into it to kick it. A pitch you let go by is a strike; three strikes is an out.
- Then run the bases in order: first is on your right, then second, third and home. A ping says you touched one.
- Out: a fielder catches the kick before it lands; the ball is held on the base you are bound for before you get there; a fielder holding the ball touches you off a base. Three outs ends the game.
- Safe: stop on a base and, once the ball is back with the pitcher, a teammate in cyan takes the base for you and you go back to kick again. Teammates run on a base for every base you reach. Everyone who gets home is a run.
- Two steps off a base you are bound for the next one; within two you may step back.
- A kick that comes down outside the white lines is a foul: nothing counts, no strike.
- Over the fence without a bounce is a home run and everybody scores. Over it on the bounce is two bases.

How the seven think. The one who can reach the ball soonest goes for it, by working out where it will be, and waits under a high one where it will come down. Each baseman covers a base, the one ahead of the runner first; the pitcher covers the plate, or first when the first baseman has gone for the ball; the outfielders who are not chasing back the play up. Whoever picks it up tags a runner within reach, runs it to the base if that is quicker, or winds up and throws to whoever covers the base ahead of the runner. Poorer sides throw wide now and then and drop more catches. With nothing to be had the ball goes back to the pitcher with an easy toss.

The sides: the Rookies (3 runs to win), the Pros (4), the All-Stars (5). Each is faster, sees the kick sooner, throws harder and straighter, catches more, and pitches faster; the better two sometimes bounce the pitch. Each one beaten opens the next and puts a trophy block on the Kickball plinth in the clubhouse: copper, iron, gold.

How they played against a test player on the test server: one that kicks anywhere beat the Rookies most games, the Pros about one game in three and never the All-Stars; against the All-Stars only grounders placed in the gap between the pitcher and third got on base every time. The Rookies throw slowly after a long wind-up, so most grounders beat the throw to first; the Pros and the All-Stars throw you out at first on any grounder hit straight at an infielder.

Tuned on the test server: looking level, a kick skims the ground and is down before it reaches the infielders (the skill is to put it between them); looking up a little is a line drive or a fly they can catch; a standing kick stays in the infield; a sprint reaches the fence but cannot clear it, however hard the pitch; a sprint and a jump, looking well up, is a home run.

Found and fixed while playing there: Bedrock calls bricks `minecraft:brick_block` (the yard would not build); a pitch slowed like a kicked ball and died before the plate (a pitch now rolls on); a throw back to the pitcher with no play on rolled by and the next pitch never came (the ball is now looked after between plays too); a dropped catch at the fence hopped over it (it now falls at the fielder's feet); a kick with a level look was a line drive straight into an infielder's hands four times in ten (a level look now keeps it on the ground); a sprint alone cleared the fence off the All-Stars' fast pitch (a fast pitch now adds no more than a slow one); a bounced pitch met in the air with a level look was a line drive the All-Stars caught nine times in ten (a ball kicked in the air is now knocked down, so a level look still means a grounder); a teammate could come home with the winning run while a high kick was still in the air (runs now wait until the kick is down and fair).

Cost: no new files in the pack. The kickball is a third kind of the one ball (bigger, nine across), the fielders and the teammates are a third and fourth kit on the one sheet. Nobody ever holds the kickball, so it is not an item.

## Capture the flag: the Vale (0.1.411, Claude's design)

The place. The purple tunnel (south-west) opens onto a valley under the open sky, 52 by 52 blocks with its corners cut off, between rock walls that are mossy low down and turfed on top. It runs corner to corner. Your fort is right inside the way in: a ring of pale logs three high with four ways through, a purple floor, a white ring, and your purple flag on a stand in the middle. Their fort is the same at the far end with a yellow floor and a gold flag with a white star. Across the middle runs the brook: three columns of pale blue glass lit from underneath, which you walk over. Each half is the other's twin (oaks on yours, birches on theirs): ten trees whose leaves start four blocks up so nothing catches a jump, three piles of rock, three low walls of hay, and a winding path. The scorer's table is by the way in and the board is in the north wall.

The game. You and a keeper against a band of three. Walk onto their flag's stand to take it and carry it into your own fort's white ring: a capture. Three captures wins, or the most when five minutes are up; level at the end, two more minutes and the next capture wins.
- The brook is the line. On their side their guard and their rover can tag you, but only by a lunge (below): their flag goes back if you had it, and you can do nothing until you touch your own fort. On your side you tag them by touching them, and your keeper by lunging. Nobody is tagged on the brook.
- A flag is heavy: you run a little slower while you carry it.
- They cannot jump, so the hay walls are yours to leap and theirs to go round.

The lunge. This is what makes it a game of reading and stepping, not a foot race. None of them can outrun a sprinting player, so they tag only by lunging. One who means to stops and crouches facing the line it will take (a creak), then rushes straight down that line (a whoosh) and cannot turn; after it, it stands a few seconds out of breath. Its line is set at the moment it crouches, so turning off the line once you see the crouch makes it miss, and the seconds it stands winded are when you go past. Only the rush itself tags: one walking, standing or winded can be brushed past, so every tag is one you were shown first. Nobody crouches at somebody standing on the brook, and a rush stops at the bank.

The band. The guard stands on a ring round its flag, always between you and it. The rover waits six blocks back from the brook, level with you, and goes after whoever comes near; the guard and the rover never cross the brook. The runner waits its turn, crosses by one of three ways and goes for your flag, swerving round your keeper if it is good enough; with the flag it runs home. Your keeper stands between your flag and whoever comes and lunges the same way; its lunges are not always true, so the Rookies' runner gets by now and then.

The bands: the Rookies, the Pros, the All-Stars. Each runs faster, crouches for less time (14, 9 and 7 twentieths of a second), rushes faster, gets its breath back sooner (3, 2 and 1.3 seconds), and aims its rush further ahead of you: the Rookies nearly at where you are, the All-Stars exactly where you would be if you ran on. The better two's runners step out of the keeper's lunge. The All-Stars' rover follows you all the way to their fort, and comes for your flag too if you stay home for ten seconds. Each band beaten opens the next and puts a trophy block on the Capture the Flag plinth in the clubhouse: copper, iron, gold.

On the test server (1.26.66, a scripted player that sprints, sidesteps a crouch and runs the flag home): the Vale built exactly as planned (5,836 blocks, none wrong, none extra, every walkable column walkable), and built again cleanly over an older plan. Rookies lost 3 to 0 in 86 seconds (20 lunges, 2 tags). Pros lost 3 to 1 in 106 seconds (22 lunges, 5 tags). All-Stars: a player who reads every crouch quickly won 3 to 1 in 52 seconds without being tagged (12 lunges); one who reads most of them won 3 to 2 in 141 seconds and was tagged 8 times in 31 lunges; one who never left home lost 0 to 3 in 76 seconds to their raiders. No script errors, nobody stuck, the board, trophies and flags as drawn. Not seen by anyone yet: the crouch pose, both kits, the flags on their stands and overhead, the brook's glow, the sounds.

Why the lunge. My first version had the band simply run you down. Tried offline against scripted players it was a cliff: any band slower than a certain speed never tagged anybody, any band faster always did, and nothing a player did changed it. A lunge that shows itself first gives every band a way to tag a careless player and every player a way to beat even the All-Stars.

Found and fixed on the way: at first a touch from any of them tagged you, and on the test server the All-Stars tagged a player ten times out of ten just after the flag was taken, by standing in the doorway (now only a rush tags); the rover first waited three blocks from the brook, so its rush began at arm's length the moment a foot left the glass and nobody got across (it now waits six back, the whole length of a lunge); the crouch was first triggered by where the band last saw you, which made it start late and closer for the slower-witted bands (it now starts at the same distance for all); turf under logs, rocks and hay died on the test server and no longer matched the plan (there is earth under them from the start).

Cost: no new files in the pack but the two scripts. The flags are two more kinds of the one ball (a pole with a cloth), the band and the keeper two more kits on the one sheet. A flag is never held, so it is not an item.

## Volleyball: the Cove (0.1.412, Claude's design)

The place. The yellow tunnel (south) opens onto a beach at sunset between two cliffs of banded red, orange and white rock. A boardwalk of the clubhouse's wood, then sand on a bed of sandstone, a fenced court eleven blocks wide and nine deep either side of a net of iron bars two blocks high, and the sea behind the far end with a road of light on it. The whole far wall is the sky going down: bands of yellow, orange, pink, magenta, purple and blue, and a half disc of sun thirteen blocks across sitting on the water. Six palms, four umbrellas over towels and eight lanterns stand on the beach outside the fence. A scoreboard is set in each cliff face. The fence is a rail you see over with an unseen wall and roof on it, so a ball never leaves; unseen walls run from the net's posts to the fence, so nobody and no ball goes round the net. 6,665 blocks.

The game. You and a partner in yellow against two in coral. First to seven, two ahead, or the first to ten. The side that wins the point serves.
- Nobody holds the ball. A body the ball comes within reach of plays it, and what the body was doing decides how. There is no button to press: the game is being where the ball comes down, jumping to meet it, and looking where it should go.
- On the sand you pass: a side's first touch goes up toward the net, the second is set high beside the net on the partner's side, the third is lobbed over where you look.
- In the air you hit: the hardest ball that still clears the net from where it was met, where you look. Level sends it deep, down drops it short, left and right as you face.
- Three touches a side, and nobody twice running, so you and your partner take turns. The first touch can be dived for (a longer reach).
- To serve, walk up to the ball on the yellow mark: it is tossed straight up. Meet it on the sand for a soft serve, in the air for a hard one.
- Green sparks on the sand show where the ball will land.
- With no game on, the ball lies on the mark for anybody to hit about.

The tell. This is what makes a hard hit something to read and not a coin toss. An athlete going up to hit chooses its spot half a second before, turns and looks straight at it, and hits exactly there. A hit is in the air about three quarters of a second, so reading the look and moving at once gets you to it; your partner covers the front or the back, whichever you are not in.

The sides: the Rookies, the Pros, the All-Stars. Each runs faster, sees a ball sooner after it is hit, passes and sets truer, hits harder and nearer the lines, finds the empty sand better, and lobs the third ball from the sand less often (six in ten, one in four, one in sixteen). None hits as hard as a player who jumps, and none outruns one. Your partner is as good as a Pro and no better. Each side beaten opens the next and puts a trophy block on the Volleyball plinth in the clubhouse: waxed copper, iron, gold.

On the test server (1.26.66, a scripted player that runs to the sparks, jumps for sets and looks at open sand): the Cove built exactly as planned (6,665 blocks, none wrong, none extra, the sea 143 blocks of still water, no sand fallen), and built again cleanly over an older plan with junk in it. Hitting the free ball about worked with no game on. Rookies: a player who rarely jumps won 7 to 2 in 136 seconds. Pros: one who jumps most of the time won 7 to 5 in 178 seconds. All-Stars: one who jumps nearly always and reads the look won 9 to 7 in 226 seconds (it went past seven because nobody was two ahead) and 7 to 3 in 182 seconds; before the jump fix, with their hits coming flatter, the same player lost one 5 to 7. Rallies ran six to eight touches on average and up to nineteen. Every kind of touch was seen on both sides, both boards read as drawn at every point, the copper trophy stood on the plinth after the first win, nobody got stuck and the log stayed clean. Offline, sixteen games each: a careless player beats the Rookies every time and the Pros about half the time and never the All-Stars; a good one always beats the Pros and the All-Stars about a third of the time; a very good one beats everybody.

Why it is built this way. A held ball with a throw button would have been basketball again on sand. Volleyball is the one game where nobody may hold the ball, so here nobody can: the only things a player does are move, jump and look, and those three decide everything. The net is two blocks high and not three because at three a jumper meets the ball no higher than the net and every hit is a slow lob.

Found and fixed on the way: a set rising past the one who made it was touched again at once by their partner standing beside them (a ball a partner has just touched cannot be touched for eight ticks, and whoever passed now waits a run-up away to one side); hits arrived in a third of a second and always scored (a ball hit downward is held to a top speed, the defenders stand one up and one back, and a first touch may be dived for); the All-Stars' hits still always scored (the tell); on the test server the athletes jumped only 0.87 of a block where a player jumps 1.25, because an upward push loses a tick of fall before it moves a body, and so met every set on the way down, low (the push is now made that much bigger and their jump is a player's); the ball rolled a long way on the sand after landing (it now all but stops).

Cost: no new files in the pack but the two scripts. The volleyball is one more kind of the one ball, the two kits two more teams on the one sheet (which is now full: eight kits), the ready-to-dig stance one more pose. The ball is never held, so it is not an item.

## Soccer: the Emerald (0.1.413, Claude's design)

The place. The lime tunnel (north-east) comes out at the corner of a stadium of grey stone trimmed with emerald. The pitch is thirty-five blocks long and twenty-three wide, mown in stripes of moss and green, with white lines, a centre circle and a box at each end. Each goal is seven blocks wide and three high, white posts and a net of iron bars under a glass top. Stands seven rows deep run down both long sides and a terrace stands behind the near goal, their seats a check of white, lime and green. A scoreboard hangs over each end and four floodlight masts stand at the corners. A board one block high runs round the whole pitch with an unseen wall and roof on it, so the ball never leaves and there are no throw-ins or corners: you play it off the boards, as in an indoor game. You walk in over the board by the gate between two lime posts; the scorer's table stands just outside it. 10,910 blocks.

The game. Four against four: you, two partners in lime and your keeper in black, against three in blue and their keeper in orange. You attack the far goal. First to three goals, or whoever has more when four minutes are up. Level then: two more minutes and the next goal wins; still level, a draw.
- Nobody picks the ball up but the keepers. Whoever reaches a free ball has it: it stays at their feet and runs ahead the way they look. With the ball you run a little slower, so a chaser can catch you.
- Jump to kick. The ball goes where you look: level is a hard drive along the turf, up is a lofted ball, well down is a soft push. Look at a partner and the ball is weighted to arrive at their feet.
- You take the ball from one of them by getting to it in front of them. From behind or beside, their body is in the way. A pass you step into is yours.
- They take the ball from you only by a tackle (below).
- A ball too hard for an athlete to take comes off them, so a drive at a crowd rebounds.
- A keeper who gets to the ball holds it over their head a moment and throws it to a free partner, and comes off the line to smother a ball brought into the box.
- After a goal the side that let it in kicks off from the centre spot. If the kick-off is yours and you leave it ten seconds, a partner takes it and plays it to you.
- With no game on, the ball lies on the centre spot for anybody to dribble and shoot.

The tackle. As in the Vale, nothing is taken from you by a body brushing past. A rival who wants the ball stops, crouches for about half a second, then rushes straight down the line it chose and rests afterwards. The crouch is the warning: turn out of the line or pass before the rush comes. Better sides crouch for less time, rush faster, aim further ahead of where you are going and rest less. A shot is shown the same way: the shooter plants and swings a leg back before it strikes.

The sides: the Rookies, the Pros, the All-Stars. Each runs faster, thinks sooner, passes truer, shoots harder and nearer the posts, presses from further off, takes a harder ball cleanly and has a quicker keeper. None outruns a player without the ball. Your partners are about as good as Pros. Each side beaten opens the next and puts a trophy block on the Soccer plinth in the clubhouse: waxed copper, iron, gold.

On the test server (1.26.66, a scripted player that runs onto the ball, dribbles at the far goal, turns out of a tackle it sees and shoots at the open side, at three levels of care): the Emerald built exactly as planned (10,910 blocks, none wrong, none extra), and built again cleanly over an older plan with junk in it. With no game on, taking the ball, dribbling, a jump kick, a goal and the ball laid back on the spot all worked, as did walking in over the board at the gate. Rookies: beaten 3 to 0 every time in about half a minute of play (they are meant to be the easy side; a person aiming by eye will take longer than the script). Pros: a careful player won 3 to 0 twice in about a minute; a careless one won one 3 to 0 before the Pros were made sharper and lost one 0 to 3 after. All-Stars: a very good player won 3 to 1 and 3 to 2 (nearly three minutes, forty passes, twenty shots saved), a careful one won 3 to 0 in three minutes with their own keeper saving six, a careless one lost 0 to 3 with eleven balls lost to tackles. A game stopped level at full time went to extra time and ended a draw; a win on time worked; a partner took a kick-off the player left and passed "to YOU"; walking away called the game off; both boards read as drawn; the copper and iron trophies stood on the plinth; nobody got stuck and the log stayed clean. Offline, sixteen games each: a careless player always beats the Rookies, beats the Pros a little over half the time and the All-Stars about a third of the time; a careful one always beats the Pros and nearly always the All-Stars.

Why it is built this way. The ball at your feet with no button is the same idea as the Cove (the game is where you are, when you jump and where you look), turned from the air to the ground. The boards are there because a ball going out every few seconds, with throw-ins and corners to stage, would have made a stop-start game; kept in, it is quick and the walls are part of the play. Goals are seven wide because at five a keeper standing in the middle covered all of it.

Found and fixed on the way: at first you could take the ball from anybody by touching it, so a player took it thirty to fifty times a game and the rivals never got to attack (now only from in front of them, and bodies cannot pass through each other in the offline games either); keepers saved nearly everything (wider goals, slower Rookie keeper); a careless player then beat the Pros three nil on the test server (the Pros tackle sooner and faster and their keeper is quicker); Rookie games were over in under forty seconds (a better Rookie keeper); after a goal the ball bounced back out of the net onto the pitch (a ball that goes in now loses nearly all its speed and lies in the net); a player who stayed at the scorer's table saw a partner kick off without them and the game called off at once (now nobody kicks off until the player is on the grass, and there are 45 seconds to get there).

Cost: no new files in the pack but the two scripts. The soccer ball is one more kind of the one ball. The athletes' sheet was full, so it is now twice as wide (1024 by 64) and carries twelve kits with room for sixteen; the four new ones are the two teams and their keepers. Two more poses: the leg swung back, and the crouch. The ball is never held, so it is not an item.

## Hockey: Frostfall (0.1.414, Claude's design)

The place. The light blue tunnel (east) comes out on a plank ledge in a cave of packed ice, veined with rock and blue ice, its roof a dome hung with icicles. Below the ledge lies a frozen lake: a rink thirty-seven blocks long and seventeen wide with rounded corners, its lines, centre ring and goal creases set into the ice in blue. Banks of snow one block high are the boards. Each goal is a cage of iron bars under red glass, standing out from the end bank so that play goes on behind it. At the far end a waterfall has frozen on its way down the wall, from the roof to the ice. Lanterns on posts stand along both banks, benches on the far shore, and a scoreboard hangs on each long wall. You step onto the ice through a gap in the near bank; the back of your own net is straight ahead and you skate round it. The ice is real packed ice, so you glide: it takes a moment to get going and a moment to stop, and that is the feel of the game.

The game. Four against four: you, two partners in navy and your goalie, against three in red and their goalie. You attack the far goal, under the waterfall. First to three goals, or whoever has more when four minutes are up (the clock runs only while the puck is in play). Level then: two more minutes and the next goal wins; still level, a draw.
- Stepping onto the ice puts a stick in your hand; stepping off takes it back. It is only for show: the game reads where you are, where you look and when you jump.
- A free puck you reach is on your stick. It slides just ahead of you, the way you look. With the puck you skate a little slower, so a chaser can catch you.
- Jump to shoot. The puck goes where you look: level is a hard shot along the ice, up lifts it (a little: it stays under the bar), well down is a soft push. Look at a partner and it is a pass weighted to arrive on their stick.
- You take the puck from one of them by getting to it in front of them. From behind or beside, their body is in the way. A pass you skate into is yours.
- They take the puck from you only by a check (below).
- The puck never leaves the ice: it comes off the banks, the posts and the backs of the nets. A puck too hard for a skater to take comes off them.
- A goalie turns a hard shot away (so there are rebounds to chase) and covers a slow puck, then plays it out along the ice to a free partner.
- With no game on, the puck lies on the centre dot for anybody to push about and shoot.

The check and the face-off. As in the Vale and the Emerald, nothing is taken from you by a body brushing past. A rival who wants the puck crouches for about half a second, then rushes straight down the line it chose and rests afterwards. The crouch is the warning: turn out of the line or pass before the rush comes. A check that lands does not hand them the puck; it knocks it loose a little way, for whoever is quickest, and the one who lost it cannot touch it for most of a second. Every period of play begins with a face-off at the centre dot: the puck hangs over the dot until you stand in the ring on your own side of it, a step back; then, after a pause that is never the same twice, a whistle sounds and it falls. It is anybody's when it lands, and better sides are quicker to it. If you are on the ice but do not come to the dot in ten seconds, a partner takes the face-off for you.

The sides: the Rookies, the Pros, the All-Stars. Each skates faster, thinks sooner, passes truer, shoots harder and nearer the posts, checks from further off with a shorter warning, takes a harder puck cleanly, is quicker at the face-off and has a quicker goalie. None outskates a player without the puck. The Pros stand halfway between the other two. Your partners are a little short of the Pros. Each side beaten opens the next and puts a trophy block on the Hockey plinth in the clubhouse: waxed copper, iron, gold.

On the test server (1.26.66, a scripted player that skates to the ring for the face-off, carries the puck at the far goal, turns out of a check it sees and shoots at the open side, at three levels of care): Frostfall built exactly as planned (7,150 blocks, none wrong, none extra), built again cleanly over an older plan with junk in it, and stood unchanged after hours' worth of the world's random ticks run at speed. With no game on, the stick came to hand on the ice, the puck lay on the dot, and both went when the player left. Rookies: beaten 3 to 0 in a minute and a half by the careless player. Pros: the first Pros lost 3 to 1 and twice 3 to 0, also to the careless player, so they were made tougher (halfway between the other two); the tougher Pros lost 3 to 2 to the careful player, who came from 2 to 1 down, and 3 to 2 and 3 to 1 to the careless one, in games of twenty to thirty shots a side. All-Stars: won 2 to 1 at full time against the careful player (thirty-three shots to fifteen) and 3 to 0 against the careless one. Over a hundred offline games each, the careless player beats the Rookies every time, the Pros about two times in three and the All-Stars one time in four; the careful one beats the Pros four times in five and the All-Stars about half the time. A game left level at full time went to extra time and was won by the next goal; another was left level again and ended a draw. Staying on the ledge after starting called the game off after forty-five seconds, stepping off the ice in the middle of one after ten, and walking out by the tunnel at once. A partner took the face-off when the player did not come. The scoreboards read as drawn after every goal and the trophy stood on the plinth. Through all of it the puck you see was on average within a thousandth of a block of where the rules had it (half a block at the worst, for a tick) and never had to be made again; skaters' steps were within about a hundredth of a block of what was asked. No script errors.

Why it is built this way. A lake in a cave gives hockey a place of its own after an open den, a pit, a yard, a valley, a beach and a stadium, and real ice does the work no script could do as well: the slide is the game's own, measured on the test server (a player keeps 89 percent of their speed each tick on packed ice) so the athletes skate by the same rule. The puck's whole path is worked out by the rules and the block you see is carried along it, which is why it never sticks in a bank or pops over one. The check knocks the puck loose instead of taking it because a clean steal on ice, where you cannot stop and turn at once, felt like being robbed; a loose puck is a race you can still win. The face-off waits for you because a puck dropped while you were still skating round your own net would be lost before you arrived.

Found and fixed on the way: a skater checked off the puck could touch it again the same instant, so the same two met over and over (now whoever lost it must leave it for most of a second); a goalie's pass could go through its own net (no pass crosses a net now, and a goalie never passes across its own goal); skaters and the test player could be caught against the back of a net, which stands straight ahead of the gate (everybody now goes round, also from close in); a goal's puck bounced off the back bars and slid out of the net before the face-off (the net holds it now); and the loose snow first laid over the shore melted: the test server showed two layers gone after a minute and, with time sped up, all 298 gone in any light, because the dimension's air is warm and snow layers do not last in it (the plan has none now: its drifts are whole blocks of snow at the foot of the wall, and a test keeps anything that melts, falls or flows out of the plan).

Cost: two new files in the pack, the stick and its picture. The puck is one more kind of the one ball. The two kits are painted on the athletes' sheet (fourteen of sixteen places used); the goalies wear their skaters' kits with pads, a mask, a glove and a blocker that only they show. Three more poses: the skating stride, the glide and the shot.

## Football: the Lantern Bowl (0.1.415, Claude's design)

The place. The brown tunnel (south-east) comes out at the corner of a brick stadium open to the sky, its wall capped in white. The field lies along it: a gridiron forty blocks from goal line to goal line (a block is two and a half yards) and twenty-one wide, in stripes of two greens, a white line every five yards and the yard numbers painted along both sidelines. The end zone by the way in is gold, the far one red, each with yellow goalposts on its end line. Stepped stands in slanting bands of the two sides' colours run down both sidelines, with benches on the apron in front of them. A light tower stands at each corner with a bank of lamps turned to the field, and a scoreboard hangs on the wall behind each end zone. A lectern by the way in is the scorer's table.

The game. Four against four: you and three partners in black and gold against four in white and crimson. Each side has the ball three times. A drive starts on its own 20 with four downs to reach midfield, then four more to reach the goal line. A touchdown is 7 and there are no kicks. Level after three drives each: one more each; still level, a draw. The game ends early once a side cannot be caught.
- The ball lies on a blue line drawn across the turf; a yellow line shows how far there is to go. Both move with every down and are put back to turf when the game ends.
- With the ball you are the quarterback. Your centre crouches over the ball, and it is snapped to you a moment after you stand behind them: nothing starts until you are set. Stay unset for 25 seconds and the down is lost.
- At each whistle chat says the down, the distance and the route each of your two receivers will run (go, slant, post, out, corner, curl, hitch, cross).
- The ball is an item in your hand. Look at a receiver, or at where they are going, and use it: the pass is led to where they will be. Looking at nobody, it goes where you look.
- After the snap come two clicks and a tone. Until the tone nobody may rush, and their quarterback cannot be touched. After it the rusher works past the centre.
- You are brought down only by a dive, and a dive shows first (below). Past the blue line you may run but not pass.
- Without the ball you are the safety, the last one back. Cross the blue line before the tone and it is offside: five yards and the down again. You bring down whoever has the ball by running into them. A pass that reaches you is yours if you are looking at it, and only knocked down if you are not.
- With no game on, a ball lies at midfield to pick up and throw about.

The dive. As in the Vale, the Emerald and Frostfall, nothing happens to you because a body brushed past. A defender who wants you crouches for about half a second (longer for the Rookies), then dives straight down the line it chose and lies a moment afterwards. Step out of the line and it misses. Athletes tackle each other by getting a hand on the runner, and a good runner sometimes breaks that tackle.

The sides: the Rookies, the Pros, the All-Stars. Each covers tighter, breaks on a pass sooner, rushes harder, dives with a shorter warning, catches more and throws truer. None outruns a sprinting player. Your partners sit between the Rookies and the Pros. Each side beaten opens the next and puts a trophy block on the Football plinth in the clubhouse: waxed copper, iron, gold.

On the test server (1.26.66, a scripted player that takes the snap, reads its receivers, throws to the open one, steps out of dives it sees and plays safety, at three levels of care): the bowl built exactly as planned (6,689 blocks, none wrong, none extra), built again cleanly over an older plan with junk in it, and stood unchanged after hours' worth of the world's random ticks run at speed. With no game on, the ball at midfield was picked up and thrown and came back, and was gone from the hand on leaving. Rookies: beaten 14 to 0 in two and a half minutes. Pros: one lost 0 to 7, two won (14 to 0 and 14 to 7), three and a half to six and a half minutes each. All-Stars: one won 7 to 0, one lost 7 to 14 in the extra drive. The player intercepted six passes across those games and was sacked seven times. Also played out: never coming onto the field (called off after 45 seconds), leaving in the middle of a play, a sack by a dive on a player who stood still, too long getting set, offside, a level score going to an extra drive and then a draw. No script errors in any run; the lines were put back to turf and the boards went dark every time. Offline, 80 games a cell with the same rules: the Rookies lose 92 to 99 percent, the Pros 45 percent to a careless player and 90 to a careful one, the All-Stars 8 percent and about half.

Why it is built this way. Football is the one game here made of separate plays, so the hall and the rules are built round the pause: the lines on the turf, the routes told in chat and the snap that waits for you make each play a small plan you carry out, which is what makes it football and not a chase. Four a side keeps every athlete readable: one centre, two receivers, one rusher, two in coverage, one safety. The count after the snap gives a quarterback time to look without making the pocket safe for ever. Kicks are left out because a kick with nobody able to block it is only a wait. The stadium is the plain brick bowl under towers because after a den, a pit, a yard, a valley, a beach, a turf ground and an ice cave, a night game under lights was the place still missing.

Found and fixed on the way: the test server refused the block name "minecraft:bricks" (it is brick_block), so the first bowl had no walls; weaker coverage at first knocked down more passes, not fewer, because trailing defenders stood in the throwing lane (each side now has its own reach for the ball); a quarterback's throw now takes a visible wind-up; a play that ended a hair short of midfield read "0 yards to midfield"; and a loss said in chat could be more than the ball was really moved back.

Cost: two new files in the pack, the ball you hold and its picture. The football is one more kind of the one ball (a pointed shape that spins about its length). The two kits fill the last two places of the athletes' sheet: all sixteen are used now.

## Files

- packs/BP/scripts/sports/hubRules.js (the plan), sports/hub.js (the portal, the build, the way there and back)
- Basketball: sports/ballRules.js and sports/ball.js (any ball), sports/athleteRules.js (how a rival moves and thinks), sports/basketballRules.js (the den, the boards, the rules), sports/basketball.js (the game); BP/entities/ball.json and athlete.json, BP/blocks/hoop.json, BP/items/basketball.json
- Dodgeball: sports/dodgeballRules.js, sports/dodgeball.js, sports/kit.js; BP/items/dodgeball.json
- Kickball: sports/kickballRules.js (the yard, the board, the kick, the fielders' thinking), sports/kickball.js (the game)
- Capture the flag: sports/flagRules.js (the valley, the ground the band runs by and its way round things, the lunge, the band's and the keeper's thinking, who is tagged), sports/flag.js (the game)
- Volleyball: sports/volleyRules.js (the cove, the boards, the ball's way, what a touch does, who may touch, the athletes' thinking and the tell), sports/volley.js (the game)
- Soccer: sports/soccerRules.js (the stadium, the boards, the ball on the turf, the dribble, the kick, who takes the ball, the tackle, the athletes' and keepers' thinking), sports/soccer.js (the game)
- Hockey: sports/hockeyRules.js (the cave, the boards, the puck on the ice, the stick, the shot, who takes the puck, the check, the face-off, the skaters' and goalies' thinking), sports/hockey.js (the game); BP/items/hockey_stick.json
- Football: sports/footballRules.js (the bowl, the boards, the lines, the lineup, the routes, the throw, the catch, the count of a game, the tackle, everybody's thinking), sports/football.js (the game); BP/items/football.json
- packs/BP/dimensions/sports.json, packs/BP/biomes/sports_dream.biome.json, packs/RP/biomes/sports_dream.client_biome.json
- packs/BP/blocks/sports_portal.json, packs/RP/textures/blocks/zoocraft/sports_portal.png
- Don L.'s reward `sports_dream` and his line `dream` in data/residents.js; BALANCE.sports
