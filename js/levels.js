import { mulberry32, nextId, GRID_SIZE } from "./config.js";

export const KEY = { R: "coral", C: "cream", M: "mint", P: "peach", G: "gold", V: "violet", S: "sky", U: "rust" };
export const LETTER = Object.fromEntries(Object.entries(KEY).map(([k, v]) => [v, k]));

export const HANDMADE = [
  { name: "Heart", rows: [
    "................",
    "................",
    "...RRRR..PPPP...",
    "..RRRRRRPPPPPP..",
    "..RRRRRRPPPPPP..",
    "..RRRRRRRRPPPP..",
    "...RRRRRRRRPP...",
    "...RRRRRRRRR....",
    "....RRRRRRRR....",
    ".....RRRRRR.....",
    "......RRRR......",
    ".......RR.......",
    "................",
    "................",
    "................",
    "................"
  ] },
  { name: "Star", rows: [
    "................",
    ".......GG.......",
    "......GGGG......",
    "......GGGG......",
    "...GGGGGGGGGG...",
    "..GGGGGGGGGGGG..",
    "...GGGGCCGGGG...",
    "....GGCCCCGG....",
    "....GGCCCCGG....",
    "...GGGCCCCGGG...",
    "...GG.CCCC.GG...",
    "..GG...CC...GG..",
    "..G..........G..",
    "................",
    "................",
    "................"
  ] },
  { name: "Apple", rows: [
    "................",
    "........MM......",
    ".......MM.......",
    "......MM........",
    "....RRRRRRR.....",
    "...RRRRRRRRR....",
    "..RRRRRRRRRRR...",
    "..RRRRRRRRRRR...",
    "..RRRRRRRRRRR...",
    "..RRRRRRRRRRR...",
    "...RRRRRRRRR....",
    "...RRRRRRRRR....",
    "....RRRRRRR.....",
    ".....RR.RR......",
    "................",
    "................"
  ] },
  { name: "Fish", rows: [
    "................",
    "................",
    "..........SS....",
    "....SSSSSSSSS...",
    "...SSSSSSSSSSSS.",
    "..SSSCCSSSSSS.S.",
    "..SSSSSSSSSSS.SS",
    "..SSSSSSSSSSSS.S",
    "..SSSCCSSSSSS.S.",
    "...SSSSSSSSSSSS.",
    "....SSSSSSSSS...",
    "..........SS....",
    "................",
    "................",
    "................",
    "................"
  ] },
  { name: "Flower", rows: [
    "................",
    "......VVVV......",
    "....VVVVVVVV....",
    "...VV.VVVV.VV...",
    "...V...GG...V...",
    "..VV..GGGG..VV..",
    "..VVV.GGGG.VVV..",
    "...VV.GGGG.VV...",
    "...VV..GG..VV...",
    "....VV....VV....",
    ".....VVVVVV.....",
    "......VVVV......",
    "................",
    "................",
    "................",
    "................"
  ] },
  { name: "Balloon", rows: [
    "..................",
    "......RRRRRR......",
    "....RRRRRRRRRR....",
    "...RRRRRRRRRRRR...",
    "...RRRRCCRRRRRR...",
    "...RRRRRRRRRRRR...",
    "...RRRRRRRRRRRR...",
    "....RRRRRRRRRR....",
    ".....RRRRRRRR.....",
    "......RRRRRR......",
    ".......RRRR.......",
    "........SS........",
    "........SS........",
    "........SS........",
    ".......SSSS.......",
    "......S.SS.C......",
    "..................",
    ".................."
  ] },
  { name: "Duck", rows: [
    "..................",
    "..................",
    ".........GGGG.....",
    "........GGGGGG....",
    "........GGCCGG....",
    "......PPGGGGGG....",
    "......PP.GGGG.....",
    ".....GGGGGGGGG....",
    "....GGGGGGGGGGG...",
    "....GGGGGGGGGGG...",
    "...GGGGGGGGGGGG...",
    "...GGGGGGGGGGG....",
    "....GGGGGGGGG.....",
    ".....GG...GG......",
    ".....SS...SS......",
    "..................",
    "..................",
    ".................."
  ] },
  { name: "Cupcake", rows: [
    "..................",
    "..................",
    "........RR........",
    ".......RRRR.......",
    ".....CCCCCCCC.....",
    "....CCCCCCCCCC....",
    "...CCCCCCCCCCCC...",
    "...CCCCCCCCCCCC...",
    "...PPPPPPPPPPPP...",
    "...PPPPPPPPPPPP...",
    "...P.PPPPPPPP.P...",
    "...PPPPPPPPPPPP...",
    "...P.PPPPPPPP.P...",
    "....PPPPPPPPPP....",
    ".....PPPPPPPP.....",
    "..................",
    "..................",
    ".................."
  ] },
  { name: "Tree", rows: [
    "..................",
    ".......MMMM.......",
    "......MMMMMM......",
    ".....MMMMMMMM.....",
    "....MMMMMMMMMM....",
    ".....MMMMMMMM.....",
    "....MMMMMMMMMM....",
    "...MMMMMMMMMMMM...",
    "....MMMMMMMMMM....",
    "...MMMMMMMMMMMM...",
    "..MMMMMMMMMMMMMM..",
    "........UU........",
    "........UU........",
    "........UU........",
    ".......UUUU.......",
    "......GG.GG.......",
    "..................",
    ".................."
  ] },
  { name: "Ice Cream", rows: [
    "..................",
    "......PPPPPP......",
    ".....PPPPPPPP.....",
    ".....PPCCPPPP.....",
    "....PPPPPPPPPP....",
    "....RRRRRRRRRR....",
    "....RRRRRRRRRR....",
    ".....RRRRRRRR.....",
    "......CCCCCC......",
    "......CCCCCC......",
    ".......CCCC.......",
    ".......CCCC.......",
    "........CC........",
    "........CC........",
    ".........C........",
    "..................",
    "..................",
    ".................."
  ] },
  { name: "House", rows: [
    "....................",
    "....................",
    ".........UU.........",
    "........UUUU........",
    ".......UUUUUU.......",
    "......UUPPPPUU......",
    ".....UUPPPPPPUU.....",
    "....UUPPPPPPPPUU....",
    "...UUPPPPPPPPPPUU...",
    "...PPPPPPPPPPPPPP...",
    "...PPSSSSPPSSSSPP...",
    "...PPSSSSPPSSSSPP...",
    "...PPSSSSPPSSSSPP...",
    "...PPPPPPPPPPPPPP...",
    "...PPPPUUUUPPPPPP...",
    "...PPPPUUUUPPPPPP...",
    "...PPPPUUUUPPPPPP...",
    "...PPPPUUUUPPPPPP...",
    "....................",
    "...................."
  ] },
  { name: "Cat", rows: [
    "....................",
    "....................",
    "...GG..........GG...",
    "...GGG........GGG...",
    "...GGGGGGGGGGGGGG...",
    "...GGGGGGGGGGGGGG...",
    "...GGCCGGGGGGCCGG...",
    "...GGCCGGGGGGCCGG...",
    "...GGGGGGGGGGGGGG...",
    "...GGGGGRRRRGGGGG...",
    "...GGGGGGGGGGGGGG...",
    "....GGGGGGGGGGGG....",
    ".....GGGGGGGGGG.....",
    "....GGGGGGGGGGGG....",
    "...GGG........GGG...",
    "...GG..........GG...",
    "...GG..........GG...",
    "....................",
    "....................",
    "...................."
  ] },
  { name: "Mushroom", rows: [
    "....................",
    ".......RRRRRR.......",
    ".....RRRRRRRRRR.....",
    "....RRRRRRRRRRRR....",
    "...RRRCRRRRRCRRRR...",
    "...RRRRRRCRRRRRRR...",
    "...RRRRRRRRRRRRRR...",
    "...RRRRRRRRRRRRRR...",
    "....RRPPPPPPPPRR....",
    ".....PPPPPPPPPP.....",
    "......CCCCCCCC......",
    "......CCCCCCCC......",
    "......CCMMCMMC......",
    "......CCCCCCCC......",
    "......CCCCCCCC......",
    "......CCCCCCCC......",
    ".......CCCCCC.......",
    "....................",
    "....................",
    "...................."
  ] },
  { name: "Owl", rows: [
    "....................",
    "......UU....UU......",
    "......UUUUUUUU......",
    ".....UUGUGUGUUU.....",
    "....UUUUUUUUUUUU....",
    "...UUCCUUUUUUCCUU...",
    "...UCCCCUUUUCCCCU...",
    "...UCCRCCUUCCRCCU...",
    "...UUCCUUUUUUCCUU...",
    "....UUUUUGGUUUUU....",
    "....UUUGGGGGGUUU....",
    "....UUUUGGGGUUUU....",
    ".....UUUUUUUUUU.....",
    ".....UUGUUUUGUU.....",
    "......UUUUUUUU......",
    "......UU....UU......",
    ".....UU......UU.....",
    "....................",
    "....................",
    "...................."
  ] },
  { name: "Boat", rows: [
    "....................",
    "....................",
    ".........CC.........",
    ".........CC.........",
    ".........CC.........",
    "........CCCC........",
    ".......CCRRCC.......",
    "......CCRRRRCC......",
    ".....CCRRRRRRCC.....",
    "....CCRRRRRRRRCC....",
    "........CCCC........",
    "........CCCC........",
    "...UUUUUUUUUUUUUU...",
    "....UUUUUUUUUUUU....",
    ".....UUUUUUUUUU.....",
    "..SSSSSSSSSSSSSSSS..",
    ".SSSSSSSSSSSSSSSSSS.",
    "....................",
    "....................",
    "...................."
  ] },
  { name: "Toadstool", rows: [
    "..........................",
    "...........RRRR...........",
    ".........RRRRRRRR.........",
    ".......RRRRRRRRRRRR.......",
    "......RRRRRRRRRRRRRR......",
    ".....RRRRCRRRRRRCRRRR.....",
    "....RRRRRRRRRRRRRRRRRR....",
    "....RRRRRRRRCRRRRRRRRR....",
    "...RRRRRRRRRRRRRRRRRRRR...",
    "...RRRRRRRRRRRRRRRRRRRR...",
    "...RRRRRRCRRRRRRRCRRRRR...",
    "...RRRRRRRRRRRRRRRRRRRR...",
    "....RRRRRRRRRRRRRRRRRR....",
    "....RRRRRPPPPPPPPRRRRR....",
    ".....RRRPPPPPPPPPPRRR.....",
    "......PPCCCCCCCCCCPP......",
    ".......CCCCCCCCCCCC.......",
    ".......CCCRCCCRCCCC.......",
    ".......CCCCCCCCCCCC.......",
    ".......CCPCCCCCCPCC.......",
    ".......CCCCPCCPCCCC.......",
    ".......CCCCCCCCCCCC.......",
    "........CCCCCCCCCC........",
    ".....MM..CCCCCCCC..MM.....",
    "....MMMMMCCCCCCCCMMMMM....",
    "...MMMMMMMMMMMMMMMMMMMM...",
    "...MMMMMMMMMMMMMMMMMMMM...",
    "..MMMMM.MMMMMMMMMM.MMMMM..",
    "...MMM...MMMMMMMM...MMM...",
    ".........................."
  ] },
  { name: "Penguin", rows: [
    "......................",
    ".........CCCC.........",
    ".......CCCCCCCC.......",
    "......CCCCCCCCCC......",
    "......CCSSCCSSCC......",
    "......CCSSCCSSCC......",
    "......CCCCCCCCCC......",
    "......CCCCGGCCCC......",
    ".....CCCCCCCCCCCC.....",
    "....CCCCCCCCCCCCCC....",
    "....CCCCCCCCCCCCCC....",
    "....CCCCCCCCCCCCCC....",
    "...CCCCCCCCCCCCCCCC...",
    "...CCCCPPPPPPCCCCCC...",
    "...CCCCCCCCCCCCCCCC...",
    "...CCCC......CCCCCC...",
    "...CCCC......CCCCCC...",
    "....CCC......CCCCC....",
    "....GGG......GGGG.....",
    "....GGG......GGGG.....",
    "......................",
    "......................"
  ] },
  { name: "Butterfly", rows: [
    "......................",
    "..VVVV..........SSSS..",
    ".VVVVVV........SSSSSS.",
    ".VVVVVVV......SSSSSSS.",
    ".VVVGGVV......SSGGSSS.",
    ".VVGGGGV......SGGGGSS.",
    ".VVVGGVV......SSGGSSS.",
    "..VVVVVV..GG..SSSSSS..",
    "...VVVV..GGGG..SSSS...",
    ".........GGGG.........",
    "...RRRR..GGGG..PPPP...",
    "..RRRRRR..GG..PPPPPP..",
    ".RRRGGRR......PPGGPP..",
    ".RRGGGGR......PPGGGPP.",
    ".RRRGGRR......PPGGPPP.",
    ".RRRRRRR......PPPPPPP.",
    ".RRRRRR........PPPPPP.",
    "..RRRR..........PPPP..",
    "......................",
    "......................",
    "......................",
    "......................"
  ] },
  { name: "Rainbow", rows: [
    "......................",
    "......................",
    ".....RRRRRRRRRRRR.....",
    "....RRRRRRRRRRRRRR....",
    "...RRGGGGGGGGGGGGRR...",
    "...RRGGGGGGGGGGGGRR...",
    "..RRGGPPPPPPPPPPGGRR..",
    "..RRGPPPPPPPPPPPPGRR..",
    "..RRGPPSSSSSSSSPPGRR..",
    "..RRGPPSSSSSSSSPPGRR..",
    "..RRGPPSSVVVVSSPPGRR..",
    "..RRGPPSSVVVVSSPPGRR..",
    "..RRGPPSS....SSPPGRR..",
    "..RRGPPSS....SSPPGRR..",
    "..RRGPPSS....SSPPGRR..",
    "...RGPPSS....SSPPR....",
    "...RGPP........PPR....",
    "....R............R....",
    "......................",
    "......................",
    "......................",
    "......................"
  ] },
  { name: "Fox", rows: [
    "......................",
    "...UU...........UU....",
    "...UUU.........UUU....",
    "...UUUUUUUUUUUUUUU....",
    "...UUUUUUUUUUUUUUU....",
    "...UUCCUUUUUUUCCUU....",
    "...UCCCCUUUUUCCCCU....",
    "...UCCUCCUUUUCCUCU....",
    "...UUUUUUUCCCCUUUU....",
    "...UUUUUUUCCCCUUUU....",
    "...UUUUCCCCCCCCUUU....",
    "....UUUUCCCCCCUUU.....",
    "....UUUUUUUUUUUUU.....",
    ".....UUUCCCCCUUU......",
    "......UUUUUUUUU.......",
    "......UU.UUU.UU.......",
    ".....UU...U...UU......",
    ".....CC.......CC......",
    "......................",
    "......................",
    "......................",
    "......................"
  ] },
  { name: "Cake", rows: [
    "......................",
    ".......R...R...R......",
    ".......R...R...R......",
    "......GGG.GGG.GGG.....",
    ".....CCCCCCCCCCCCC....",
    "....CCCCCCCCCCCCCCC...",
    "...CCCCCCCCCCCCCCCCC..",
    "...PPPPPPPPPPPPPPPPP..",
    "...PPVVVVVVVVVVVVPP...",
    "...PPVVVVVVVVVVVVPP...",
    "...PPVVVVVVVVVVVVPP...",
    "...PPPPPPPPPPPPPPPP...",
    "...CCCCCCCCCCCCCCCC...",
    "...CCCCCCCCCCCCCCCC...",
    "...C.C.C.C.C.C.C.CC...",
    "...CCCCCCCCCCCCCCCC...",
    "...C.C.C.C.C.C.C.CC...",
    "...CCCCCCCCCCCCCCCC...",
    "......................",
    "......................",
    "......................",
    "......................"
  ] },
  { name: "Robot", rows: [
    "........................",
    "..........SSSS..........",
    ".........SSSSSS.........",
    ".........SCCCCS.........",
    ".........SCCCCS.........",
    ".........SSSSSS.........",
    "...........SS...........",
    ".......GGGGGGGGGG.......",
    "......GGGGGGGGGGGG......",
    "......GGVVVVVVVVGG......",
    "......GGVVVVVVVVGG......",
    "......GGGGGGGGGGGG......",
    "......GG......GGGG......",
    "......GG......GGGG......",
    ".....UUUU....UUUUUU.....",
    ".....UUUU....UUUUUU.....",
    ".....U..U....U....U.....",
    ".....U..U....U....U.....",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................"
  ] },
  { name: "Unicorn", rows: [
    "........................",
    ".............GG.........",
    "............GG..........",
    "...........GG...........",
    "..........VVVV..........",
    ".........VVVVVV.........",
    "........VVCCVVVV........",
    "........VVCCVVVV........",
    ".......VVVVVVVVVV.......",
    ".......VVRRVVVVVV.......",
    "......PPVVVVVVVVVV......",
    ".....PP.VVVVVVVVVV......",
    "........VVVVVVVVVVV.....",
    "........VVVVVVVVVVV.....",
    "........VVVVVVVVVV......",
    "........VV..VV..VV......",
    "........VV..VV..VV......",
    "........SS..SS..SS......",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................"
  ] },
  { name: "Snail", rows: [
    "........................",
    "........................",
    "..........PPPPPP........",
    "........PPPPPPPPPP......",
    ".......PPPRRRRPPPPP.....",
    "......PPPPRRRRRRPPPP....",
    "......PPPRRCCCCRRPPP....",
    "......PPPRRCCCCRRPPP....",
    "......PPPPRRRRRRPPPP....",
    ".......PPPPPRRPPPPP.....",
    "........PPPPPPPPPP......",
    "..GGGG...PPPPPPPP.......",
    ".GGGGGGGGPPPPPPP........",
    ".GGCCGGGGGGGGGGG........",
    ".GGGGGGGGGGGGGGG........",
    "..GGGGGGGGGGGGG.........",
    "...MMMMMMMMMMMM.........",
    "...MM........MM.........",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................"
  ] },
  { name: "Castle", rows: [
    "........................",
    "...SS....SSSS....SS.....",
    "...SS....SSSS....SS.....",
    "..SSSS..SSSSSS..SSSS....",
    "..SSSS..SSSSSS..SSSS....",
    "..SSSSSSSSSSSSSSSSSS....",
    "..SSSSSSSSSSSSSSSSSS....",
    "..SS..SSSSSSSSSS..SS....",
    "..SS..SSSSSSSSSS..SS....",
    "..SSSSSSPPPPPPSSSSSS....",
    "..SSSSSSPPPPPPSSSSSS....",
    "..SSSSSSPPPPPPSSSSSS....",
    "..SSGGSSPPPPPPSSGGSS....",
    "..SSGGSSPPPPPPSSGGSS....",
    "..SSSSSSPPUUPPSSSSSS....",
    "..SSSSSSPPUUPPSSSSSS....",
    "..SSSSSSPPUUPPSSSSSS....",
    "..SSSSSSSSSSSSSSSSSS....",
    "..UUUUUUUUUUUUUUUUUU....",
    "..UUUUUUUUUUUUUUUUUU....",
    "........................",
    "........................",
    "........................",
    "........................"
  ] },
  { name: "Dragon", rows: [
    "..........................",
    ".................RR.......",
    "................RRRR......",
    "..MM............R..R......",
    "..MMMM.........RRRR.......",
    "...MMMMMM.....MMMM........",
    "...MMMMMMMMMMMMMMM........",
    "....MMCCMMMMMMMMMM........",
    "....MMCCMMMMMMMMMMM.......",
    "....MMMMMMRRMMMMMMMM......",
    ".....MMMMMMMMMMMMMMMM.....",
    ".....MMMMMMMMMMMM.MMM.....",
    "......MMMMMMMMMM...MMM....",
    "......MMMMMMMM......MM....",
    ".....MMMM..MMM............",
    "....MMMM....MMM..GG.......",
    "...MMMM......MM.GGGG......",
    "...MMM........M.GGGG......",
    "...VV...........GG........",
    "...VV.....................",
    "..........................",
    "..........................",
    "..........................",
    "..........................",
    "..........................",
    ".........................."
  ] },
  { name: "Aquarium", rows: [
    "..........................",
    "..SSSSSSSSSSSSSSSSSSSSSS..",
    "..S....................S..",
    "..S..GG..........VV....S..",
    "..S.GGGG........VVVV...S..",
    "..S.GGGG.........VV....S..",
    "..S..GG...PP...........S..",
    "..S......PPPP..........S..",
    "..S.....PPPPPP...GG....S..",
    "..S......PPPP...GGGG...S..",
    "..S.......PP....GGGG...S..",
    "..S..............GG....S..",
    "..S...VV...............S..",
    "..S..VVVV..............S..",
    "..S...VV.....PP........S..",
    "..S.........PPPP.......S..",
    "..S...MMMMMMMMMMMMMM...S..",
    "..S...MMMMMMMMMMMMMM...S..",
    "..S..UUUUUUUUUUUUUUUU..S..",
    "..S.UUUUUUUUUUUUUUUUUU.S..",
    "..SSSSSSSSSSSSSSSSSSSSSS..",
    "..........................",
    "..........................",
    "..........................",
    "..........................",
    ".........................."
  ] },
  { name: "Garden", rows: [
    "..........................",
    "....RR......VV......RR....",
    "...RRRR....VVVV....RRRR...",
    "...RRRR....VVVV....RRRR...",
    "....RR......VV......RR....",
    "....MM......MM......MM....",
    "....MM......MM......MM....",
    "...........PPPP...........",
    "..........PPPPPP..........",
    "....SS....PPPPPP....SS....",
    "...SSSS...PPPPPP...SSSS...",
    "...SSSS....PPPP....SSSS...",
    "....SS......MM......SS....",
    "....MM......MM......MM....",
    "....MM......MM......MM....",
    "...MMMMMMMMMMMMMMMMMMMM...",
    "...MMMMMMMMMMMMMMMMMMMM...",
    "...MMMM.MMMMMMMMMM.MMMM...",
    "..UUUUUUUUUUUUUUUUUUUUUU..",
    "..UUUUUUUUUUUUUUUUUUUUUU..",
    "..........................",
    "..........................",
    "..........................",
    "..........................",
    "..........................",
    ".........................."
  ] },
  { name: "Party", rows: [
    "............................",
    "............GG..............",
    "...........GGGG.............",
    "..........GGGGGG............",
    ".........GGVVVVGG...........",
    "........GGVVVVVVGG..........",
    ".......GGVVRRRRVVGG.........",
    "......GGVVRRRRRRVVGG........",
    ".....GGVVRRCCCCRRVVGG.......",
    "....GGVVRRCCCCCCRRVVGG......",
    "...GGVVRRCCCCCCCCRRVVGG.....",
    "...GGVVRRCCCCCCCCRRVVGG.....",
    "....GGVVRRCCCCCCRRVVGG......",
    ".....GGVVRRCCCCRRVVGG.......",
    "......GGVVRRRRRRVVGG........",
    ".......GGVVRRRRVVGG.........",
    "........GGVVVVVVGG..........",
    ".........GGVVVVGG...........",
    "..........GGGGGG............",
    ".........SSSSSSSS...........",
    "........SSSSSSSSSS..........",
    ".......PP......PP...........",
    "......PP........PP..........",
    "............................",
    "............................",
    "............................",
    "............................",
    "............................"
  ] },
  { name: "Rocket", rows: [
    "............................",
    "............SS..............",
    "...........SSSS.............",
    "..........SSSSSS............",
    "..........SSVVSS............",
    ".........SSSSSSSS...........",
    ".........SSVVVVSS...........",
    "........SSSVVVVSSS..........",
    "........SSSVVVVSSS..........",
    "........SSSSSSSSSS..........",
    ".......SSSSSSSSSSSS.........",
    ".......SSSSRRRRSSSS.........",
    ".......SSSSRRRRSSSS.........",
    "......SSSSSSSSSSSSSS........",
    "......SS..........SS........",
    ".....SSS..........SSS.......",
    ".....SSS..........SSS.......",
    "....UUUU..........UUUU......",
    "....UUUU..........UUUU......",
    "....U..U..........U..U......",
    ".........PPPPPPPP...........",
    "........PPPPPPPPPP..........",
    ".......PP..PPPP..PP.........",
    "......GG..........GG........",
    "......GG..........GG........",
    "............................",
    "............................",
    "............................"
  ] }
];

export function parseRows(rows) {
  const h = rows.length;
  const w = rows[0].length;
  const pixels = [];
  const counts = {};
  const colorSet = [];
  for (let r = 0; r < h; r++) {
    const line = [];
    for (let c = 0; c < w; c++) {
      const ch = rows[r][c];
      const color = KEY[ch] || null;
      line.push(color);
      if (color) {
        counts[color] = (counts[color] || 0) + 1;
        if (!colorSet.includes(color)) colorSet.push(color);
      }
    }
    pixels.push(line);
  }
  return { w, h, pixels, counts, colorList: colorSet };
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Split a colour's thread supply into several bobbins (sensible size bands). */
export function splitSupply(total, rng, maxPieces) {
  const pieces = [];
  let left = total;
  const targetPieces = Math.max(1, Math.min(maxPieces, 1 + Math.floor(total / 14) + (rng() < 0.4 ? 1 : 0)));
  for (let i = 0; i < targetPieces - 1 && left > 6; i++) {
    const share = Math.max(4, Math.min(left - 4 * (targetPieces - i - 1), Math.round(left / (targetPieces - i) * (0.6 + rng() * 0.8))));
    // bias toward size bands 8 / 20 / 40
    const bands = [8, 10, 12, 16, 20, 24, 30, 40];
    let pick = share;
    if (rng() < 0.7) {
      pick = bands.reduce((best, b) => (Math.abs(b - share) < Math.abs(best - share) ? b : best), bands[0]);
      pick = Math.max(4, Math.min(left - 4, pick));
    }
    pieces.push(pick);
    left -= pick;
  }
  if (left > 0) pieces.push(left);
  return pieces;
}

export function prefillFromCounts(counts, rng) {
  const colorList = Object.keys(counts);
  const bobbins = [];
  // Cover pixel counts + 5–15% surplus
  for (const color of colorList) {
    const need = counts[color];
    const surplus = Math.max(1, Math.ceil(need * (0.05 + rng() * 0.10)));
    const total = need + surplus;
    const maxPieces = Math.max(1, 8 - colorList.length);
    const parts = splitSupply(total, rng, maxPieces);
    for (const n of parts) bobbins.push({ id: nextId(), color, count: n });
  }
  // Fit into 12 bobbins (3 empty on a 15-cell grid)
  while (bobbins.length > 12) {
    // merge the two smallest of the same colour
    let best = null;
    for (let i = 0; i < bobbins.length; i++) {
      for (let j = i + 1; j < bobbins.length; j++) {
        if (bobbins[i].color !== bobbins[j].color) continue;
        const score = bobbins[i].count + bobbins[j].count;
        if (!best || score < best.score) best = { i, j, score };
      }
    }
    if (!best) {
      // different colours: just drop the merge path and combine last two of most frequent color? keep all by merging any same
      break;
    }
    bobbins[best.i].count += bobbins[best.j].count;
    bobbins.splice(best.j, 1);
  }
  // If we still have more than 12 (shouldn't), cap by merging anything same-colour else keep 12 largest and add remainder to a same colour.
  if (bobbins.length > 12) {
    bobbins.sort((a, b) => b.count - a.count);
    const extra = bobbins.splice(12);
    for (const e of extra) {
      const same = bobbins.find((b) => b.color === e.color);
      if (same) same.count += e.count;
      else bobbins[bobbins.length - 1].count += e.count; // last resort, still leave the thread in play? Don't mis-colour.
    }
  }
  // Target ~12 prefilled (3 empty cells) by splitting the largest spools.
  while (bobbins.length < 12) {
    bobbins.sort((a, b) => b.count - a.count);
    const big = bobbins[0];
    if (!big || big.count < 10) break;
    const half = Math.floor(big.count / 2);
    if (half < 4) break;
    big.count -= half;
    bobbins.push({ id: nextId(), color: big.color, count: half });
  }
  const cells = Array(GRID_SIZE).fill(null);
  const slots = shuffle([...Array(GRID_SIZE).keys()], rng);
  for (let i = 0; i < bobbins.length; i++) cells[slots[i]] = bobbins[i];
  return cells;
}

/* ---------------- procedural pictures ---------------- */

function blank(w, h) {
  return Array.from({ length: h }, () => Array(w).fill("."));
}

function setp(g, c, r, ch) {
  if (r >= 0 && r < g.length && c >= 0 && c < g[0].length) g[r][c] = ch;
}

function fillDisk(g, cx, cy, rad, ch) {
  const r2 = rad * rad;
  for (let r = 0; r < g.length; r++) {
    for (let c = 0; c < g[0].length; c++) {
      const dx = c - cx, dy = r - cy;
      if (dx * dx + dy * dy <= r2) g[r][c] = ch;
    }
  }
}

function fillRect(g, x, y, w, h, ch) {
  for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) setp(g, c, r, ch);
}

function ring(g, cx, cy, rOut, rIn, ch) {
  const o2 = rOut * rOut, i2 = rIn * rIn;
  for (let r = 0; r < g.length; r++) {
    for (let c = 0; c < g[0].length; c++) {
      const d = (c - cx) ** 2 + (r - cy) ** 2;
      if (d <= o2 && d >= i2) g[r][c] = ch;
    }
  }
}

const PROC_PAL = ["R", "C", "M", "P", "G", "V", "S", "U"];

export function generateProcedural(index, rng) {
  const after = index - 30;
  const size = Math.min(28, 16 + Math.floor(after / 4));
  const nCol = Math.min(6, 2 + Math.floor(after / 6));
  const colors = [];
  const used = new Set();
  while (colors.length < nCol) {
    const ch = PROC_PAL[Math.floor(rng() * PROC_PAL.length)];
    if (used.has(ch)) continue;
    used.add(ch);
    colors.push(ch);
  }
  const w = size, h = size;
  const g = blank(w, h);
  const kind = Math.floor(rng() * 6);

  if (kind === 0) {
    // concentric rings
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    const maxR = Math.min(w, h) / 2 - 1;
    const layers = nCol;
    for (let i = 0; i < layers; i++) {
      const rOut = maxR * (1 - i / (layers + 0.3));
      const rIn = maxR * (1 - (i + 1) / (layers + 0.3));
      ring(g, cx, cy, rOut, Math.max(0, rIn), colors[i]);
    }
  } else if (kind === 1) {
    // symmetric blobs
    const blobs = 3 + nCol;
    for (let i = 0; i < blobs; i++) {
      const ch = colors[i % nCol];
      const cx = 2 + rng() * (w / 2 - 2);
      const cy = 2 + rng() * (h - 4);
      const rad = 2 + rng() * (size / 6);
      fillDisk(g, cx, cy, rad, ch);
      fillDisk(g, w - 1 - cx, cy, rad, ch);
    }
  } else if (kind === 2) {
    // flower / motif
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    fillDisk(g, cx, cy, size / 6, colors[0]);
    const petals = 5 + (nCol % 3);
    for (let i = 0; i < petals; i++) {
      const a = (Math.PI * 2 * i) / petals;
      const px = cx + Math.cos(a) * (size / 3.2);
      const py = cy + Math.sin(a) * (size / 3.2);
      fillDisk(g, px, py, size / 6.5, colors[1 + (i % (nCol - 1))]);
    }
    if (nCol > 2) fillDisk(g, cx, cy, size / 10, colors[2]);
  } else if (kind === 3) {
    // castle-like blocks + frame
    fillRect(g, 1, 1, w - 2, h - 2, colors[0]);
    fillRect(g, 3, 3, w - 6, h - 6, colors[1 % nCol]);
    if (nCol > 2) fillRect(g, 5, 5, w - 10, h - 10, colors[2]);
    const tw = Math.max(2, Math.floor(w / 7));
    for (let i = 0; i < 4; i++) {
      const x = 2 + i * Math.floor((w - 4) / 4);
      fillRect(g, x, 1, tw, Math.floor(h / 4), colors[i % nCol]);
    }
    if (nCol > 3) fillDisk(g, w / 2, h * 0.65, size / 8, colors[3]);
  } else if (kind === 4) {
    // wavy stripes
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const wave = Math.sin((c / w) * Math.PI * 2 + r * 0.2) * 2;
        const band = Math.floor(((r + wave + h) * nCol) / h) % nCol;
        if (c > 0 && c < w - 1 && r > 0 && r < h - 1) g[r][c] = colors[Math.abs(band) % nCol];
      }
    }
  } else {
    // creature-ish: body + spots + legs
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    fillDisk(g, cx, cy, size / 3.1, colors[0]);
    fillDisk(g, cx, cy - size / 4, size / 5.5, colors[0]);
    if (nCol > 1) {
      fillDisk(g, cx - size / 10, cy - size / 4, 1.4, colors[1]);
      fillDisk(g, cx + size / 10, cy - size / 4, 1.4, colors[1]);
    }
    for (let i = 0; i < 6; i++) {
      fillDisk(g, cx + (rng() - 0.5) * size / 2, cy + (rng() - 0.3) * size / 3, 1.2 + rng(), colors[(2 + i) % nCol]);
    }
    for (let i = 0; i < 4; i++) {
      const x = cx - size / 4 + (i % 2) * (size / 2);
      const y = cy + size / 3.5;
      fillRect(g, Math.round(x) - 1, Math.round(y), 2, Math.floor(size / 8), colors[nCol - 1]);
    }
  }

  // Trim completely empty borders but keep at least 14
  const rows = g.map((r) => r.join(""));
  const name = "Pattern " + (index - 29);
  return { name, rows };
}

export function buildLevel(index, seed) {
  const s = seed == null ? (index + 1) * 9973 + 17 : seed;
  const rng = mulberry32(s >>> 0);
  let spec;
  if (index < HANDMADE.length) {
    spec = HANDMADE[index];
  } else {
    spec = generateProcedural(index, rng);
  }
  const parsed = parseRows(spec.rows);
  const grid = prefillFromCounts(parsed.counts, rng);
  return {
    index,
    name: spec.name,
    w: parsed.w,
    h: parsed.h,
    pixels: parsed.pixels,
    counts: parsed.counts,
    colorList: parsed.colorList,
    grid,
    seed: s,
    procedural: index >= HANDMADE.length,
  };
}

export function verifySupply(level) {
  const supplied = {};
  for (const b of level.grid) {
    if (!b) continue;
    supplied[b.color] = (supplied[b.color] || 0) + b.count;
  }
  const ok = {};
  for (const [c, n] of Object.entries(level.counts)) {
    ok[c] = (supplied[c] || 0) >= n;
  }
  return { supplied, ok, all: Object.values(ok).every(Boolean) };
}
