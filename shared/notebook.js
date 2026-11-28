// The phrase notebook's vocabulary: what an expression is *for* (its function), and which
// situations each place asks of you. Shared by the server (validation) and the browser (display).

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const FUNCTIONS = {
  greeting: n("Greeting & thanks", "打招呼和道谢", "あいさつ・お礼", "인사와 감사", "Saludar y agradecer"),
  ordering: n("Ordering", "点单", "注文する", "주문하기", "Pedir"),
  asking: n("Asking questions", "提问", "質問する", "질문하기", "Preguntar"),
  requesting: n("Asking for help", "请求帮助", "お願いする", "부탁하기", "Pedir ayuda"),
  explaining: n("Explaining what you need", "说明需求", "事情を説明する", "사정 설명하기", "Explicar lo que necesitas"),
  complaining: n("Complaining politely", "礼貌地投诉", "やんわり苦情を言う", "정중하게 항의하기", "Quejarse con educación"),
  bargaining: n("Bargaining", "讲价", "値段交渉", "흥정하기", "Regatear"),
  paying: n("Paying", "付钱", "支払い", "계산하기", "Pagar"),
  directions: n("Directions", "问路和指路", "道案内", "길 묻기·안내", "Direcciones"),
  small_talk: n("Small talk", "闲聊", "雑談", "스몰토크", "Charla"),
};
export const FUNCTION_IDS = Object.keys(FUNCTIONS);

// The situations each place asks of you; you "can handle" one once you've used (or saved) a phrase for it there.
export const SITUATIONS = {
  cafe: ["ordering", "complaining", "small_talk", "paying"],
  matcha: ["ordering", "asking", "small_talk"],
  restaurant: ["ordering", "explaining", "complaining", "paying"],
  clothing: ["asking", "bargaining", "paying"],
  street: ["directions", "asking", "small_talk"],
  post: ["requesting", "asking", "paying"],
  apartments: ["asking", "explaining", "requesting", "small_talk"],
  bank: ["requesting", "asking", "explaining"],
  market: ["ordering", "asking", "small_talk"],
};

/** Lowercase, without punctuation or spaces: used to spot duplicates. */
export const normalise = text => String(text).toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
