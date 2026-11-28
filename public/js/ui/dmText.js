// Lines for direct chats between players, in the player's own language.
const n = (en, zh, ja, ko, es) => ({ en, zh, ja, ko, es });

export const DM = {
  chat: n("💬 Chat", "💬 聊天", "💬 チャット", "💬 채팅", "💬 Chatear"),
  coop: n("🤝 Co-op task", "🤝 合作任务", "🤝 協力タスク", "🤝 협동 과제", "🤝 Tarea en equipo"),
  title: n("Chatting with {name}", "正在和 {name} 聊天", "{name} とチャット中", "{name}님과 채팅 중", "Chateando con {name}"),
  sub: n("Only you two can see this chat", "只有你们两个人能看到", "ふたりだけに見えるチャット", "두 사람만 볼 수 있어요", "Solo vosotros dos veis este chat"),
  close: n("✕ End chat", "✕ 结束聊天", "✕ チャット終了", "✕ 채팅 종료", "✕ Terminar"),
  hide: n("✕ Close", "✕ 关闭", "✕ 閉じる", "✕ 닫기", "✕ Cerrar"),
  placeholder: n("Message {name}… (Esc to close)", "给 {name} 发消息……（Esc 关闭）", "{name} にメッセージ…（Esc で閉じる）", "{name}님에게 메시지… (Esc로 닫기)", "Mensaje para {name}… (Esc para cerrar)"),
  send: n("Send", "发送", "送信", "보내기", "Enviar"),
  startedByMe: n("You started a chat with {name}. Say hi!", "你和 {name} 开始聊天了，打个招呼吧！", "{name} とのチャットを始めました。あいさつしよう！", "{name}님과 채팅을 시작했어요. 인사해 보세요!", "Has empezado un chat con {name}. ¡Saluda!"),
  startedByThem: n("{name} started a chat with you.", "{name} 发起了和你的聊天。", "{name} があなたとのチャットを始めました。", "{name}님이 채팅을 시작했어요.", "{name} ha empezado un chat contigo."),
  endedLeft: n("{name} left the chat. The chat has ended.", "{name} 离开了聊天。聊天已结束。", "{name} がチャットを抜けました。チャットは終了しました。", "{name}님이 나갔어요. 채팅이 끝났어요.", "{name} ha salido del chat. El chat ha terminado."),
  endedOffline: n("{name} left town. The chat has ended.", "{name} 离开了小镇。聊天已结束。", "{name} が町を離れました。チャットは終了しました。", "{name}님이 마을을 떠났어요. 채팅이 끝났어요.", "{name} se ha ido del pueblo. El chat ha terminado."),
  endedServer: n("The connection dropped. The chat has ended.", "连接断开了，聊天已结束。", "接続が切れました。チャットは終了しました。", "연결이 끊겼어요. 채팅이 끝났어요.", "Se perdió la conexión. El chat ha terminado."),
  endedBadge: n("Chat ended", "聊天已结束", "チャット終了", "채팅 종료", "Chat terminado"),
  errBusy: n("{name} is chatting with someone else right now.", "{name} 正在和别人聊天。", "{name} は今ほかの人とチャット中です。", "{name}님은 지금 다른 사람과 채팅 중이에요.", "{name} está chateando con otra persona."),
  errOffline: n("{name} isn't in town any more.", "{name} 已经不在小镇里了。", "{name} はもう町にいません。", "{name}님은 이제 마을에 없어요.", "{name} ya no está en el pueblo."),
  errBlocked: n("You can't chat with this player.", "你不能和这位玩家聊天。", "このプレイヤーとはチャットできません。", "이 플레이어와는 채팅할 수 없어요.", "No puedes chatear con este jugador."),
  newChat: n("💬 {name} wants to chat", "💬 {name} 想和你聊天", "💬 {name} がチャットしたいそうです", "💬 {name}님이 채팅하고 싶어해요", "💬 {name} quiere chatear"),
};
