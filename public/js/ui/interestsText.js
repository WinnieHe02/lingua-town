// Text for interests and "Not interested" (ui/interests.js, ui/hud.js), in the player's own language.
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });
export const IT = {
  title: n("🎯 What are you into?", "🎯 你对什么感兴趣？", "🎯 興味があるのは？", "🎯 어떤 게 좋아요?", "🎯 ¿Qué te interesa?"),
  text: n("Pick any you like (optional): you'll get a few more tasks about them. You can change this any time in Profile.", "选几个你喜欢的（可以不选）：相关的任务会多一点。之后随时可以在个人资料里改。", "好きなものを選んでね（任意）。関連するタスクが少し増えます。プロフィールでいつでも変えられます。", "좋아하는 걸 골라 보세요 (선택). 관련된 과제가 조금 더 나와요. 프로필에서 언제든 바꿀 수 있어요.", "Elige lo que te guste (opcional): tendrás algunas tareas más de eso. Puedes cambiarlo cuando quieras en el Perfil."),
  save: n("Save", "保存", "保存", "저장", "Guardar"),
  skip: n("Skip", "跳过", "スキップ", "건너뛰기", "Omitir"),
  saved: n("Got it: you'll see a few more tasks like that.", "知道啦：这类任务会多一点。", "了解！そういうタスクが少し増えます。", "알겠어요: 그런 과제가 조금 더 나와요.", "¡Entendido! Verás algunas tareas más de ese tipo."),
  profile: n("🎯 Interests (for task suggestions)", "🎯 兴趣（用来推荐任务）", "🎯 興味（タスクのおすすめに使います）", "🎯 관심사 (과제 추천용)", "🎯 Intereses (para sugerir tareas)"),
  notInterested: n("Not interested", "不感兴趣", "興味なし", "관심 없음", "No me interesa"),
  notInterestedDone: n("OK: fewer tasks like that from now on.", "好的：以后这类任务会少一点。", "OK！これからはこういうタスクを減らします。", "알겠어요: 앞으로 이런 과제는 줄일게요.", "Vale: a partir de ahora, menos tareas así."),
  explore: n("🧭 Explore", "🧭 探索", "🧭 探検", "🧭 탐험", "🧭 Explorar"),
  exploreTip: n("A task in another part of town (not the language you're learning). Skip it any time.", "另一个街区的任务（不是你在学的语言）。随时可以跳过。", "ほかの地区のタスク（学んでいる言葉の地区ではありません）。いつでもスキップできます。", "다른 동네의 과제예요 (배우는 언어의 동네가 아니에요). 언제든 건너뛸 수 있어요.", "Una tarea en otra parte del pueblo (no la del idioma que aprendes). Sáltala cuando quieras."),
};
