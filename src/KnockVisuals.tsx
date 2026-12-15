import type { CSSProperties } from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

const gold = "#e8c887";
const muted = "#a9c0c7";
const panel: CSSProperties = {
  background: "#ffffff08",
  border: "1px solid #ffffff20",
  borderRadius: 18,
  padding: 20,
};

const Presence = () => {
  const f = useCurrentFrame();
  const phase = f % 120;
  const shake = phase > 60 && phase < 85 ? Math.sin(f * 2) * 4 : 0;
  return (
    <svg viewBox="0 0 840 460" style={{ width: "100%", height: 420 }}>
      <circle
        cx="150"
        cy="160"
        r="48"
        fill="#244b54"
        stroke={gold}
        strokeWidth="3"
      />
      <path
        d="M70 330 Q70 230 150 230 Q230 230 230 330"
        fill="#244b54"
        stroke={gold}
        strokeWidth="3"
      />
      <text x="150" y="390" fill="white" textAnchor="middle" fontSize="28">
        ノックする人
      </text>
      <path
        d="M270 230 L510 230"
        stroke={gold}
        strokeWidth="4"
        strokeDasharray="10 12"
        strokeDashoffset={-f * 2}
      />
      <text x="390" y="190" textAnchor="middle" fill={muted} fontSize="25">
        気配を届ける
      </text>
      <g transform={`translate(${shake} 0)`}>
        <rect
          x="560"
          y="80"
          width="185"
          height="280"
          rx="8"
          fill="#244b54"
          stroke={gold}
          strokeWidth="5"
        />
        <circle cx="710" cy="230" r="9" fill={gold} />
      </g>
      <path
        d="M540 130 Q510 230 540 330 M765 130 Q795 230 765 330"
        stroke="#bceeee"
        strokeWidth="4"
        fill="none"
        opacity={phase > 60 && phase < 85 ? 1 : 0.25}
      />
      <text x="650" y="410" fill="white" textAnchor="middle" fontSize="27">
        接続先のトビラ
      </text>
    </svg>
  );
};

const Operation = () => {
  const f = useCurrentFrame();
  const selected = Math.floor(f / 120) % 4;
  return (
    <div style={{ ...panel, height: 420 }}>
      <div style={{ color: gold, fontSize: 22, marginBottom: 14 }}>
        アイコンを選び、押して離す
      </div>
      <div style={{ display: "flex", gap: 12 }}>
        {[1, 2, 3, 4].map((n, i) => (
          <div
            key={n}
            style={{
              flex: 1,
              padding: 8,
              borderRadius: 12,
              border: `2px solid ${i === selected ? gold : "#ffffff20"}`,
              background: i === selected ? "#ffffff10" : "transparent",
            }}
          >
            <Img
              src={staticFile(`knock/icons/id_${n}.png`)}
              style={{ width: "100%", height: 100, objectFit: "contain" }}
            />
            <div style={{ fontSize: 18, textAlign: "center", marginTop: 6 }}>
              アイコン {n}
            </div>
          </div>
        ))}
      </div>
      <div
        style={{
          margin: "24px auto 0",
          borderRadius: 70,
          width: 240,
          padding: 20,
          textAlign: "center",
          background: gold,
          color: "#071d26",
          fontSize: 34,
          fontWeight: 700,
        }}
      >
        ノック
      </div>
      <div
        style={{
          fontSize: 18,
          color: muted,
          textAlign: "center",
          marginTop: 12,
        }}
      >
        アプリ操作のイメージ
      </div>
    </div>
  );
};

const Network = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
    {[
      [
        "スマホ・PCのブラウザ",
        "JavaScriptで押下時間を計測",
        "HTTP / 同じLAN内",
      ],
      ["PC上のFlaskアプリ", "Python / paho-mqttで送信（証明書を管理）", "MQTT / TLS"],
      ["AWS IoT Core", "軽量・低遅延にメッセージを中継", "MQTT / TLS"],
      ["Raspberry Pi", "Pythonで購読・受信し振動を制御", ""],
    ].map(([name, detail, arrow]) => (
      <div key={name}>
        <div style={{ ...panel, padding: "12px 20px" }}>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{name}</div>
          <div style={{ fontSize: 18, color: muted, marginTop: 4 }}>
            {detail}
          </div>
        </div>
        {arrow ? (
          <div
            style={{
              textAlign: "center",
              fontSize: 16,
              color: gold,
              margin: "2px 0",
            }}
          >
            ↓ {arrow}
          </div>
        ) : null}
      </div>
    ))}
  </div>
);

const Receiver = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const on = f % (4 * fps) >= fps && f % (4 * fps) < 2 * fps;
  return (
    <div style={{ ...panel, height: 430 }}>
      <div style={{ fontSize: 21, color: gold }}>
        MQTTメッセージの時間情報（抜粋）
      </div>
      <pre
        style={{
          fontSize: 25,
          lineHeight: 1.35,
          background: "#03161c",
          borderRadius: 12,
          padding: 18,
          margin: "14px 0",
        }}
      >
        {'{\n  "time": 1000\n}'}
      </pre>
      <div style={{ fontSize: 22, color: muted }}>
        1000ミリ秒 → 約1秒の駆動信号（キュー制御で延長対応）
      </div>
      <div style={{ fontSize: 28, marginTop: 16, color: on ? gold : muted }}>
        振動モーター：{on ? "ON / 振動" : "OFF / 停止"}
      </div>
      <div style={{ fontSize: 18, color: muted, marginTop: 10 }}>
        保持メッセージの再配信を無視・起動/終了時は必ずOFF
      </div>
    </div>
  );
};

const Cards = ({ future = false }: { future?: boolean }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    {(future
      ? [
          [
            "ノックの表現",
            "ノックの仕方を再現",
            "現行の1回の押下時間から、より細かなリズム表現へ",
          ],
          [
            "見た目の表現",
            "トビラの絵を自分仕様に",
            "イラストのアイコンとカスタマイズ機能",
          ],
          [
            "将来の運用",
            "認証を導入してSNSのように",
            "天気の場所登録も含めコミュニティ全体で継続運用",
          ],
        ]
      : [
          ["情報を取得", "Web API → Python", "場所と日付から実際の天気予報を取得"],
          [
            "画面と操作",
            "Python / PySide6",
            "API取得・画面表示・GPIO制御を1言語で統合",
          ],
          [
            "実物へつなぐ",
            "GPIO (lgpio) ＋ 自作駆動回路",
            "制御信号を自作回路へ送りファン・モーターを安全駆動",
          ],
        ]
    ).map(([label, title, text]) => (
      <div key={label} style={{ ...panel, padding: "16px 22px" }}>
        <div style={{ fontSize: 19, color: gold, marginBottom: 6 }}>
          {label}
        </div>
        <div style={{ fontSize: 26, lineHeight: 1.45, fontWeight: 700 }}>
          {title}
        </div>
        <div style={{ fontSize: 20, color: muted, lineHeight: 1.5, marginTop: 4 }}>
          {text}
        </div>
      </div>
    ))}
  </div>
);

export const KnockVisual = ({ kind }: { kind: string }) => {
  if (kind === "knockConcept") return <Presence />;
  if (kind === "knockOperation") return <Operation />;
  if (kind === "knockNetwork") return <Network />;
  if (kind === "knockReceiver") return <Receiver />;
  return <Cards future={kind === "knockFuture"} />;
};
