import React from "react";
import {
  AbsoluteFill,
  Composition,
  Freeze,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import scenes from "./scenes.json";
import narrationTracks from "./narrationTracks.json";
import map from "./japan_map.json";
import { Narration } from "./Narration";
import { KnockVisual } from "./KnockVisuals";
import demoSettings from "./demoSettings.json";

const gold = "#e8c887";
const muted = "#a9c0c7";
const font = '"Yu Gothic", "Meiryo", sans-serif';
export const presentationDuration = scenes.reduce((n, s) => n + s.seconds, 0);
export type PresentationProps = {
  demoVideo: string | null;
  narrationEnabled: boolean;
};
const styleCard: React.CSSProperties = {
  background: "#ffffff08",
  border: "1px solid #ffffff19",
  borderRadius: 20,
  padding: 30,
};
const Fade = ({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) => {
  const f = useCurrentFrame();
  const opacity = interpolate(f, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ opacity, transform: `translateY(${(1 - opacity) * 14}px)` }}>
      {children}
    </div>
  );
};
const WeatherGrid = ({ compact = false }: { compact?: boolean }) => (
  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
    {[
      ["rain", "雨", "RAIN"],
      ["snow", "雪", "SNOW"],
      ["cloudy", "くもり", "CLOUDY"],
      ["sunny", "晴れ", "SUNNY"],
    ].map(([id, jp, en]) => (
      <div
        key={id}
        style={{
          position: "relative",
          height: compact ? 170 : 205,
          overflow: "hidden",
          borderRadius: 16,
          border: "1px solid #ffffff22",
        }}
      >
        <Img
          src={staticFile(`weather/${id}.jpg`)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            padding: "10px 18px",
            background: "#00181cbb",
            fontSize: 27,
            fontWeight: 700,
          }}
        >
          {jp}{" "}
          <span style={{ fontSize: 15, color: gold, marginLeft: 12 }}>
            {en}
          </span>
        </div>
      </div>
    ))}
  </div>
);
const Steps = ({ labels }: { labels: string[] }) => (
  <div style={{ display: "flex", gap: 14, alignItems: "stretch", height: 350 }}>
    {labels.map((x, i) => (
      <React.Fragment key={x}>
        <div
          style={{
            ...styleCard,
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              fontSize: 65,
              color: gold,
              fontWeight: 700,
              marginBottom: 35,
            }}
          >
            0{i + 1}
          </div>
          <div
            style={{ fontSize: 34, lineHeight: 1.6, whiteSpace: "pre-line" }}
          >
            {x}
          </div>
        </div>
        {i < labels.length - 1 ? (
          <div style={{ alignSelf: "center", fontSize: 36, color: gold }}>
            →
          </div>
        ) : null}
      </React.Fragment>
    ))}
  </div>
);
const JapanMap = () => {
  const f = useCurrentFrame();
  const selected = Math.floor(f / 180) % 3;
  const points = [
    [139.7, 35.7, "友達 A"],
    [135.5, 34.7, "友達 B"],
    [141.35, 43.1, "友達 C"],
  ] as const;
  const xy = (lon: number, lat: number) => [
    (lon - 128) * 38 + 30,
    (46 - lat) * 38 + 20,
  ];
  return (
    <div style={{ ...styleCard, position: "relative", height: 430 }}>
      <svg viewBox="0 0 840 590" style={{ width: "100%", height: "100%" }}>
        {map.rings.map((ring, i) => (
          <polygon
            key={i}
            points={ring.map(([lon, lat]) => xy(lon, lat).join(",")).join(" ")}
            fill="#244b54"
            stroke="#6a949e"
            strokeWidth="1.2"
          />
        ))}
        {points.map(([lon, lat, name], i) => {
          const [x, y] = xy(lon, lat);
          return (
            <g key={name}>
              <circle
                cx={x}
                cy={y}
                r={i === selected ? 13 : 8}
                fill={i === selected ? gold : "#8fbac3"}
              />
              <rect
                x={x + 20}
                y={y - 25}
                width={145}
                height={52}
                rx={8}
                fill={i === selected ? gold : "#173940"}
              />
              <text
                x={x + 35}
                y={y + 11}
                fill={i === selected ? "#09242a" : "white"}
                fontSize={28}
                fontWeight={700}
              >
                {name}
              </text>
            </g>
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          left: 26,
          bottom: 18,
          color: muted,
          fontSize: 19,
        }}
      >
        操作イメージ / 名前・地点は説明用
      </div>
    </div>
  );
};
const Wind = () => {
  const f = useCurrentFrame();
  const spin = f;
  return (
    <svg viewBox="0 0 880 460" style={{ width: "100%", height: 440 }}>
      <rect
        x="210"
        y="355"
        width="480"
        height="82"
        rx="16"
        fill="#29444b"
        stroke="#a9c0c7"
        strokeWidth="2"
      />
      <text x="610" y="417" textAnchor="middle" fill="white" fontSize="26">
        土台
      </text>
      <rect
        x="300"
        y="35"
        width="300"
        height="295"
        rx="18"
        fill="#29444b"
        stroke={gold}
        strokeWidth="5"
      />
      <rect x="326" y="59" width="248" height="245" fill="#0b6175" />
      <text x="450" y="175" textAnchor="middle" fill="white" fontSize="32">
        画面
      </text>
      <path
        d="M410 380 L250 380 L250 270 L310 270"
        fill="none"
        stroke="#79a9b1"
        strokeWidth="28"
      />
      <circle
        cx="420"
        cy="380"
        r="32"
        fill="#102a32"
        stroke={gold}
        strokeWidth="3"
      />
      <g transform={`translate(420 380) rotate(${spin * 5})`}>
        <path
          d="M0 0 Q-50 -40 0 -26 Q40 -50 26 0 Q50 40 0 26 Q-40 50 -26 0Z"
          fill={gold}
        />
      </g>
      <text x="100" y="355" fill={muted} fontSize="25">
        ダクト
      </text>
      <text x="465" y="380" fill={gold} fontSize="25">
        ファン
      </text>
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M590 ${110 + i * 60} C660 ${90 + i * 60} 700 ${140 + i * 60} 790 ${105 + i * 60}`}
          fill="none"
          stroke="#bceeee"
          strokeWidth="6"
          strokeDasharray="14 14"
          strokeDashoffset={-spin * 2}
        />
      ))}
      <text x="637" y="330" fill="white" fontSize="25">
        画面側から風
      </text>
      <text x="630" y="437" fill={muted} fontSize="18">
        風の経路を示す模式図
      </text>
    </svg>
  );
};
const ProgressOverview = ({ future = false }: { future?: boolean }) => {
  const rows = future
    ? [
        ["今回の実現", "映像と送風", "操作・開閉・表示・ファンを連動"],
        ["今後の検証", "風の温度調整", "中間報告で示した体験の発展へ"],
        ["将来の拡張案", "通知・デバイス連携", "地震情報、振動、各種センサー"],
      ]
    : [
        [
          "ハードウェア",
          "機構・液晶・ファンの設計",
          "開閉・表示・送風を実機で連動",
        ],
        ["ソフトウェア", "天気取得の個別実装", "友達・日付選択から映像へ接続"],
        [
          "VRコンテンツ",
          "天気ごとのワールドを制作中",
          "4種類を制作・収録して素材化",
        ],
      ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {rows.map(([label, before, after]) => (
        <div key={label} style={{ ...styleCard, padding: "22px 26px" }}>
          <div style={{ fontSize: 21, color: gold, marginBottom: 12 }}>
            {label}
          </div>
          <div style={{ fontSize: 25, color: muted, lineHeight: 1.6 }}>
            {future ? "" : "中間："}
            {before}
          </div>
          <div style={{ fontSize: 27, lineHeight: 1.6 }}>
            {future ? "" : "今回："}
            {after}
          </div>
        </div>
      ))}
    </div>
  );
};
const Visual = ({ kind }: { kind: string }) => {
  if (kind === "beforeDemo")
    return (
      <Steps
        labels={[
          "場所と日付を\n選択",
          "天気の映像を\n表示",
          "終了して\nトビラを閉じる",
        ]}
      />
    );
  if (kind === "flow") return <ProgressOverview />;
  if (kind === "weatherFuture")
    return (
      <Steps
        labels={[
          "ペルチェ素子を\n搭載",
          "温度制御を\n実装",
          "風の温度を\n調整",
        ]}
      />
    );
  if (kind === "integration" || kind.startsWith("knock"))
    return <KnockVisual kind={kind} />;
  if (kind === "opening" || kind === "closing" || kind === "concept")
    return (
      <div style={{ display: "flex", justifyContent: "center", height: 450 }}>
        <Img
          src={staticFile("models/door-open.png")}
          style={{
            height: "100%",
            width: "100%",
            objectFit: "contain",
            borderRadius: 20,
            background: "#fff",
          }}
        />
      </div>
    );
  if (kind === "map") return <JapanMap />;
  if (kind === "worlds" || kind === "playback") return <WeatherGrid />;
  if (kind === "wind") return <Wind />;
  if (kind === "data")
    return <Steps labels={["場所と日付", "天気を取得", "映像を選択"]} />;
  if (kind === "date")
    return (
      <div style={{ ...styleCard, height: 420 }}>
        <div style={{ fontSize: 25, color: gold, marginBottom: 25 }}>
          日付選択 / 今日から15日後まで
        </div>
        <div style={{ fontSize: 38, marginBottom: 30 }}>友達 A の街</div>
        {["12月15日", "12月16日", "12月17日"].map((x, i) => (
          <div
            key={x}
            style={{
              padding: 10,
              background: i === 1 ? gold : "transparent",
              color: i === 1 ? "#08222a" : muted,
              borderRadius: 12,
              fontSize: 31,
              marginBottom: 8,
            }}
          >
            {i === 1 ? "▶ " : "　 "}
            {x}
          </div>
        ))}
      </div>
    );
  return (
    <div
      style={{
        ...styleCard,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        height: 380,
        gap: 25,
      }}
    >
      {["友達の街を選ぶ", "天気に応じた景色を見る", "画面からの風を感じる"].map(
        (x, i) => (
          <div key={x} style={{ fontSize: 34 }}>
            <span style={{ color: gold, marginRight: 20 }}>0{i + 1}</span>
            {x}
          </div>
        ),
      )}
    </div>
  );
};
const Page = ({
  index,
  demoVideo,
}: {
  index: number;
  demoVideo: string | null;
}) => {
  const s = scenes[index];
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = f / (s.seconds * fps);
  const cues =
    narrationTracks.find((track) => track.sceneId === s.kind)
      ?.highlightFrames ?? [];
  const stage = cues.filter((frame) => f >= frame).length - 1;
  if (s.kind === "knockDemo")
    return (
      <Freeze
        frame={demoSettings.knockLastFrame}
        active={f > demoSettings.knockLastFrame}
      >
        <AbsoluteFill style={{ background: "#000" }}>
          <OffthreadVideo
            volume={1}
            audioStreamIndex={0}
            src={staticFile("demo/tobira-knock-audible.mp4")}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        </AbsoluteFill>
      </Freeze>
    );
  if (s.kind === "demo" && demoVideo)
    return (
      <Freeze
        frame={demoSettings.lastFrame}
        active={f > demoSettings.lastFrame}
      >
        <AbsoluteFill style={{ background: "#000" }}>
          <OffthreadVideo
            src={staticFile(demoVideo)}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        </AbsoluteFill>
      </Freeze>
    );
  if (s.kind === "opening" && f < 6 * fps)
    return (
      <AbsoluteFill style={{ background: "#fff" }}>
        <Img
          src={staticFile("reference/interim-cover.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
        <div
          style={{
            position: "absolute",
            left: 45,
            bottom: 25,
            padding: "12px 22px",
            borderRadius: 8,
            background: "#071d26ee",
            color: gold,
            fontFamily: font,
            fontSize: 25,
          }}
        >
          中間報告の振り返り / 今回は、構想から実機の体験へ
        </div>
      </AbsoluteFill>
    );

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse at 80% 30%, #183d48 0%, #071d26 65%)",
        color: "#f7faf8",
        fontFamily: font,
        padding: "60px 90px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 22,
          color: gold,
          letterSpacing: 3,
        }}
      >
        <span>{s.label}</span>
        <span style={{ color: muted }}>PRESENCE GATE</span>
      </div>
      {s.kind === "demo" && demoVideo ? (
        <AbsoluteFill>
          <OffthreadVideo
            src={staticFile(demoVideo)}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
          <div
            style={{
              position: "absolute",
              left: 45,
              bottom: 30,
              padding: 15,
              background: "#001820bb",
              fontSize: 25,
            }}
          >
            実機動作 / PresenceGate
          </div>
        </AbsoluteFill>
      ) : (
        <>
          <Fade>
            <h1
              style={{
                fontSize: 53,
                lineHeight: 1.4,
                margin: "35px 0 10px",
                fontWeight: 700,
                letterSpacing: 1,
              }}
            >
              {s.title}
            </h1>
            <div style={{ fontSize: 29, color: gold, lineHeight: 1.6 }}>
              {s.subtitle}
            </div>
          </Fade>
          {s.kind === "demo" ? (
            <div
              style={{
                display: "flex",
                gap: 55,
                alignItems: "center",
                marginTop: 50,
              }}
            >
              <div
                style={{
                  ...styleCard,
                  width: 880,
                  height: 480,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  border: `2px dashed ${gold}88`,
                }}
              >
                <div style={{ fontSize: 23, color: gold, letterSpacing: 5 }}>
                  FOOTAGE PLACEHOLDER
                </div>
                <div style={{ fontSize: 58, marginTop: 35 }}>
                  実機動画 挿入予定
                </div>
                <div style={{ fontSize: 30, color: muted, marginTop: 25 }}>
                  45秒 / 差し替え待ち
                </div>
                <div
                  style={{
                    fontSize: 75,
                    color: gold,
                    marginTop: 28,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {String(Math.floor(f / fps)).padStart(2, "0")} / 45
                </div>
              </div>
              <div style={{ flex: 1 }}>
                {s.bullets.map((x, i) => (
                  <div
                    key={x}
                    style={{
                      fontSize: 29,
                      lineHeight: 1.8,
                      padding: "20px 0",
                      color: i === stage ? gold : muted,
                    }}
                  >
                    {x}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 65,
                alignItems: "center",
                marginTop: 48,
              }}
            >
              <div>
                <Visual kind={s.kind} />
              </div>
              <div>
                {s.bullets.map((x, i) => (
                  <Fade key={x} delay={12 + i * 10}>
                    <div
                      style={{
                        fontSize: 32,
                        lineHeight: 1.75,
                        padding: "22px 24px",
                        marginBottom: 12,
                        borderLeft: `3px solid ${i === stage ? gold : "#ffffff22"}`,
                        background: i === stage ? "#ffffff08" : "transparent",
                        color: i === stage ? "#ffffff" : muted,
                      }}
                    >
                      {x}
                    </div>
                  </Fade>
                ))}
              </div>
            </div>
          )}
          <div
            style={{
              position: "absolute",
              bottom: 86,
              left: 90,
              right: 90,
              color: muted,
              fontSize: 23,
              lineHeight: 1.5,
            }}
          >
            {s.caption}
          </div>
        </>
      )}
      <div
        style={{
          position: "absolute",
          bottom: 28,
          left: 90,
          right: 90,
          display: "flex",
          alignItems: "center",
          gap: 25,
        }}
      >
        <span style={{ fontSize: 20, color: gold }}>
          {String(index + 1).padStart(2, "0")} / {scenes.length}
        </span>
        <div style={{ height: 3, flex: 1, background: "#ffffff18" }}>
          <div
            style={{
              height: "100%",
              width: `${progress * 100}%`,
              background: gold,
            }}
          />
        </div>
        <span style={{ fontSize: 18, color: muted }}>プレゼンスゲート</span>
      </div>
    </AbsoluteFill>
  );
};
export const VoiceCredit = () => (
  <AbsoluteFill
    style={{
      background: "#071d26",
      color: "#f7faf8",
      fontFamily: font,
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <div
      style={{ fontSize: 25, letterSpacing: 5, color: gold, marginBottom: 38 }}
    >
      VOICE CREDIT
    </div>
    <div style={{ fontSize: 53 }}>VOICEVOX:ナースロボ＿タイプＴ</div>
    <div style={{ fontSize: 27, color: muted, marginTop: 30 }}>ノーマル</div>
    <div style={{ fontSize: 23, color: muted, marginTop: 80 }}>
      プレゼンスゲート / PresenceGate
    </div>
    <div style={{ fontSize: 25, color: gold, marginTop: 28 }}>
      TobiraKnock アイディア原案：ほこほこ氏
    </div>
  </AbsoluteFill>
);

export const PresenceGatePresentation = ({
  demoVideo,
  narrationEnabled,
}: PresentationProps) => {
  let offset = 0;
  return (
    <AbsoluteFill>
      {scenes.map((s, index) => {
        const start = offset;
        offset += s.seconds * 30;
        return (
          <Sequence key={s.kind} from={start} durationInFrames={s.seconds * 30}>
            <Page index={index} demoVideo={demoVideo} />
            <Narration sceneId={s.kind} enabled={narrationEnabled} />
          </Sequence>
        );
      })}
      {narrationEnabled ? (
        <Sequence from={presentationDuration * 30} durationInFrames={90}>
          <VoiceCredit />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
export const MyComposition = () => (
  <Composition
    id="PresenceGateFinal"
    component={PresenceGatePresentation}
    defaultProps={{
      demoVideo: "demo/presencegate-audible.mp4",
      narrationEnabled: true,
    }}
    durationInFrames={(presentationDuration + 3) * 30}
    calculateMetadata={({ props }) => ({
      durationInFrames:
        (presentationDuration + (props.narrationEnabled ? 3 : 0)) * 30,
    })}
    fps={30}
    width={1920}
    height={1080}
  />
);
