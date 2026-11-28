// Text you can read around town: street signs, shop signs, posters, the café chalkboard and the
// notice board. It's shown in the language the player is LEARNING (reading practice); tapping a
// sign shows it in their own language. x, y are map positions; z is the height above the ground.
import { STREET_NAMES, CAMPUS, NORTH_GATE, PARK, PLAZA } from "./world.js";
import { PLACE_SIGNS } from "./places.js";

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const OPEN = n("OPEN", "营业中", "営業中", "영업 중", "ABIERTO");

/** kind: "street" (green street-name plate), "board" (poster / flyer), "chalk" (café chalkboard), "sign" */
export const TOWN_TEXT = [
  // street names at the crossroads and the lane
  { kind: "street", x: 1096, y: 396, z: 84, text: STREET_NAMES.street },
  { kind: "street", x: 1096, y: 396, z: 58, text: STREET_NAMES.station },
  { kind: "street", x: 980, y: 1500, z: 62, text: STREET_NAMES.maple },
  { kind: "street", x: 2262, y: 396, z: 70, text: n("Riverside University →", "河畔大学 →", "リバーサイド大学 →", "리버사이드 대학교 →", "Universidad Riverside →") },
  // signs, menus and posters that belong to a place: places/<id>.js → signs
  ...PLACE_SIGNS,
  // the notice board in the town square: flyers (tap one for its poster and mission: shared/missions.js)
  { kind: "board", mission: "exchange", x: 1318, y: 1092, z: 84, text: n("Language exchange · Fri 6 pm · Café", "语言交换 · 周五晚6点 · 咖啡馆", "言語交換・金曜18時・カフェ", "언어 교환 · 금요일 오후 6시 · 카페", "Intercambio de idiomas · vie 18:00 · Cafetería") },
  { kind: "board", mission: "lostcat", x: 1318, y: 1092, z: 60, text: n("Lost cat! Orange, very friendly", "寻猫！橘色，很亲人", "迷い猫！オレンジ色、人なつっこい", "고양이를 찾아요! 주황색, 순해요", "¡Gato perdido! Naranja, muy cariñoso") },
  { kind: "board", mission: "room", x: 1318, y: 1092, z: 36, text: n("Room for rent → Maple Apartments", "有房出租 → 枫叶公寓", "空き部屋あり → メープル荘", "방 있음 → 메이플 아파트", "Se alquila habitación → Apartamentos Arce") },
  // the park and the square
  { kind: "sign", x: PARK.x + 40, y: PARK.y + 30, z: 46, text: n("Maple Park · Please don't feed the ducks", "枫叶公园 · 请勿喂鸭子", "メープル公園・カモにエサをあげないで", "메이플 공원 · 오리에게 먹이를 주지 마세요", "Parque Arce · No des de comer a los patos") },
  { kind: "sign", x: PLAZA.x + PLAZA.w / 2, y: PLAZA.y + PLAZA.h - 20, z: 36, text: PLAZA.name },
  { kind: "street", x: CAMPUS.x + 30, y: 640, z: 62, text: CAMPUS.name },
];
