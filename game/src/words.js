// words.js — the forge dictionary: every word CHAINSMITH accepts, plus letter values.
// The list is hand-authored common English (3–11 letters), grouped by first letter so a
// chain can always be continued: every letter A–Z starts at least a handful of words.

export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

export function letterValueSum(word) {
  let sum = 0;
  for (const ch of word.toUpperCase()) sum += LETTER_VALUES[ch] ?? 0;
  return sum;
}

const WORD_CHUNKS = [
  // A
  `able about above absent absorb abstract absurd abuse accent accept access accident account accuse achieve acid
   across act action active actor acute adapt add address admire admit adopt advance adventure advice advise afraid
   after again age agency agenda agent agile ago agree ahead aid aim air alarm album alert alike alive alley allow
   ally almost alone aloud alpha already also alter always amaze amber among amount amuse anchor ancient anger angle
   angry animal ankle answer antique anxiety apart apology appeal appear apple apply apron arch area arena argue arise
   arm army around arrange arrest arrive arrow article artist ask asleep aspect assess asset assign assist assume
   athlete atlas atom attach attack attempt attend attract auction audio august aunt author autumn average avoid awake
   award aware awful axis`,
  // B
  `baby back badge bag bake balance ball band bank bar bare bargain barn base basic basin basket bath battle bay beach
   bead beam bean bear beat beauty become bed bee beef before begin behave behind belief bell belong below belt bench
   bend benefit berry beside best bet better beyond bicycle bid big bill bind bird birth bite bitter blade blame blank
   blast blaze blend bless blind block blood blow blue board boat body boil bold bolt bomb bond bone book boost boot
   border borrow boss both bother bottle bottom bounce bound bowl brain branch brave bread break breath breeze brick
   bridge brief bright bring broad broken brook broom brother brown brush bubble bucket budget build bulb bulk bull
   bundle burden burn burst bury bus bush business busy butter button buyer`,
  // C
  `cabin cable cage cake calm camel camp canal cancel candle canvas canyon capable capital captain capture car carbon
   card care cargo carpet carry cart case cash castle casual cat catch cattle cause cave ceiling celebrate cell cement
   census center century cereal certain chain chair chalk champion chance change chapter charge charity chart chase
   cheap check cheese chef chest chicken chief child choice choose chop circle circus citizen city civil claim class
   claw clay clean clear clerk clever click client cliff climb clock close cloth cloud club coach coast coat code coffee
   coil coin cold collect college colony color column combat come comedy comfort comic command comment common company
   compare compete complain complete complex compose compound compute concert concrete conduct cone confidence confirm
   congress connect consent consist constant consult contact contain content contest context control convert cook cool
   copper copy coral core corn corner correct cost cotton couch count county couple course cousin cover crack craft
   crash crater crawl crazy cream create credit creek crew cricket crime crisp critic crop cross crowd crown crucial
   crude cruise crumb crush crystal culture cup cure curious current curtain curve cushion custom cycle`,
  // D
  `daily dairy damage dance danger dare dark data date dawn dead deal dear debate debris debt decade decide declare
   decorate decrease deep deer defeat defend define degree delay deliver demand dense dentist deny depart depend
   deposit depth deputy derive describe desert design desk detail detect develop device devote diagram dial diamond
   diary dice diet differ digest digital dignity dilemma dinner direct dirt disco discuss disease dish dismiss
   display distance distant ditch dive divide dizzy doctor dog doll domain donate door dose double doubt dove dozen
   draft dragon drain drama draw dream dress drift drill drink drive drop drown drum dry duck duel dull dump dune
   during dusk dust duty dwarf dwell dynamic`,
  // E
  `eager eagle early earn earth ease east easy eat echo ecology edge edit effort egg eight either elbow elder elect
   elegant element elephant elevator elite else embark ember emerge emit empire employ empty enable enact end enemy
   energy engine enhance enjoy enormous enough enrich enroll ensure enter entire entry envelope episode equal equip
   era erase error erupt escape essay estate ethic evening event every evidence evil evoke exact exam example excess
   exchange excite excuse execute exercise exhibit exile exist exit exotic expand expect expense expert explain explode
   export expose express extend extra eye eyebrow`,
  // F
  `fabric face fact fade faint faith fall false fame family famous fancy farm fashion fast fate father faucet fault
   favor fear feast feather feature february federal fee feed feel fellow fence festival fetch fever fiber fiction
   field fierce fiery figure file film filter final finance find fine finger finish fire firm first fiscal fish fit
   fitness fix flag flame flash flat flavor flee fleet flesh flex flight flip float flock floor flour flow fluent
   fluid flush fly foam focus fog foil fold folk follow fond food fool foot force forest forget fork formal former
   fortune forward fossil foster found fountain fox fraction fragile frame free freeze frequent fresh friction friend
   frog front frost frown frozen fruit fuel full fun fund funny fur furnace fury future`,
  // G
  `gain galaxy gallery game gap garage garden garlic garment gas gate gather gauge gaze gear gem general genius
   genre gentle genuine gesture ghost giant gift giggle ginger giraffe girl give glacier glad glance glare glass
   glide glimpse globe glory glove glow glue goat goddess gold golf gone good goose gorilla govern gown grab grace
   grade grain grant grape graph grasp grass grateful grave gravity great green greet grid grief grin grip grit
   grocery ground group grove grow guard guess guest guide guilt guitar gun gust gut gym`,
  // H
  `habit hair half hall hammer hamster hand handle hang happen happy harbor hard harm harvest hat hate have hazard
   head health hear heart heat heaven heavy hedge heel height heir helicopter hello helmet help hence herb herd hero
   hesitate hidden high highway hill hint hip hire history hit hobby hockey hold hole hollow holy home honest honey
   honor hook hope horizon horn horror horse hose hospital host hotel hour house hover however huge human humble humor
   hunt hurry hurt husband hybrid hymn`,
  // I
  `ice icon idea ideal identify idle idol ignore ill image imagine immense immune impact imply import impose improve
   impulse inch include income increase index indoor industry infant inflate inform ingredient initial inject injury
   inner innocent input insect inside insist inspire install instant instead insult intact intake integer intend
   intense interact interest internal interpret interval interview introduce invent invest invite involve iron island
   issue item ivory`,
  // J
  `jacket jaguar jam january jar jazz jeans jelly jewel job join joint joke journal journey joy judge juice jump
   jungle junior junk just justify`,
  // K
  `kangaroo keen keep kernel kettle key kick kid kidney kind kingdom kiss kit kitchen kite kitten knee kneel knife
   knock knot know koala`,
  // L
  `label labor ladder lady lake lamp land lane language lantern lap large laser last late laugh laundry lava law
   lawn lawsuit layer lazy lead leaf league lean learn leather leave lecture left leg legal legend leisure lemon lend
   length lens lesson letter level lever liberty library license lid life lift light lightning like limb limit line
   linen linger link lion lip liquid list listen little live lizard load loan lobby lobster local locate lock lodge
   log lonely long look loop loose lord lose loss lot loud lounge love loyal luck luggage lumber lunar lunch lung
   luxury lyric`,
  // M
  `machine mad magic magnet maid mail main major make mammal manage manner manual maple marble march margin marine
   market marriage marry mask mass master match material math matter maximum maze meadow meal mean measure meat
   mechanic medal media melt member memory mental mention menu mercy merge merit merry metal meteor method middle
   might mild mile milk mill mimic mind mine minimum minor mint minute miracle mirror misery miss mistake mix mobile
   model modest moist mold moment monarch money monitor monkey monster month mood moon moral morning mosquito mother
   motion motor motto mountain mouse mouth move movie much mud muffin mule multiply muscle museum mushroom music
   must mutual mystery myth`,
  // N
  `nail naive name napkin narrow nasty nation native nature navy near neat neck need negative neglect neighbor
   neither nerve nest net neutral never new next nice niche night noble noise nominee noodle normal north nose note
   nothing notice notion novel november now nuclear nuisance number nurse nut nylon`,
  // O
  `oak obey object obligate obscure observe obtain obvious occasion occupy occur ocean october odd odor off offer
   office often oil old olive olympic omit once onion only onset open opera opinion opponent oppose optic option
   orange orbit orchard order ordinary organ origin ornament orphan other otter ought ounce outcome outdoor outer
   outfit outline output outside oval oven over overall overcome owe owl own oxide oxygen oyster`,
  // P
  `pace pack pact paddle page pain paint pair palace palm panda panel panic panther paper parade parcel pardon parent
   park parrot part party pass patch path patient patrol pattern pause pave paw pay peace peach peak peanut pearl
   peculiar pedal peel peer pen penalty pencil people pepper perfect perform perfume perhaps period permit person pest
   pet phase phone photo phrase piano pick picnic picture piece pig pigeon pile pilot pine pink pioneer pipe pirate
   pitch pity pivot pizza place plain plan plane planet plant plastic plate play plaza pleasant please pledge plenty
   plot plug plum plunge plus pocket poem poet point polar police policy polish polite poll pond pony pool popular
   porch port portion pose position possess post potato pottery pouch pound pour powder power praise pray predict
   prefer premise premium prepare present president press pretty prevent price pride priest primary prince print prior
   prison private prize problem proceed process produce product profit program progress project promise prompt proof
   proper property prosper protect proud prove provide public pudding pull pulp pulse pumpkin pupil purchase pure
   purple purpose purse push put puzzle pyramid`,
  // Q
  `quake quality quantum quarter quartz queen query quest question quick quiet quilt quit quite quota quote`,
  // R
  `rabbit raccoon race rack radar radio rail rain raise rally ramp ranch random range rapid rare rate rather raven
   raw reach react read ready real realm reason rebel rebuild recall receive recent recipe record recycle reduce reef
   refer reflect reform refuse region register regret regular rehearse reign reject relax relay release relief rely
   remain remark remedy remember remind remote remove render rent repair repeat replace reply report represent request
   rescue resemble reserve reset resign resist resolve resort resource respect respond rest restore result retain
   retire return reunion reveal revenue reverse review reward rhythm ribbon rice rich ride ridge rifle right rigid
   ring rinse riot ripe ripple rise risk rival river road roam roar roast robe robot robust rock rocket rogue role
   roll roof rookie room root rope rose rotate rough round route royal rub rude rug rule run rural rush rust`,
  // S
  `sack sad saddle safe saga sail salad salary sale salon salt salute same sample sand sapphire sarcasm satin sauce
   save say scale scan scare scatter scene scheme scholar school science scissors scout scrap screen script scrub sea
   search season seat second secret section secure seed seek seem segment select self sell seminar senior sense
   sentence separate sequel series serious serve session settle setup seven severe shade shadow shaft shake shallow
   shame shape share shark sharp shed shell sheriff shield shift shine ship shirt shock shoe shoot shop shore short
   shout show shower shut shy sick side sigh sight sign silent silk silly silver similar simple since sing single
   sink sir sister situate six size skate sketch ski skill skin skirt sky slam sleep slice slide slight slim slip
   slope slot slow small smart smell smile smoke smooth snack snail snake snap snow soak soap soccer social sock soda
   sofa soft solar soldier solid solution solve some son song soon sophisticated sorry sort soul sound soup source
   south space spare spark speak special species speed spell spend sphere spice spider spike spin spirit split sponsor
   spoon sport spot spring square squeeze squirrel stable stadium staff stage stair stake stamp stand star stare
   start state station statue stay steady steak steal steam steel steep stem step stereo stick still sting stock
   stomach stone stool story stove straight strain strange strategy stream street stress stretch strict strike string
   strip stroke strong structure student studio study stuff style subject submit suburb succeed such sudden suffer
   sugar suggest suit sulfur summer summit sun sunny sunset super supply supreme sure surface surge surprise surround
   survey survive suspect sustain swallow swamp swap swarm swear sweat sweep sweet swell swift swim swing switch
   sword symbol symptom syrup system`,
  // T
  `table tactic tail take tale talent talk tall tame tank tap tape target task taste tattoo taxi tea teach team
   tear technical technique teen telescope tell temper temple tempo ten tenant tend tennis tension tent term terrace
   terrible territory test text thank theater theme theory therapy there thick thief thin thing think third thirsty
   thorn thorough thought thousand threat three thrive throat throne through throw thumb thunder thus ticket tide
   tidy tie tiger tight tile till timber time tin tiny tip tire tissue title toast today toddler toe together tomato
   tomorrow ton tone tongue tonight tool tooth top topic torch tornado tortoise toss total touch tough tour toward
   tower town toy trace track trade tradition traffic trail train transfer transform translate transport trap travel
   tray treasure treat tree tremble trench trend trial tribe trick trigger trim trip triumph troop trophy trouble
   truck true trumpet trust truth try tube tuition tumble tuna tunnel turkey turn turtle tutor twice twilight twin
   twist two type typical`,
  // U
  `ugly ultimate umbrella unable unaware uncle uncover under undo uniform union unique unit universe unknown unlock
   until unusual update upgrade uphold upon upper upset urban urge usage use used useful usual utensil utility utter`,
  // V
  `vacant vacuum vague valid valley valve van vanish vapor variety various vary vast vault vegetable vehicle velvet
   vendor venture venue verb verdict version very vessel veteran viable vibrant victim victory video view village
   vintage vinyl violin virtual virus visible vision visit visual vital vivid vocal voice volcano volume vote voyage`,
  // W
  `wage wagon waist wait wake walk wall walnut wander want ward warm warn wash waste watch water wave way weak
   wealth weapon wear weather weave wedding wedge week weigh weird welcome weld welfare well west wet whale wheat
   wheel when where whip whisper whistle white whole wide wife wild will win wind window wine wing wink winter wipe
   wire wisdom wise wish witch with witness wolf woman wonder wood wool word work world worry worth wrap wreck
   wrestle wrist write wrong`,
  // X
  `xenon xeric xylem xylophone xray`,
  // Y
  `yard yarn year yeast yellow yield yoga yogurt young youth`,
  // Z
  `zebra zenith zero zest zigzag zinc zip zone zoo zoom`,
];

// Supplement: forge-flavoured words, handy inflected forms, and extra chain-friendly endings.
const SUPPLEMENT = `anvil zephyr cinder falcon kettle anvil ember sparks molten quench bellows ingot smithy
  playing played plays making makes taking takes coming comes going goes seeing sees looking looks wanting wants
  running runs walking walks talking talks working works helping helps asking asks telling tells feeling feels
  trying tries leaving leaves meaning means keeping keeps letting lets beginning begins seeming seems showing shows
  hearing hears moving moves living lives bringing brings writing writes sitting sits standing stands losing loses
  paying pays meeting meets including includes continuing continues setting sets learning learns changing changes
  leading leads understanding understands watching watches following follows stopping stops creating creates speaking
  speaks reading reads allowing allows adding adds spending spends growing grows opening opens winning wins offering
  offers remembering remembers loving loves considering considers appearing appears buying buys waiting waits serving
  serves dying dies sending sends building builds staying stays falling falls cutting cuts reaching reaches killing
  kills remaining remains suggesting suggests raising raises passing passes selling sells requiring requires
  reporting reports deciding decides pulling pulls breaking breaks hoping hopes developing develops carrying carries
  driving drives breaking breaks dancing dances singing sings fishing fishes hunting hunts camping camps hiking
  hikes swimming swims reading reads painting paints drawing draws cooking cooks baking bakes gardening gardens
  houses horses bridges rivers mountains valleys forests oceans islands deserts gardens windows doors tables
  chairs books letters words games songs stories pictures flowers trees birds dogs cats fishes stones clouds
  stars moons suns winds rains snows fires waters earths skies nights days mornings evenings winters summers
  springs autumns friends families children people women men hands eyes hearts minds bodies voices faces names
  places things ways years weeks hours minutes seconds moments questions answers problems reasons results
  anvil anvil anvil`;

export const WORDS = new Set(
  (WORD_CHUNKS.join(' ') + ' ' + SUPPLEMENT).split(/\s+/).filter(Boolean).map((w) => w.toUpperCase()),
);

/** Words the forge can open a round (or a reforge) with: friendly lengths, common endings. */
export const START_WORDS = [
  'EMBER', 'ANVIL', 'FORGE', 'RIVER', 'EMBER', 'LANTERN', 'HARBOR', 'MEADOW', 'COPPER', 'SILVER',
  'WILLOW', 'ORCHARD', 'THUNDER', 'CRYSTAL', 'VELVET', 'ANCHOR', 'EMBER', 'GARDEN', 'MARBLE', 'ROCKET',
  'SADDLE', 'TEMPLE', 'VOYAGE', 'WALNUT', 'ZEPHYR', 'CINDER', 'FALCON', 'GLACIER', 'HAMMER', 'ISLAND',
].filter((w) => WORDS.has(w));
