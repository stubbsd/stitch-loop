import { mulberry32, nextId } from "./config.js";
import { packColumns, verifyColumns } from "./supply.js";

export const KEY = { R: "coral", C: "cream", M: "mint", P: "peach", G: "gold", V: "violet", S: "sky", U: "rust" };
export const LETTER = Object.fromEntries(Object.entries(KEY).map(([k, v]) => [v, k]));

export const HANDMADE = [
  { name: "Heart", rows: [
    "................",
    "................",
    "...RRRR..MMMM...",
    "..RRRRRRMMMMMM..",
    "..RRRRRRMMMMMM..",
    "..RRRRRRRRMMMM..",
    "...RRRRRRRRMM...",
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
    "...GGGGSSGGGG...",
    "....GGSSSSGG....",
    "....GGSSSSGG....",
    "...GGGSSSSGGG...",
    "...GG.SSSS.GG...",
    "..GG...SS...GG..",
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
    "........GGVVGG....",
    "......RRGGGGGG....",
    "......RR.GGGG.....",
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
    "........VV........",
    ".......VVVV.......",
    ".....SSSSSSSS.....",
    "....SSSSSSSSSS....",
    "...SSSSSSSSSSSS...",
    "...SSSSSSSSSSSS...",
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
    "......VV.VV.......",
    "..................",
    ".................."
  ] },
  { name: "Ice Cream", rows: [
    "..................",
    "......PPPPPP......",
    ".....PPPPPPPP.....",
    ".....PPSSPPPP.....",
    "....PPPPPPPPPP....",
    "....VVVVVVVVVV....",
    "....VVVVVVVVVV....",
    ".....VVVVVVVV.....",
    "......SSSSSS......",
    "......SSSSSS......",
    ".......SSSS.......",
    ".......SSSS.......",
    "........SS........",
    "........SS........",
    ".........S........",
    "..................",
    "..................",
    ".................."
  ] },
  { name: "House", rows: [
    "....................",
    "....................",
    ".........VV.........",
    "........VVVV........",
    ".......VVVVVV.......",
    "......VVPPPPVV......",
    ".....VVPPPPPPVV.....",
    "....VVPPPPPPPPVV....",
    "...VVPPPPPPPPPPVV...",
    "...PPPPPPPPPPPPPP...",
    "...PPSSSSPPSSSSPP...",
    "...PPSSSSPPSSSSPP...",
    "...PPSSSSPPSSSSPP...",
    "...PPPPPPPPPPPPPP...",
    "...PPPPVVVVPPPPPP...",
    "...PPPPVVVVPPPPPP...",
    "...PPPPVVVVPPPPPP...",
    "...PPPPVVVVPPPPPP...",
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
    "...GGSSGGGGGGSSGG...",
    "...GGSSGGGGGGSSGG...",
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
    "....RRVVVVVVVVRR....",
    ".....VVVVVVVVVV.....",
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
    ".....UUVUVUVUUU.....",
    "....UUUUUUUUUUUU....",
    "...UUCCUUUUUUCCUU...",
    "...UCCCCUUUUCCCCU...",
    "...UCCSCCUUCCSCCU...",
    "...UUCCUUUUUUCCUU...",
    "....UUUUUVVUUUUU....",
    "....UUUVVVVVVUUU....",
    "....UUUUVVVVUUUU....",
    ".....UUUUUUUUUU.....",
    ".....UUVUUUUVUU.....",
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
    ".......CCVVCC.......",
    "......CCVVVVCC......",
    ".....CCVVVVVVCC.....",
    "....CCVVVVVVVVCC....",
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
    "....RRRRRVVVVVVVVRRRRR....",
    ".....RRRVVVVVVVVVVRRR.....",
    "......VVCCCCCCCCCCVV......",
    ".......CCCCCCCCCCCC.......",
    ".......CCCRCCCRCCCC.......",
    ".......CCCCCCCCCCCC.......",
    ".......CCVCCCCCCVCC.......",
    ".......CCCCVCCVCCCC.......",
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
    "......CCCCVVCCCC......",
    ".....CCCCCCCCCCCC.....",
    "....CCCCCCCCCCCCCC....",
    "....CCCCCCCCCCCCCC....",
    "....CCCCCCCCCCCCCC....",
    "...CCCCCCCCCCCCCCCC...",
    "...CCCCRRRRRRCCCCCC...",
    "...CCCCCCCCCCCCCCCC...",
    "...CCCC......CCCCCC...",
    "...CCCC......CCCCCC...",
    "....CCC......CCCCC....",
    "....VVV......VVVV.....",
    "....VVV......VVVV.....",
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
    "...RRRR..GGGG..MMMM...",
    "..RRRRRR..GG..MMMMMM..",
    ".RRRGGRR......MMGGMM..",
    ".RRGGGGR......MMGGGMM.",
    ".RRRGGRR......MMGGMMM.",
    ".RRRRRRR......MMMMMMM.",
    ".RRRRRR........MMMMMM.",
    "..RRRR..........MMMM..",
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
    "...RRMMMMMMMMMMMMRR...",
    "...RRMMMMMMMMMMMMRR...",
    "..RRMMCCCCCCCCCCMMRR..",
    "..RRMCCCCCCCCCCCCMRR..",
    "..RRMCCSSSSSSSSCCMRR..",
    "..RRMCCSSSSSSSSCCMRR..",
    "..RRMCCSSVVVVSSCCMRR..",
    "..RRMCCSSVVVVSSCCMRR..",
    "..RRMCCSS....SSCCMRR..",
    "..RRMCCSS....SSCCMRR..",
    "..RRMCCSS....SSCCMRR..",
    "...RMCCSS....SSCCR....",
    "...RMCC........CCR....",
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
    "......SSS.SSS.SSS.....",
    ".....CCCCCCCCCCCCC....",
    "....CCCCCCCCCCCCCCC...",
    "...CCCCCCCCCCCCCCCCC..",
    "...MMMMMMMMMMMMMMMMM..",
    "...MMVVVVVVVVVVVVMM...",
    "...MMVVVVVVVVVVVVMM...",
    "...MMVVVVVVVVVVVVMM...",
    "...MMMMMMMMMMMMMMMM...",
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
    ".........SMMMMS.........",
    ".........SMMMMS.........",
    ".........SSSSSS.........",
    "...........SS...........",
    ".......GGGGGGGGGG.......",
    "......GGGGGGGGGGGG......",
    "......GGVVVVVVVVGG......",
    "......GGVVVVVVVVGG......",
    "......GGGGGGGGGGGG......",
    "......GG......GGGG......",
    "......GG......GGGG......",
    ".....RRRR....RRRRRR.....",
    ".....RRRR....RRRRRR.....",
    ".....R..R....R....R.....",
    ".....R..R....R....R.....",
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
    ".......VVMMVVVVVV.......",
    "......RRVVVVVVVVVV......",
    ".....RR.VVVVVVVVVV......",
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
    "..........CCCCCC........",
    "........CCCCCCCCCC......",
    ".......CCCSSSSCCCCC.....",
    "......CCCCSSSSSSCCCC....",
    "......CCCSSVVVVSSCCC....",
    "......CCCSSVVVVSSCCC....",
    "......CCCCSSSSSSCCCC....",
    ".......CCCCCSSCCCCC.....",
    "........CCCCCCCCCC......",
    "..GGGG...CCCCCCCC.......",
    ".GGGGGGGGCCCCCCC........",
    ".GGVVGGGGGGGGGGG........",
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
    "..SSSSSSRRRRRRSSSSSS....",
    "..SSSSSSRRRRRRSSSSSS....",
    "..SSSSSSRRRRRRSSSSSS....",
    "..SSVVSSRRRRRRSSVVSS....",
    "..SSVVSSRRRRRRSSVVSS....",
    "..SSSSSSRRGGRRSSSSSS....",
    "..SSSSSSRRGGRRSSSSSS....",
    "..SSSSSSRRGGRRSSSSSS....",
    "..SSSSSSSSSSSSSSSSSS....",
    "..GGGGGGGGGGGGGGGGGG....",
    "..GGGGGGGGGGGGGGGGGG....",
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
    "..S..GG...CC...........S..",
    "..S......CCCC..........S..",
    "..S.....CCCCCC...GG....S..",
    "..S......CCCC...GGGG...S..",
    "..S.......CC....GGGG...S..",
    "..S..............GG....S..",
    "..S...VV...............S..",
    "..S..VVVV..............S..",
    "..S...VV.....CC........S..",
    "..S.........CCCC.......S..",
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
    "...........CCCC...........",
    "..........CCCCCC..........",
    "....SS....CCCCCC....SS....",
    "...SSSS...CCCCCC...SSSS...",
    "...SSSS....CCCC....SSSS...",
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
    ".......UU......UU...........",
    "......UU........UU..........",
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
    ".......SSSSMMMMSSSS.........",
    ".......SSSSMMMMSSSS.........",
    "......SSSSSSSSSSSSSS........",
    "......SS..........SS........",
    ".....SSS..........SSS.......",
    ".....SSS..........SSS.......",
    "....UUUU..........UUUU......",
    "....UUUU..........UUUU......",
    "....U..U..........U..U......",
    ".........CCCCCCCC...........",
    "........CCCCCCCCCC..........",
    ".......CC..CCCC..CC.........",
    "......RR..........RR........",
    "......RR..........RR........",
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
  const size = Math.min(28, 16 + Math.floor(after / 3));
  // Ramp colour count: 4 from the first procedural level, up to all 8 later.
  const nCol = Math.min(8, 4 + Math.floor(after / 5));
  const colors = [];
  const used = new Set();
  // Prefer a spread-out hue set so neighbouring colours stay easy to tell apart.
  const order = ["R", "G", "M", "S", "V", "U", "C", "P"];
  const shuffled = order.slice().sort((a, b) => rng() - 0.5);
  // Take every other starting offset to increase hue gaps, then fill.
  const start = Math.floor(rng() * shuffled.length);
  for (let i = 0; i < shuffled.length && colors.length < nCol; i++) {
    const ch = shuffled[(start + i * 3) % shuffled.length];
    if (used.has(ch)) continue;
    used.add(ch);
    colors.push(ch);
  }
  for (const ch of PROC_PAL) {
    if (colors.length >= nCol) break;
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
  const columns = packColumns(parsed, index, rng);
  return {
    index,
    name: spec.name,
    w: parsed.w,
    h: parsed.h,
    pixels: parsed.pixels,
    counts: parsed.counts,
    colorList: parsed.colorList,
    columns,
    seed: s,
    procedural: index >= HANDMADE.length,
  };
}

export function verifySupply(level) {
  return verifyColumns(level.columns, level.counts);
}
