# The people of the town

State of 24 December 2026. Source of bodies and motion: Microsoft Rocketbox (MIT, Copyright (c) 2020 Microsoft, github.com/microsoft/Microsoft-Rocketbox, fetched 24 December 2026). The table is in CREDITS.md. Everybody is an invented person.

## Numbers

| What | Number | Kind |
|---|---|---|
| Different downloaded bodies | 75 | counted by test-people-pose.mjs |
| People in the cast | 87: 75 bodies, 12 of them a second time with another head or grey hair | counted |
| Clothing variants | dyed tops, trousers and scarves, 534 looks among 900 people | counted by the test |
| Motions | 65 clips for women and 65 for men, 16 ways to walk or run | counted |
| At the start | rigs.json, 4.4 MB: list and motion, no body | measured |
| On demand | 37.4 MB for all small bodies, 35.8 MB for all near bodies | measured |
| Graphics memory | 72 MB for the arrays of all 87 and the motion, 14 MB for each near person, at most 12 kept | computed from the formats |
| Near | up to 10 skinned people (7 in the low memory mode) of about 8000 triangles | set |
| Middle and distance | 2500 triangles to 25 m, 700 to 78 m, then a picture. Three draw calls for all | set |
| Time in test-crowd.mjs | 1.4 ms mean, 2.2 ms at the 95th percentile per frame, on a loaded PC without drawing | measured |

The carrying foot slides by 3.9 % of the walking speed in the median and 14.4 % at the 95th percentile (test-people-pose.mjs, on all 87 bodies, five speeds).

## Files

| File | What it does |
|---|---|
| `people/who.py` | who exists: body, head, age, work, how warm the clothes are |
| `people/bake.py`, `people/badges.py` | reduce the sources to ../Assets/People, Bosnian words on uniforms |
| `people/motion.py` | the motion, loops closed, stride measured, arms for the trolley computed |
| `prepare-walkers.mjs` | packs ../Assets/Street/rigs.json and stores the files under /a/ |
| `people-stock.js` | loads bodies when somebody comes into sight |
| `people-pose.js` | motion in a texture, choice of the clip, stride equal to the distance |
| `street-people.js`, `people-far.js` | near people, middle distance, far pictures |
| `people-cast.js` | who fits: work, age, school, weather |
| `people-bags.js` | bags, phones, umbrellas, cups, trolleys |
| `crowd.js` | paths, crossings, destinations by hour, company, reactions |
| `people-talk.js` | what they say, from ../Assets/Sound/voices.json |

Rebuild: `python people/motion.py`, `python people/bake.py`, `node prepare-walkers.mjs`, `node pack.cjs`.

## Behaviour

People pick a destination by the hour (shop, market, bus, cafe, mosque, church, school, Bingo, park, office, hall) and go on from path to path as far as the paths of the town touch. Tests: test-crowd.mjs. The positions of the destinations come from the places of the game, the hours and weights are estimates. Guests sit on chairs that stand at a table. Umbrellas come out in the rain, trolleys only leave Bingo, warm clothes are preferred in winter.

E talks to the person in front of the player, every press brings the next sentence. X is the horn of the own car, people close by turn round and one answers. The sentence is in `scene.userData.peopleTalk` with the id of voices.json. `fits` is false when the recording belongs to another sex or age.

## Faults found on 24 December 2026, and what guards against them

- `stride()` in crowd.js divided by the time of a frame. In a frame in which no time passed the walking share of a person became NaN and stayed so: the body vanished in all drawing methods. Guard: test-crowd.mjs now has such frames.
- The slots of the near people keep their matrices when the next person moves in. A NaN in the last row of the jaw stayed there and everybody after that had no chin. `blend()` writes the whole matrix now. Guard: test-people-face.mjs.
- Trousers whose picture is mostly on the lower leg were dyed on one side only. Guard: test-people-pose.mjs compares both legs.
- Hair cards that face the head were black. bake.py turns their normals outwards (`comb`).

## Known limits

The faces and clothes are those of the library, partly of another country and ten or more years old. The player is built from the same library since 25 December 2026 (`prepare-player.mjs`, `people/player.py`): 64,096 triangles, moved by `gait.js`, skin light in `skin.js`.

## Permanent residents, talks, the café (25 December 2026)

- `residents.js`: 36 invented people with name, age, work, home, café, their own stories and a timetable for the day (`DAY`). Six of them are the odd ones: a dealer type, two addicts, two who follow the player, one who talks to himself. No line explains drugs or names a real person or firm. Everybody else in the crowd has a lasting name and trade too (`identity`).
- `resident-life.js`: the walking. A net of footpath points, a route search spread over frames (2 ms each), a limited rate of turn, side steps kept for a moment, waiting at the kerb. Far away they move as fast as the clock. A jump of the clock puts everybody at the place of that hour. Same file: following the player, chats between friends, the waiter.
- `dialogue.js`: the talk with answers, town news about the residents, small talk by age and sex, memory in the browser (`zv-ljudi`). The residents' own moods, stories and replies are recorded (`ownLine`, SOUND.md); town news, small talk and the answers of ordinary passers-by are text only. Nobody talks or sits down through a ceiling: `crowd.person` compares heights, and tables upstairs, where no stairs lead, are left out (`within` in `resident-life.js`).
- `people-ui.js`: panel, keys (1 to 6, arrows, E, Esc), sitting down. `cafe-drinks.js`: the drinks.
- One body for good: `people-cast.js` no longer changes clothes with the weather.
- The clock runs by itself, a minute of the town in four seconds. `?clock=0`, a fixed `time`, `photo`, `view` or `note` stop it.
- Tests: `test-dialogue.mjs`, `test-residents.mjs`, `test-people-ui.mjs`.
- Snow and rain empty all terraces and benches (`openAir` in `crowd.js`): guests and terrace waiters are gone, residents drink their coffee inside, the player cannot sit down and gets up if the weather turns. The day starts sunny unless the player chose another weather (`weather.js`).

## Bumping, memory, seats, yards and the police (team folk, 25 December 2026)

- `folk-bump.js`: four levels from the closing speed: aside, brush, stagger, fall (`FROM`). A run of the player (5.4 m/s) makes a standing adult stagger, only a harder hit throws them. `afterBump` decides what follows: a word, an answer demanded, police, a fight, running away. Children and old people never fight.
- `street-acts.js`: `confront(a,hard)` lets somebody walk up and ask, `answer(a,how)` ends it. The panel opens by itself (`demand` event).
- `folk-mind.js`: what a person remembers of the player (`zv-ljudi`, at most 140 people, 7 deeds each). Bad and good deeds reach family and friends (`tiesOf`).
- `folk-lines.js`: 808 new sentences, text only. `newLines()` lists them with the kind of speaker and `recorded:false`, for a later recording. Sentences with a recording keep text and id. `{m|f}` is the speaker, `[m|f]` the player.
- `folk-talk.js`: what one can talk about: work, how they are, stories in parts, advice, news of the town, favours, grudges. `folk-tasks.js`: eight small favours with a way, an end and money.
- `folk-town.js`: news from `world-events.js` (station, crash, broken things, wall, police, fight). It travels on foot, ten metres a second. Residents gossip about it among themselves too.
- `folk-seats.js`: ask for a seat with E, push somebody off with the left button. The player sits down there, the other one walks off and comes back when nobody looks. Never a child.
- `folk-yards.js`, `folk-moves.js`: people behind their houses: washing, digging, wood, grill, broom, chair, tub, children with a ball. Places are worked out by `node folk-yards.mjs` from the cooked town (real clotheslines, beds, free corners; run it again after yards were cooked anew) into `folk-yard-data.js`; `D.yardSpots` ({x,z,yaw,act}) is added if there. At most 9 yards near the player.
- `folk-hours.js`: how many are out by hour and weather. The curves are estimates, not counts.
- `folk-law.js`, `street-law.js`: five levels (`LEVELS`), a last known place, line of sight, a search that grows, giving up. One star ends in a fine. Other clothes or another car unseen take most of it away.
- Tests: `test-folk-talk.mjs`, `test-folk-panel.mjs`, `test-folk-street.mjs`.

## Jumping, climbing, fighting, falling, weapons (team body, 25 December 2026)

One body, one skeleton form (body-rig.js), several writers of the pose, one after the other: recordings (gait.js), climbing (parkour-pose.js), weapon in the hand (weapon-pose.js), fight and fall (street-body.js), chosen body (body-dress.js).

- **motion.mjs** walks and jumps with an absolute height of the feet. `high` is true whenever he stands on something that is not the ground of the plan.
- **parkour-tile.js** turns a fine tile of the town into triangles to stand on and hold, in a worker of its own (`town.solid(i,j)` in engine/city.js). **parkour-ground.js** answers questions about them: `surface`, `levels`, `roof`, `ray`, `shot`, `close`. **parkour-walk.js** decides: over, up, catch, along, down, let go. Space with a direction does what fits. Where a wall has nothing to hold it uses plausible holds .82 m apart. Under a ceiling nothing is climbed.
- **body-combo.js** reads the presses. One: jab, cross, middle kick, on and on while held or repeated. Two quick ones: middle kick, cross, hook, middle kick. Three: hook, low kick. Four: right hook, low kick. Every blow is an action of its own; guard, step aside (Space) or being hit ends the row.
- **combat.js** has the rules: reach by the real place of fist, foot or bat, guard, a guard raised less than .2 s before the blow opens the other one for a `counter`, stamina only for the player, low kicks add up until the leg gives way.
- **ragdoll.js**: muscles aim at a picture of falling to the front, back or side and let go on the ground. The body never keeps more energy than it had. `push(person,[x,z],height)` answers 'none', 'stumble', 'stagger' or 'fall' (from 1.4, 3.7 and 7.6 m/s, the numbers of folk-bump.js).
- **weapon-rules.js**, **weapon-arms.js**: `city.weapons`. The bat lies by the school, the pistol is sold (220 KM). A child near the line of a shot keeps the weapon silent.

Tests: test-motion, test-gait, test-parkour, test-body, test-ragdoll, test-combat.
- Off the walking lines there is one way for everybody, residents and police on foot: `acts.walkPath(act,dt,path,v,stop)` in `street-acts.js` follows `[[x,z],...]`. `acts.setFinder((ax,az,bx,bz)=>path|promise|null)` puts in another path finder (Recast); without one the net of footpaths is used.
- Drivers stop before danger: `danger` in `crowd.js` adds places on the lanes to `crossers` for 9 to 18 s after a fight, a crash or a blast.
