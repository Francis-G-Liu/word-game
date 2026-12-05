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

// Extra base words (v2): everyday modern vocabulary, school and nature words, chain-friendly
// rare-letter starters, and the forge's own vocabulary, so real words stop being rejected.
const EXTRA_CHUNKS = [
  `internet website computer laptop tablet camera video radio television newspaper magazine textbook box veto engage refine rely logic buzz fizz do go director
   notebook pencil ruler backpack classroom homework exam quiz phone charger battery screen keyboard
   mouse printer speaker headphone microphone wireless network password account email message photo
   image album concert cinema popcorn passport luggage airport station subway motorcycle scooter
   helmet traffic tunnel highway parking sidewalk crosswalk signal avenue plaza weekend picnic
   camping fishing hiking swimming cycling jogging dancing singing painting drawing cooking baking
   gardening software hardware satellite microscope laboratory geography basketball football baseball
   volleyball playground restaurant lighthouse waterfall rainbow sunshine moonlight starlight
   earthquake hurricane iceberg snowflake raindrop puddle bathroom bedroom chocolate vanilla
   strawberry blueberry raspberry pineapple watermelon cucumber carrot cherry lemonade sandwich
   hamburger pancake waffle spaghetti shoulder eyelash eyelid forehead cheek chin nervous lovely
   hungry different important excellent fantastic awesome horrible score store storm king princess
   boy man pear melon mango kiwi afternoon yesterday midnight forever sometimes boy girl farmer
   volunteer organize suppose support penguin dolphin puppy donkey butterfly dragonfly firefly
   grasshopper caterpillar thunderstorm volcano glacier canyon meadow harbor castle palace museum
   hospital market hotel theater stadium park zoo farm field hill cliff cave stream pond puddle`,
  `ability abroad absence absolute academy accurate acquire actually addition advertise affair affect
   afford airline allocate alternative although altitude altogether amazing ambition analyse announce
   annual another anticipate apartment apparent appearance application appointment appreciate approach
   appropriate approval approximate architect artificial ashamed associate assure atmosphere attention
   attitude audience automatic available awkward background baggage banana bandage banner barrier
   beard birthday blanket blog blouse bonus boundary breakfast brilliant brownie buffalo bullet
   burger cabbage calculate calendar campaign campus cancer candidate cartoon catalog category
   ceremony challenge channel chemical childhood church circumstance classic clause climate clinic
   combine commerce communicate community component concentrate concept concern conclude condition
   conference conscious contemporary contract convenient conversation cookie cooperate cottage cough
   council courage creature crisis criteria cry cupboard customer database deadline democracy
   department dialogue dictionary difficult dimension direction disability disaster discipline discount
   divorce document download due editor education emotion encounter entertain essential estimate
   eventually exceed executive experience experiment explore extreme factor forecast garbage gender
   forge willow tongs hearth kiln mold cast weld rivet alloy bronze brass quaint quarry quiver quill
   quirk zeal zesty zippy zucchini jade jagged jail jargon jasmine javelin jealous jerk jet jigsaw
   jingle jog jolly jolt jovial jubilant juggle jumbo jury justice aye umpire unite university
   unless unlike value day week month year today tomorrow moment always never often already soon
   low hot pear melon mango kiwi cherry score store storm king princess boy man nervous lovely
   hungry different important excellent fantastic awesome horrible support suppose organize volunteer
   penguin dolphin puppy donkey butterfly dragonfly firefly grasshopper caterpillar waterfall
   rainbow sunshine moonlight starlight earthquake hurricane iceberg snowflake raindrop afternoon
   yesterday midnight forever sometimes birthday holiday weekend picnic camping fishing hiking`,
  `apologize appreciate arrange arrive borrow celebrate complain decide describe develop discover
   discuss explain imagine improve include introduce invite prepare promise receive remember repair
   repeat replace require respect respond return suggest surprise travel understand wander whisper
   wonder worry achieve acquire afford announce arrange arrive ask assist attend attract avoid awake
   behave believe belong benefit borrow bother breathe bring build buy calculate call carry catch
   cause celebrate change charge chase check choose climb close collect combine come compare compete
   complain complete compose compute concentrate conclude conduct confirm connect consent consider
   consist consult contact contain continue cook copy correct count cover create cry dance dare deal
   decide declare decorate decrease defend define delay deliver demand deny depend describe design
   destroy detect develop die differ digest discover discuss dismiss display divide draw dream dress
   drink drive drop dry earn eat edit educate elect embarrass emerge employ empty enable encourage
   end enjoy enter entertain escape estimate examine excite excuse exercise exist expand expect
   explain explode explore export expose express extend fail fall fear feed feel fetch fight fill
   film find finish fire fish fit fix flash float flood flow fly focus follow fool force forget
   forgive freeze fry gather gaze generate gesture give glance glide glow grab grant grasp greet
   grin grip grow guard guess guide handle hang happen harm harvest hate have heal hear heat help
   hesitate hide hit hold hope hunt hurry hurt identify ignore imagine improve include increase
   inform inject injure insist inspire install insult intend interact interest interpret interrupt
   introduce invent invite involve join judge jump keep kick kill kiss knock know label labor lack
   land laugh launch lay lead lean learn leave lend lie lift light like limit listen live load loan
   locate lock log look lose love lower manage march marry match matter measure meet melt memorize
   mention merge mess miss mix move multiply murder nail name need neglect negotiate nod note notice
   obey observe obtain occur offer omit open operate oppose order organize owe pack paint park pass
   paste pat pause pay peel perform permit persuade phone pick picture pile pinch pity place plan
   plant play please plot plug point polish poll ponder possess post pour practise praise pray
   predict prefer prepare present press pretend prevent print produce promise prompt pronounce prove
   provide publish pull pump punch punish purchase push put qualify question quit race raise reach
   react read realize receive recognize recommend record recycle reduce refer reflect reform refuse
   regard register regret rehearse reject relax release rely remain remark remember remind remove
   rent repair repeat replace reply report represent request rescue resemble reserve resign resist
   resolve respect respond rest restore result retain retire return reveal review reward rhyme ride
   ring rinse riot rise risk roast rob rock roll roof rub ruin rule run rush sacrifice sail satisfy
   save say scale scan scare scatter schedule scold scratch scream scrub search season seat secure
   seek seem select sell send sense separate serve settle shake share shave shed shelter shift
   shine shiver shock shoot shop shout show shrink shut sigh sign signal sing sink sip sit skate
   sketch ski skip slap sleep slice slide slip slope slow smash smell smile smoke snap snatch sneeze
   sniff snore soak soap solve sort sound spare spark speak spell spend spill spin split spoil
   sponsor spot spray spread squeeze stab stack stain stamp stand stare start state stay steal steam
   steer step stick stir stitch stop store strain strap strengthen stretch strike strip stroke
   structure struggle study stuff stumble submit succeed suck suffer suggest suit summarize supply
   support suppose surprise surround survey survive suspect sustain swallow swear sweat sweep swell
   swim swing switch tackle take talk tame tap tape target taste teach tear tease telephone tell
   tempt tend terrify test thank thaw think threaten thrive throw tickle tie tighten tilt time
   tip tire toss touch tour tow trace trade train transfer transform translate transport trap travel
   treat tremble trick trigger trim trip trot trouble trust try tuck tumble turn twist type
   understand undo unite unlock unpack update upgrade upset urge use utter vanish vary visit voice
   volunteer vote wait wake walk wander want ward warm warn wash waste watch water wave wear weave
   weigh welcome wet whip whisper whistle wink wipe wish withdraw witness wonder work worry wrap
   wreck wrestle wriggle wring write yawn yell yield zip zoom`,
  `amazing awesome brilliant excellent fantastic wonderful terrible horrible awful perfect special
   different important interesting popular famous healthy hungry thirsty tired busy free ready early
   late young old new big small large little long short tall high low hot cold warm cool wet dry
   soft hard easy difficult simple strong weak fast slow quick quiet loud bright dark light heavy
   empty full clean dirty safe dangerous careful useful useless happy sad angry afraid nervous proud
   shy brave calm curious serious silly funny lovely lonely friendly helpful gentle polite honest
   beautiful pretty handsome ugly plain fancy elegant modern ancient tiny huge enormous narrow wide
   thick thin deep shallow steep flat round square sharp smooth rough straight crooked loud silent
   sweet sour bitter salty spicy fresh stale ripe rotten delicious tasty yummy crunchy juicy tender
   fluffy fuzzy furry silky shiny sparkly glittery golden silvery coppery brassy ironclad wooden
   stony glassy plastic rubbery leathery woolly cottony silken velvety satiny lacy frilly plain
   striped spotted dotted checked plaid floral patterned colorful rainbow pastel neon bright dim
   pale vivid bold subtle garish gaudy drab dull vibrant muted rich deep light dark warm cool neutral`,
  `morning afternoon evening night midnight weekend holiday birthday season spring summer autumn
   winter weather rain snow wind cloud storm thunder lightning rainbow sunshine moonlight starlight
   waterfall river lake ocean sea beach island mountain valley forest desert garden park city town
   village street road bridge building house home room kitchen bathroom bedroom window door table
   chair bed sofa lamp clock watch phone book letter story picture photo music song game ball toy
   doll kite bicycle car bus train plane boat ship horse dog cat bird fish flower tree grass leaf
   apple banana orange lemon grape peach pear melon mango kiwi plum berry cherry people person man
   woman child baby boy girl friend family mother father sister brother teacher student doctor nurse
   farmer driver singer writer artist actor king queen prince princess hero soldier captain leader
   worker helper school college university library museum hospital office market shop store restaurant
   hotel airport station theater cinema stadium playground park zoo farm field hill cliff cave stream
   pond puddle waterfall rainbow sunshine moonlight starlight earthquake hurricane volcano glacier
   canyon meadow harbor castle palace temple lighthouse iceberg snowflake raindrop thunderstorm`,
  // v3: the everyday words a first-time player actually types — foods, animals, fantasy
  // favourites, short verbs, numbers, colours, family — so real words stop bouncing off.
  `pasta candy bacon ham pork shrimp crab taco burrito sushi ramen lettuce spinach pea almond
   cashew hazelnut avocado coconut blackberry grapefruit tangerine apricot fig pickle mustard
   ketchup mayonnaise vinegar dough crust milkshake smoothie cola soda cow sheep ant octopus
   jellyfish starfish seahorse hippo rhino crocodile dinosaur unicorn mermaid wizard knight alien
   vampire zombie superhero villain carnival vacation balloon bad bored see get let set cut made led
   yes yeah okay wow yay hey bye thanks please sorry welcome congrats hello goodbye
   one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen
   seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred million
   billion red blue green yellow orange purple pink brown black white gray grey gold silver bronze
   mom dad mum grandma grandpa aunt uncle cousin nephew niece husband wife son daughter baby kid teen
   ear eye nose mouth tooth tongue neck shoulder elbow wrist finger thumb toe knee ankle chest back
   stomach brain bone blood skin hair face head hand foot leg arm heart
   lucky familiar fortunate comfortable complete correct even finished grateful fair willing worthy
   incomplete incorrect irregular importance difference popularity safety simplicity relation adult
   parent widow priest dreamer creator believer cheer delight sorrow weight speech form mercy pity
   small short young strong smart weak quick slow soft hard loud quiet clean dirty safe dangerous
   delicious famous popular special different important nervous friendly brave simple
   icecream popcorn cupcake brownie muffin donut bagel toast jam jelly peanut butter honey syrup
   pancake waffle omelet sausage steak meatball spaghetti lasagna pizza burger fries nugget
   kitten puppy bunny hamster goldfish parrot canary pigeon seagull pelican flamingo ostrich peacock
   cheetah leopard jaguar panther lynx otter beaver raccoon skunk porcupine hedgehog squirrel chipmunk
   moose buffalo bison camel llama alpaca donkey mule pony stallion mare foal lamb calf kid cub pup
   tadpole caterpillar cocoon chrysalis dragonfly butterfly firefly ladybug grasshopper cricket
   mantis beetle moth wasp hornet mosquito flea tick mite worm slug snail clam oyster mussel squid
   stingray eel salmon trout tuna cod haddock herring sardine anchovy mackerel perch bass pike carp
   wizard witch warlock sorcerer magician fairy elf dwarf goblin troll ogre giant cyclops minotaur
   centaur griffin phoenix pegasus sphinx hydra kraken basilisk chimera valkyrie angel demon devil
   ghost phantom specter spirit shadow wraith banshee poltergeist haunted spooky creepy eerie
   castle dungeon tower moat drawbridge portcullis throne crown scepter orb chalice grail relic
   scroll potion elixir spell curse charm amulet talisman rune glyph sigil ward hex jinx
   sword shield spear axe mace bow arrow crossbow dagger lance halberd flail whip staff wand
   armor helmet gauntlet greave pauldron chainmail platemail buckler targe kite
   bravery cleanliness owner partner hike adjust mount estimate determine calculate comfortable`,
  // v4: everyday words a probe of 2,000+ plausible player inputs caught missing —
  // civic vocabulary, -ves plurals, long compounds, and the adverb stems -ly grows from.
  `country service information art war research situation society knowledge circumstance
   contemporary conversation thunderstorm shelf loaf scarf probable possible certain exact
   literal definite complete perfect extreme incredible fortunate rare bare near high
   government community development environment experience education business industry
   technology language literature mathematics science history geography chemistry biology
   physics economics politics religion philosophy psychology sociology anthropology
   architecture engineering medicine pharmacy veterinary dentistry nursing therapy
   journalism photography cinematography choreography calligraphy typography
   kindergarten elementary secondary university scholarship fellowship internship
   apprenticeship championship tournament competition exhibition performance
   presentation demonstration celebration graduation anniversary birthday wedding
   honeymoon vacation adventure journey expedition excursion pilgrimage migration
   immigration emigration revolution constitution declaration independence democracy
   monarchy aristocracy bureaucracy diplomacy negotiation mediation arbitration
   investigation interrogation prosecution litigation jurisdiction legislation
   administration organisation organization association corporation institution
   foundation federation confederation parliament congress senate assembly council
   committee commission department ministry agency bureau office headquarters
   marketplace supermarket department bookstore pharmacy bakery butchery grocery
   restaurant cafeteria pizzeria brewery winery distillery refinery factory
   warehouse laboratory observatory planetarium aquarium terrarium vivarium
   gymnasium auditorium stadium colosseum amphitheater amphitheatre cathedral
   monastery convent hermitage sanctuary chapel basilica synagogue mosque temple
   pagoda shrine altar pulpit lectern baptistry sacristy cloister refectory
   dormitory cafeteria infirmary dispensary mortuary crematorium cemetery mausoleum
   lighthouse windmill watermill sawmill gristmill treadmill distillery tannery
   pottery bakery brewery creamery hatchery fishery cannery refinery smeltery
   foundry smithy forge kiln furnace crucible bellows anvil hammer tongs quench
   ingot billet bloom slab ingot cast mold mould die stamp press lathe mill drill
   grinder polisher buffer sander planer jointer router shaper mortiser tenoner`,
];

// Irregular forms English spelling will not generate by rule: strong verbs, odd plurals,
// comparatives. Authored as plain bases so the expansion below can build on them too.
// v6 everyday supplement: calendar words, clothing, jobs, -ity nouns, compounds and
// daily-life vocabulary a player reaches for first (monday, sweater, bike, map, chat).
// Authored bases like the chunks above: morphology grows their regular families.
const V6_EVERYDAY = `monday tuesday wednesday thursday friday saturday sunday april june july september december
  sweater bike map balcony dine headache toothache temperature english grandparent snowman doorway
  hallway staircase airplane railway supper sunflower seaside countryside hometown downtown
  encyclopedia vocabulary grammar chat hug clap nod activity possibility opportunity reality
  quantity security authority majority minority priority capacity facility difficulty necessity
  emergency currency economy surgery delivery discovery recovery officer engineer firefighter
  necessary laptop tablet smartphone internet website email password keyboard screen printer
  player winner loser champion coach referee stadium concert festival parade picnic barbecue
  camping hiking fishing cycling skiing skating surfing diving sailing rowing boxing wrestling
  gymnastics athletics marathon trophy medal prize reward noodle dumpling sausage bacon ham
  steak pasta sushi curry taco burrito muffin brownie pudding jelly jam honey yogurt cereal
  toast omelette volcano glacier desert jungle savanna tundra canyon cliff cave coast shore
  lighthouse windmill farmhouse barn cottage cabin tent campfire sofa couch armchair bookshelf
  wardrobe drawer curtain carpet blanket pillow mattress towel soap shampoo toothbrush toothpaste
  comb scissors needle thread button zipper pocket wallet purse suitcase umbrella sunglasses
  necklace bracelet earring calendar diary envelope stamp package parcel shoulder elbow wrist
  ankle toe thumb chin cheek forehead eyebrow eyelash lip throat chest waist hip thigh heel
  nail muscle nerve vein artery skeleton skull rib spine joint sneeze hiccup yawn sweat tear
  frown wink shrug whisper shout scream giggle chuckle grin stare glance peek blink wave kiss
  shake tremble shiver breathe snore imagine pretend wonder guess suppose believe doubt hope
  wish prefer adore detest envy admire respect trust forgive apologize promise refuse invite
  welcome greet introduce congratulate celebrate decorate organize prepare polish scrub sweep
  mop vacuum iron sew knit crochet fry boil steam roast grill chop slice peel stir pour spill
  cozy comfy snug tidy messy neat spotless dusty rusty shiny glossy sticky slippery damp soaked
  frozen boiling steaming freezing chilly mild pleasant awful dreadful splendid marvelous
  terrific fabulous superb outstanding remarkable ordinary peculiar weird bizarre mysterious
  magical enchanted haunted sacred holy divine eternal infinite endless boundless timeless ageless`;

const IRREGULARS = `went gone took taken saw seen ate eaten ran came gave given wrote written spoke spoken
  broke broken chose chosen drove driven fell felt found got gotten knew known grew grown wore worn
  taught caught bought brought thought told sold held kept slept spent built sent left met sat stood
  won lost paid said heard understood began begun drank drunk sang sung rang rung swam swum forgot
  forgotten hid hidden rode ridden shook shaken stole stolen woke woken tore torn bore born drew
  drawn flew flown blew blown threw thrown children men women feet teeth mice geese better best
  worse worst farther further less more most many much first second third once twice rebuilt reread
  misled overcame beginning forgetting forgotten becoming welcomed unwelcome made led fed bred wept
  swept crept leapt dreamt burnt learnt spelt spilt dealt dwelt knelt meant bent lent`;

// Words the forge never accepts, however they might be spelled: kept out of every generated form.
// MEATED/SHILY/TRUELY are morphology accidents (meat is no verb; shy keeps its y; true drops
// its e) that curation keeps out even if a future rule change would grow them again.
const BLOCKED = new Set([
  'ASS', 'DAMN', 'BITCH', 'FUCK', 'SHIT', 'DICK', 'PUSSY', 'WHORE', 'SLUT', 'NIGGER', 'FAGGOT',
  'RETARD', 'CUNT', 'BASTARD', 'PISS', 'COCK', 'TIT', 'BOOB', 'PORN', 'RAPE', 'NAZI',
  'MEATED', 'SHILY', 'TRUELY', 'RUNNED', 'GOED', 'EATED', 'SITTED', 'WINNED',
  // v7 curation: irregular plurals and undoubled pasts morphology must never grow.
  'CHILDS', 'GOOSES', 'MOUSES', 'FOOTS', 'TOOTHS', 'MANS', 'WOMANS', 'SHEEPS', 'DEERS',
  'OCCURED', 'OCCURING', 'BEGINING', 'PREFERED', 'PREFERING', 'REFERED', 'REFERING',
  'ADMITED', 'ADMITING', 'PERMITED', 'PERMITING', 'REGRETED', 'FORGETED', 'CONTROLED',
  'CHANGABLE', 'PUBLICALLY', 'IMPORTANTER', 'IMPORTANTEST',
]);

// Function words and irregular adverbs a player may well type: accepted exactly as
// spelled, with no morphological family grown around them (who never becomes whos).
const DIRECT_WORDS = `too yet then here why how what who which whose whom especially than that
  this with from they them their these those been were will would could should shall may might
  must ought per via upon among within without across behind beyond plus except until since
  though although because unless whereas however therefore meanwhile otherwise instead besides
  moreover furthermore nevertheless nonetheless anyway anyhow somehow somewhere anywhere everywhere
  nowhere someone anyone everyone nobody somebody anybody everybody everything something anything
  nothing whatever whoever whenever wherever whichever thus hence henceforth thereby therein
  thereof thereto hereby wherein whereby whereupon moreover nonetheless nevertheless
  bit bitten did done had learned pants clothes pajamas upstairs downstairs impossible
  between against down each few for him least noon noun our out past poor she the while you your`.split(/\s+/).filter(Boolean);

// v7 everyday additions: common words players reach for that earlier chunks missed.
// As bases they grow their regular families (sheet -> sheets, mark -> marked).
const V7_EVERYDAY = `strength character chorus yacht queue choir chaos critique lawyer invention
  electricity effect electric foreign indeed instrument molecule opposite paragraph particular
  plural practice quart quotient several sheet slave soil syllable triangle vowel fat mark row`.split(/\s+/).filter(Boolean);

/** Count the vowel letters in a lowercase word (doubling rules care about one-syllable words). */
function vowelCount(word) {
  let n = 0;
  for (const ch of word) if ('aeiou'.includes(ch)) n += 1;
  return n;
}

/** Final-stressed verbs whose last consonant doubles despite two syllables
 *  (occur -> occurred, prefer -> preferred, admit -> admitted). */
const STRESSED_FINAL = new Set([
  'occur', 'begin', 'prefer', 'refer', 'admit', 'permit', 'commit', 'submit',
  'regret', 'forget', 'control', 'patrol', 'equip', 'compel', 'expel', 'infer',
  'transfer', 'defer', 'emit', 'omit', 'transmit', 'acquit', 'deter', 'recur',
]);

/** True when the final consonant doubles before -ed/-ing/-er (run -> running, stop -> stopped). */
function doublesFinal(word) {
  if (STRESSED_FINAL.has(word)) return true;
  return word.length <= 6 && vowelCount(word) === 1 && /[^aeiou][aeiou][bcdfgklmnprstz]$/.test(word);
}

/** Plural / third-person -s with the usual spelling changes. */
function pluralForm(word) {
  if (/(s|x|z|ch|sh)$/.test(word)) return word + 'es';
  if (/[^aeiou]y$/.test(word)) return word.slice(0, -1) + 'ies';
  if (/(hero|potato|tomato|echo|volcano|tornado|mango|cargo|veto|torpedo|buffalo|domino|mosquito)$/.test(word)) {
    return word + 'es';
  }
  // -f/-fe nouns that really pluralise to -ves (wolf -> wolves, knife -> knives).
  if (/(wolf|leaf|life|wife|knife|loaf|shelf|calf|half|self|elf|thief|scarf|dwarf|hoof|wharf)$/.test(word)) {
    return word.replace(/fe?$/, 'ves');
  }
  return word + 's';
}

/** Past tense -ed with the usual spelling changes. */
function pastForm(word) {
  if (word.endsWith('e')) return word + 'd';
  if (/[^aeiou]y$/.test(word)) return word.slice(0, -1) + 'ied';
  if (doublesFinal(word)) return word + word[word.length - 1] + 'ed';
  return word + 'ed';
}

/** Present participle -ing with the usual spelling changes. */
function ingForm(word) {
  if (word.endsWith('ie')) return word.slice(0, -2) + 'ying';
  if (/(ee|ye|oe)$/.test(word)) return word + 'ing';
  if (word.endsWith('e')) return word.slice(0, -1) + 'ing';
  if (doublesFinal(word)) return word + word[word.length - 1] + 'ing';
  return word + 'ing';
}

/** Comparative/superlative -er/-est for adjectives (quick -> quicker, happy -> happiest). */
function comparativeForms(word) {
  if (word.endsWith('e')) return [word + 'r', word + 'st'];
  if (/[^aeiou]y$/.test(word)) return [word.slice(0, -1) + 'ier', word.slice(0, -1) + 'iest'];
  if (doublesFinal(word)) {
    const doubled = word + word[word.length - 1];
    return [doubled + 'er', doubled + 'est'];
  }
  return [word + 'er', word + 'est'];
}

/** Agent -er for verbs (teach -> teacher, run -> runner, squeeze -> squeezer),
 *  with the -or spelling English wants after -ate and a few Latin stems
 *  (create -> creator, edit -> editor, act -> actor). */
function agentForm(word) {
  if (word.endsWith('ate')) return word.slice(0, -1) + 'or';
  if (['edit', 'visit', 'act', 'invent', 'direct', 'conduct', 'instruct'].includes(word)) return word + 'or';
  if (word.endsWith('e')) return word + 'r';
  if (doublesFinal(word)) return word + word[word.length - 1] + 'er';
  return word + 'er';
}

/** Adverb -ly with the usual spelling changes (quick -> quickly, gentle -> gently).
 *  Short y-words keep the y (shy -> shyly, dry -> dryly); -ue drops its e (true -> truly);
 *  -ll takes a bare -y (full -> fully, dull -> dully). */
function lyForm(word) {
  if (word === 'public') return 'publicly'; // the one -ic adjective that refuses -ally
  if (word.endsWith('ic')) return word + 'ally';
  if (/[^aeiou]y$/.test(word)) return word.length <= 3 ? word + 'ly' : word.slice(0, -1) + 'ily';
  if (word.endsWith('le') && word.length > 3) return word.slice(0, -1) + 'y';
  if (word.endsWith('ue')) return word.slice(0, -1) + 'ly';
  if (word.endsWith('ll')) return word + 'y';
  return word + 'ly';
}

/** Noun -ness (happy -> happiness, kind -> kindness; short y-words keep the y: dryness). */
function nessForm(word) {
  return /[^aeiou]y$/.test(word) && word.length >= 4 ? word.slice(0, -1) + 'iness' : word + 'ness';
}

/** Adjective -less (mercy -> merciless, pity -> pitiless, care -> careless). */
function lessForm(word) {
  return /[^aeiou]y$/.test(word) && word.length >= 4 ? word.slice(0, -1) + 'iless' : word + 'less';
}

/** Adjective -ful (beauty -> beautiful, care -> careful). */
function fulForm(word) {
  return /[^aeiou]y$/.test(word) ? word.slice(0, -1) + 'iful' : word + 'ful';
}

/** Adjective -able, keeping both spellings where English allows both (usable / useable),
 *  and the doubled-consonant spelling where English wants it (stoppable, cuttable). */
function ableForms(word) {
  const forms = [word + 'able'];
  if (word.endsWith('e')) forms.push(word.slice(0, -1) + 'able');
  if (/[^aeiou]y$/.test(word)) forms.push(word.slice(0, -1) + 'iable');
  if (doublesFinal(word)) forms.push(word + word[word.length - 1] + 'able');
  return forms;
}

/** Adjective -al (nature -> natural, music -> musical). */
function alForms(word) {
  const forms = [word + 'al'];
  if (word.endsWith('e')) forms.push(word.slice(0, -1) + 'al');
  if (word.endsWith('ter')) forms.push(word.slice(0, -2) + 'ral'); // center -> central
  return forms;
}

/** Adjective -ous (danger -> dangerous, fame -> famous). */
function ousForms(word) {
  if (/[^aeiou]y$/.test(word)) return [word.slice(0, -1) + 'ious'];
  const forms = [word + 'ous'];
  if (word.endsWith('e')) forms.push(word.slice(0, -1) + 'ous');
  return forms;
}

/** Noun -dom (king -> kingdom, free -> freedom, wise -> wisdom). */
function domForm(word) {
  return word === 'wise' ? 'wisdom' : word + 'dom';
}

/** Adjective -ive (act -> active, create -> creative). */
function iveForms(word) {
  const forms = [word + 'ive'];
  if (word.endsWith('e')) forms.push(word.slice(0, -1) + 'ive');
  return forms;
}

/** Adjective -y from a noun (rain -> rainy, sun -> sunny, health -> healthy). */
function yForm(word) {
  if (doublesFinal(word)) return word + word[word.length - 1] + 'y';
  if (word.endsWith('e')) return word.slice(0, -1) + 'y';
  return word + 'y';
}

/** Verb -en (wide -> widen, dark -> darken, strength -> strengthen). */
function enForm(word) {
  return word.endsWith('e') ? word + 'n' : word + 'en';
}

// Curated suffix families: suffixes English only grants to some stems take a stem list,
// so the forge accepts government / happiness / quickly / readable / natural / dangerous /
// active / childish / friendship / freedom / rainy / darken without inventing tablements.
const SUFFIX_FAMILIES = {
  ment: `govern develop enjoy employ move agree arrange manage replace improve announce judge pay
    treat argue assign attach engage excite measure settle state depart invest punish amuse equip
    refine require retire adjust advertise amaze achieve assess entertain establish equip`,
  ness: `happy kind sad dark bright soft hard weak strong sick ill well glad mad sorry ready busy
    easy lazy crazy silly funny sunny rainy cloudy windy snowy foggy dusty dirty clean clear pure
    sure safe true real fair just honest polite rude proud shy brave calm gentle humble noble simple
    single double whole full empty heavy light thick thin wide narrow deep shallow steep flat rough
    smooth sharp sweet sour bitter salty spicy fresh stale ripe tender fluffy fuzzy shiny good great lonely lovely lively ugly
    bad aware awake alive alone apart asleep awake careful cheerful delightful eager faithful fearful
    grateful harmful helpful hopeful joyful merciful painful peaceful pitiful playful plentiful
    powerful restful skillful sorrowful thankful thoughtful useful wonderful youthful zestful
    smart nervous friendly lucky free important different special famous popular delicious hot cold
    warm cool wet dry loud quiet dangerous small short young quick slow`,
  ly: `quick slow hard soft loud quiet bright dark clear clean pure sure safe true real fair just
    honest polite rude proud shy brave calm gentle humble noble simple single double whole full
    empty heavy light thick thin wide narrow deep shallow steep flat rough smooth sharp sweet sour
    bitter salty spicy fresh stale ripe tender fluffy fuzzy shiny happy sad kind good great bad
    glad mad sorry ready busy easy lazy crazy silly funny sunny rainy cloudy windy snowy foggy
    dusty dirty basic tragic magic public specific automatic scientific final formal normal general
    special central natural national personal seasonal regional cultural musical logical magical
    careful hopeful useful thankful powerful beautiful dutiful merciful pitiful plentiful joyful
    playful peaceful restful skillful thoughtful wonderful youthful zestful cheerful delightful
    eager faithful fearful grateful harmful helpful painful sorrowful free lucky popular smart
    nervous friendly important different famous delicious dangerous strong weak small short young
    warm cold hot cool wet dry high certain probable possible exact literal definite complete
    perfect extreme incredible fortunate rare bare near week month year day fortunate`,
  able: `read wash accept use move change love like hate teach learn play watch listen speak write rely squeeze
    break take make see hear feel find keep bring think buy sell pay meet build send spend grow
    open close turn start stop help ask tell show live sit stand lose include continue set lead
    understand follow create allow add win offer remember consider appear wait serve die stay fall
    cut reach kill remain suggest raise pass sell require report decide pull hope develop carry
    drive dance sing fish hunt camp hike swim paint draw cook bake garden move remove replace
    repair repeat return review roll run send set show sign state stop take teach tell test think
    tie touch train view visit wait walk wash watch wrap work enjoy employ manage measure settle
    state treat argue assign attach engage excite measure settle state depart invest punish amuse
    equip refine require retire adjust advertise amaze achieve assess entertain establish govern
    understand consider remember win cut stop sit set hike swim see get let put run dream believe
    lead rule follow edit visit act invent direct`,
  al: `nature music origin center nation person season region culture logic magic`,
  ous: `danger fame mountain adventure courage joy glory vigor humor mystery victory nerve envy`,
  ive: `act create attract invent explode extend defend offend pretend intend collect connect
    correct direct select detect protect respect reflect infect inject expense`,
  ful: `care help hope use thank power beauty duty mercy pity plenty joy play rest skill sorrow
    thought wonder youth zest cheer delight faith fear grace harm pain peace`,
  less: `care home hope use help fear harm pain rest sleep end price name shape form doubt fault
    fruit heart law life limit meaning mercy motion noise peer pity power sense shame sleep speech
    spot stain taste thought time tire touch use voice waste weight worth`,
  ish: `child fool self boy girl man woman baby book`,
  ship: `friend leader member partner owner author citizen scholar champion relation`,
  hood: `child mother father brother sister neighbor adult parent baby widow priest knight`,
  dom: `king free wise bore martyr star`,
  y: `rain snow sun wind cloud dirt sleep health wealth stealth luck mud dust rust sand rock stone
    ice smoke fog mist dew frost storm thunder`,
  en: `wide dark strength length deep short broad soft hard sharp weak thick bright quiet less`,
};

/** True when a base belongs to one curated suffix family (list membership, not spelling). */
function inFamily(family, word) {
  return SUFFIX_FAMILIES[family].split(/\s+/).includes(word);
}

// Bases that are already inflected forms (irregulars, supplement -ing/-ed/-s forms) grow
// no further family: gotten never becomes gottened, playing never becomes playinger.
const INFLECTED_EXCEPTIONS = new Set(['seed', 'speed', 'need', 'feed', 'breed', 'weed', 'bed']);
function isInflectedBase(word) {
  if (IRREGULAR_SET.has(word)) return true;
  if (/es$/.test(word) && word.length > 3) return true;
  if (/s$/.test(word) && BASE_WORDS.has(word.slice(0, -1))) return true;
  if (/(ing|ed)$/.test(word) && !INFLECTED_EXCEPTIONS.has(word)) return true;
  return false;
}

/** The curated suffix families one base belongs to (see SUFFIX_FAMILIES). */
function addCuratedSuffixes(word, add) {
  if (inFamily('ly', word) || /(ful|less|ive|ous|al|ic|ent|ant)$/.test(word)) add(lyForm(word));
  if (inFamily('ness', word)) add(nessForm(word));
  if (inFamily('ment', word)) add(word + 'ment');
  if (inFamily('ful', word)) add(fulForm(word));
  if (inFamily('less', word)) add(lessForm(word));
  if (inFamily('able', word)) for (const form of ableForms(word)) add(form);
  if (inFamily('al', word)) for (const form of alForms(word)) add(form);
  if (inFamily('ous', word)) for (const form of ousForms(word)) add(form);
  if (inFamily('ive', word)) for (const form of iveForms(word)) add(form);
  if (inFamily('y', word)) add(yForm(word));
  if (inFamily('ish', word)) add(word + 'ish');
  if (inFamily('ship', word)) add(word + 'ship');
  if (inFamily('hood', word)) add(word + 'hood');
  if (inFamily('dom', word)) add(domForm(word));
  if (inFamily('en', word)) add(enForm(word));
}

// Adjectives that really take -er/-est, so smaller / younger / strongest forge
// without the forge inventing comparatives for nouns.
const COMPARATIVE_ADJECTIVES = new Set(`small short young strong smart weak quick slow soft hard
  loud quiet clean dirty safe dangerous delicious famous popular special different important
  nervous friendly brave simple lucky free easy busy ready happy sad angry tired hungry thirsty
  sick healthy fast big tall long old new good bad great awesome amazing terrible wonderful
  beautiful pretty ugly funny serious kind silly crazy calm excited surprised bored interested
  worried proud shy lonely helpful careful hot cold warm cool wet dry smooth rough bright dark
  light heavy empty full narrow wide thick thin deep shallow steep flat round square sharp
  straight sweet sour bitter salty spicy fresh stale ripe tender fluffy fuzzy shiny rich poor
  glad mad sorry lazy sunny rainy cloudy windy snowy foggy dusty pure sure true real fair just
  honest polite rude humble noble single double whole great`.split(/\s+/).filter(Boolean));

// Strong verbs whose past tense English spells irregularly (run -> ran, go -> went):
// their real pasts arrive as IRREGULARS bases, so the regular -ed rule must stay silent
// for them or the forge would accept runned / goed / eated.
const STRONG_PAST = new Set(`run go eat drink speak write teach catch buy think sleep keep
  feel leave meet sit stand lose pay say hear build send win sell tell hold come give take
  see break choose drive fall find get know grow wear bring spend begin sing ring swim
  forget hide ride shake steal wake tear bear draw fly blow throw understand become
  overcome arise awake bear beat bite bleed breed creep deal dream dwell feed fight flee
  fling forbid freeze grind hang hurt kneel lead leap learn lend lie light mean seek sell
  shine shoot shrink sink slide smell spell spill spin split spoil spread spring stick
  sting strike swear sweep swell swing tread weep wind withdraw wring`.split(/\s+/).filter(Boolean));

/** Every first-generation form one base word grows: the base plus its regular family. */
function expandBase(word) {
  const forms = new Set();
  const add = (form) => {
    if (form && form.length >= 3 && form.length <= 13 && /^[a-z]+$/.test(form)) forms.add(form);
  };
  add(word);
  if (isInflectedBase(word)) {
    // Inflected bases grow no plural/past/-ing family, but curated suffixes still apply:
    // less (an irregular) still lessens, gotten never becomes gottened.
    if (!IRREGULAR_SET.has(word)) add(pluralForm(word));
    addCuratedSuffixes(word, add);
    return forms;
  }
  add(pluralForm(word));
  if (!STRONG_PAST.has(word)) add(pastForm(word));
  add(ingForm(word));
  // Comparatives only for curated adjectives and genuinely short ones: long
  // Latinate adjectives take "more", never -er (important -> more important).
  if (COMPARATIVE_ADJECTIVES.has(word)
    || (word.length <= 7 && (inFamily('ly', word) || /[^aeiou]y$/.test(word) || word.length <= 4))) {
    for (const form of comparativeForms(word)) add(form);
  }
  if (inFamily('able', word)) add(agentForm(word));
  addCuratedSuffixes(word, add);
  return forms;
}

/** Second-generation forms: plurals of derived nouns, -ly of derived adjectives and
 *  -ing participles (surprising -> surprisingly), un- forms. */
function expandDerived(forms) {
  const grown = new Set();
  const add = (form) => {
    if (form && form.length >= 3 && form.length <= 13 && /^[a-z]+$/.test(form)) grown.add(form);
  };
  for (const form of forms) {
    if (/(er|ment|ness|ship|dom)$/.test(form)) add(pluralForm(form));
    if (/(ful|ous|ive|al)$/.test(form)) add(form + 'ly');
    if (form.endsWith('ing') && form.length >= 6) add(form + 'ly');
    if (form.endsWith('ful')) add(form + 'ness');
    if (form.endsWith('able')) add('un' + form);
  }
  return grown;
}

// Curated prefix families: only bases that really take each prefix, so the forge accepts
// unhappy / rebuild / disagree / mistake / overcome without inventing untables.
const PREFIX_FAMILIES = {
  un: `happy lucky fair kind safe true real well known able certain clear common equal expected
    familiar fortunate friendly grateful healthy honest just pleasant popular ready regular reliable
    sure tidy usual welcome willing worthy aware comfortable complete correct even finished grateful
    lock open invite answer finish expect cover dress tie wrap pack fold button zip do make`,
  re: `build read write make use try start open close turn play work call check count cover enter
    fill form grow heat join kick learn live look move paint pass plant print push raise reach
    record roll run send set show sign state stop take teach tell test think
    tie touch train view visit wait walk wash watch wrap do`,
  dis: `agree appear like honest order cover obey please trust qualify connect continue count mount`,
  mis: `take lead read spell use place treat judge match count fire behave calculate`,
  over: `come flow look take work sleep eat run turn charge load cook draw estimate`,
  pre: `view pay set heat school date order cook exist determine`,
  out: `run grow side line number weigh last live stand`,
  under: `stand take go line score water ground cover estimate`,
};

/** Add one curated prefix family: the prefixed base plus its -ed/-ing/-ly/-ness kin. */
function addPrefixFamily(words, bases, prefix, familyText) {
  const add = (form) => {
    if (form && form.length >= 3 && form.length <= 13 && /^[a-z]+$/.test(form)) {
      words.add(form.toUpperCase());
    }
  };
  for (const base of familyText.split(/\s+/).filter(Boolean)) {
    if (!bases.has(base)) continue;
    const prefixed = prefix + base;
    add(prefixed);
    add(pastForm(prefixed));
    add(ingForm(prefixed));
    add(pluralForm(prefixed));
    if (prefix === 'un') { // only un- prefixes adjectives, so only it grows -ly/-ness kin
      add(lyForm(prefixed));
      add(nessForm(prefixed));
    }
  }
}

/** The irregular bases as a set, so expansion leaves their forms alone. */
const IRREGULAR_SET = new Set(IRREGULARS.split(/\s+/).filter(Boolean));

/** The authored base vocabulary before morphological expansion (kept for the size report). */
export const BASE_WORDS = new Set(
  (WORD_CHUNKS.join(' ') + ' ' + EXTRA_CHUNKS.join(' ') + ' ' + SUPPLEMENT + ' ' + V6_EVERYDAY + ' ' + V7_EVERYDAY.join(' ') + ' ' + IRREGULARS)
    .split(/\s+/).filter(Boolean).map((w) => w.toLowerCase()),
);

/**
 * The forge dictionary: every authored base word plus the regular English family it grows
 * (plurals, -ed, -ing, -er/-est, -ly, -ness, -ment, -ful, -less, -able, -al, -ous, -ive,
 * -y, -ish, -en, -ship, -dom, second-generation forms, and curated un-/re-/dis-/mis-/
 * over-/pre-/out-/under- families). Morphology, not a pasted word list: a few thousand
 * authored bases cover well over eight thousand playable words, so real words forge.
 */
export const WORDS = (() => {
  const words = new Set();
  for (const base of BASE_WORDS) {
    const first = expandBase(base);
    for (const form of first) words.add(form.toUpperCase());
    for (const form of expandDerived(first)) words.add(form.toUpperCase());
  }
  for (const [prefix, family] of Object.entries(PREFIX_FAMILIES)) {
    addPrefixFamily(words, BASE_WORDS, prefix, family);
  }
  for (const direct of DIRECT_WORDS) words.add(direct.toUpperCase());
  for (const blocked of BLOCKED) words.delete(blocked);
  return words;
})();

/** Words the forge can open a round (or a reforge) with: friendly lengths, common endings. */
export const START_WORDS = [
  'EMBER', 'ANVIL', 'FORGE', 'RIVER', 'LANTERN', 'HARBOR', 'MEADOW', 'COPPER', 'SILVER',
  'WILLOW', 'ORCHARD', 'THUNDER', 'CRYSTAL', 'VELVET', 'ANCHOR', 'GARDEN', 'MARBLE', 'ROCKET',
  'SADDLE', 'TEMPLE', 'VOYAGE', 'WALNUT', 'ZEPHYR', 'CINDER', 'FALCON', 'GLACIER', 'HAMMER', 'ISLAND',
  'CASTLE', 'BRIDGE', 'CANDLE', 'MIRROR', 'POCKET', 'VELVET', 'WINTER', 'SUMMER', 'AUTUMN',
].filter((w) => WORDS.has(w));
