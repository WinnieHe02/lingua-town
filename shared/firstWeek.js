// "First Week": an optional quest chain for newcomers, modelled on a student's first week abroad.
// Shared by the server (progress) and the browser (the checklist). Steps run in order; each one is
// a conversation task at a place, except walking to the campus gate and being remembered by someone.

const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const FW_STEPS = [
  { id: "phone", scene: "bank", template: "fw-phone", icon: "📱",
    title: n("Get a phone number", "办一张电话卡", "携帯の番号を作る", "휴대폰 개통하기", "Consigue un número de móvil") },
  { id: "bank", scene: "bank", template: "fw-bank", icon: "🏦",
    title: n("Open a bank account", "开一个银行账户", "銀行口座を開く", "은행 계좌 만들기", "Abre una cuenta bancaria") },
  { id: "flat", scene: "apartments", template: "fw-flat", icon: "🔑",
    title: n("Rent a flat", "租一间房", "部屋を借りる", "집 구하기", "Alquila un piso") },
  { id: "parcel", scene: "post", template: "fw-parcel", icon: "📦",
    title: n("Pick up the parcel from home", "取家里寄来的包裹", "実家からの荷物を受け取る", "집에서 온 소포 찾기", "Recoge el paquete de casa") },
  { id: "meal", scene: "restaurant", template: "fw-meal", icon: "🍜",
    title: n("Eat out (and sort out a problem)", "出去吃饭（并解决一个小问题）", "外食する（トラブルも解決）", "외식하기 (문제도 해결)", "Come fuera (y resuelve un problema)") },
  { id: "campus", scene: "street", template: "fw-campus", icon: "🎓",
    title: n("Find your way to campus", "找到去学校的路", "キャンパスへの道を見つける", "캠퍼스 가는 길 찾기", "Encuentra el camino al campus") },
  { id: "friend", scene: null, template: null, icon: "💬",
    title: n("Chat until someone remembers you", "多聊聊，让一个人记住你", "誰かに覚えてもらえるまで話す", "누군가 나를 기억할 때까지 수다 떨기", "Charla hasta que alguien te recuerde") },
];

export const FW_STEP_IDS = FW_STEPS.map(s => s.id);
export const FW_BADGE = { id: "settled", emoji: "🏡", name: n("Settled In", "安顿下来了", "新生活スタート", "정착 완료", "Ya instalado") };
export const FW_REWARD = { itemId: "varsity", color: "crimson" };
