import { useEffect } from "react";

interface Section { title: string; items: string[] }

const RULES: Section[] = [
  {
    title: "开局与胜负",
    items: [
      "9×9 棋盘,国象方 vs 将棋方。第 5 行「楚河汉界」纯装饰,不带任何加成。",
      "国象方有 2 个王:后居中路,两王分列其侧,另有 9 个兵。",
      "将棋固定先手。国象必须保护两个王，任一王受攻都须解围。",
      "两王同时受攻须一步救下两王。受将的一方无合法解法即负。",
    ],
  },
  {
    title: "升变",
    items: [
      "国象兵走到对方底线升变,可选 后 / 车 / 象 / 马。",
      "将棋小子进入敌阵最里 3 行可升变(歩→と金、銀→成銀、桂→成桂、香→成香、角→馬、飛→龍)。",
      "歩 / 香 到最后一行、桂 到最后两行时强制升变。",
    ],
  },
  {
    title: "打入与特殊走法",
    items: [
      "① 双方可打入:国象方和将棋方吃子后,都能把它放回棋盘任意空格。",
      "② 后不可打入:后被吃后永久移除,不进任何一方驹台。",
      "③ 国象兵打入限制:不能打在对方底线后两排(否则落地即无法走子)。",
      "④ 打步诘禁止:双方都不能用打入的 兵 / 歩 直接将死对方。",
      "⑤ 王车易位:仅国象方保留 O-O / O-O-O。",
      "⑥ 二步禁止:仅将棋 歩 同一列不能出现第二个未升变的歩。",
      "⑦ 吃过路兵:仅国象兵享有 en passant(吃过路兵)。",
    ],
  },
  {
    title: "打入后的走法",
    items: [
      "被吃的国象子打入后仍按国象走法。",
      "被吃的将棋子打入后仍按将棋走法。",
    ],
  },
];

export function RulesPanel({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 200, padding: 16,
        background: "rgba(8,6,16,0.66)", backdropFilter: "blur(2px)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 560, maxHeight: "85vh", overflowY: "auto",
          background: "#faf9f1", color: "#213e36", borderRadius: 16,
          padding: "22px 24px", border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 24px 64px rgba(0,0,0,0.55)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, margin: 0 }}>对弈规则</h2>
          <button
            onClick={onClose}
            aria-label="关闭"
            style={{
              width: 30, height: 30, borderRadius: 8, border: "none", cursor: "pointer",
              background: "rgba(255,255,255,0.08)", color: "#213e36", fontSize: 15,
            }}
          >✕</button>
        </div>

        {RULES.map((sec) => (
          <section key={sec.title} style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 14.5, fontWeight: 600, color: "#245e4d", marginBottom: 6 }}>{sec.title}</div>
            <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 5 }}>
              {sec.items.map((it, i) => (
                <li key={i} style={{ fontSize: 13.5, lineHeight: 1.55, color: "#384d45" }}>{it}</li>
              ))}
            </ul>
          </section>
        ))}

        <div style={{ fontSize: 12, color: "#5a675d", marginTop: 4, textAlign: "center" }}>
          按 Esc 或点击空白处关闭
        </div>
      </div>
    </div>
  );
}
