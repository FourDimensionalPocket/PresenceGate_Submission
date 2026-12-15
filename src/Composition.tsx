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

type SubtitleCue = {
  startFrame: number;
  endFrame: number;
  text: string;
};

type TrackEntry = {
  sceneId: string;
  file: string | null;
  fromFrame: number;
  version: string;
  highlightFrames: number[];
  subtitles?: SubtitleCue[];
};

const styleCard: React.CSSProperties = {
  background: "#ffffff08",
  border: "1px solid #ffffff19",
  borderRadius: 20,
  padding: 24,
};

const Fade = ({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) => {
  const f = useCurrentFrame();
  const opacity = interpolate(f, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ opacity, transform: `translateY(${(1 - opacity) * 12}px)` }}>
      {children}
    </div>
  );
};

const SubtitleBar = ({
  sceneId,
  enabled,
}: {
  sceneId: string;
  enabled: boolean;
}) => {
  const f = useCurrentFrame();
  if (!enabled) return null;
  const track = (narrationTracks as TrackEntry[]).find(
    (item) => item.sceneId === sceneId,
  );
  const cue = track?.subtitles?.find(
    (item) => f >= item.startFrame && f < item.endFrame,
  );
  if (!cue) return null;
  const opacity = interpolate(
    f,
    [cue.startFrame, cue.startFrame + 4],
    [0.2, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );
  return (
    <div
      style={{
        position: "absolute",
        bottom: 50,
        left: 86,
        right: 86,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 20,
      }}
    >
      <div
        style={{
          opacity,
          maxWidth: 1620,
          padding: "13px 34px",
          borderRadius: 14,
          background: "rgba(3, 14, 20, 0.92)",
          border: "1px solid rgba(232, 200, 135, 0.48)",
          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.5)",
          color: "#ffffff",
          fontFamily: font,
          fontSize: 30,
          fontWeight: 600,
          lineHeight: 1.45,
          textAlign: "center",
          letterSpacing: 0.4,
          textShadow: "0 2px 6px rgba(0, 0, 0, 0.65)",
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};

const WeatherGrid = ({ compact = false }: { compact?: boolean }) => (
  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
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
          height: compact ? 160 : 190,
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
            padding: "8px 16px",
            background: "#00181cbb",
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          {jp}{" "}
          <span style={{ fontSize: 14, color: gold, marginLeft: 10 }}>
            {en}
          </span>
        </div>
      </div>
    ))}
  </div>
);

const Steps = ({ labels }: { labels: string[] }) => (
  <div style={{ display: "flex", gap: 12, alignItems: "stretch", height: 340 }}>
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
              fontSize: 56,
              color: gold,
              fontWeight: 700,
              marginBottom: 24,
            }}
          >
            0{i + 1}
          </div>
          <div
            style={{ fontSize: 30, lineHeight: 1.55, whiteSpace: "pre-line" }}
          >
            {x}
          </div>
        </div>
        {i < labels.length - 1 ? (
          <div style={{ alignSelf: "center", fontSize: 32, color: gold }}>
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
    <div style={{ ...styleCard, position: "relative", height: 420 }}>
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
          left: 24,
          bottom: 14,
          color: muted,
          fontSize: 18,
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
    <svg viewBox="0 0 880 460" style={{ width: "100%", height: 420 }}>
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

const PhotoPair = ({
  leftSrc,
  leftLabel,
  leftLightBg = false,
  rightSrc,
  rightLabel,
}: {
  leftSrc: string;
  leftLabel: string;
  leftLightBg?: boolean;
  rightSrc: string;
  rightLabel: string;
}) => (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 18,
      height: 430,
    }}
  >
    {[
      { src: leftSrc, label: leftLabel, light: leftLightBg },
      { src: rightSrc, label: rightLabel, light: false },
    ].map((item) => (
      <div
        key={item.label}
        style={{
          position: "relative",
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid #ffffff28",
          background: item.light ? "#f5f5f5" : "#04141a",
          height: "100%",
        }}
      >
        <Img
          src={staticFile(item.src)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            padding: "8px 8px 42px",
            boxSizing: "border-box",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            padding: "9px 14px",
            background: "rgba(4, 18, 24, 0.85)",
            color: gold,
            fontSize: 18,
            fontWeight: 700,
            textAlign: "center",
          }}
        >
          {item.label}
        </div>
      </div>
    ))}
  </div>
);

const DesignAndProgress = () => (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "0.95fr 1.05fr",
      gap: 18,
      height: 430,
      alignItems: "stretch",
    }}
  >
    <div
      style={{
        position: "relative",
        borderRadius: 18,
        overflow: "hidden",
        border: `1px solid ${gold}66`,
        background: "#04141a",
      }}
    >
      <Img
        src={staticFile("hardware/device-closed.jpg")}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          padding: "8px 8px 44px",
          boxSizing: "border-box",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          padding: "10px 14px",
          background: "rgba(4, 18, 24, 0.86)",
          color: gold,
          fontSize: 17,
          fontWeight: 700,
          textAlign: "center",
        }}
      >
        古代ギリシャ神殿モチーフ・石造り風塗装
      </div>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {[
        ["外観・造形", "3D設計モデル", "神殿造形＋石造り風塗装の実機"],
        ["ハード制御", "開閉・液晶・ファン設計", "実機で一連の動作を統合"],
        ["ソフト・VR", "天気取得の個別実装", "4種のVR映像と操作を連動"],
      ].map(([label, before, after]) => (
        <div
          key={label}
          style={{
            ...styleCard,
            padding: "14px 18px",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div style={{ fontSize: 17, color: gold, marginBottom: 4 }}>
            {label}
          </div>
          <div style={{ fontSize: 18, color: muted, lineHeight: 1.4 }}>
            中間：{before}
          </div>
          <div style={{ fontSize: 20, lineHeight: 1.45, fontWeight: 700 }}>
            今回：{after}
          </div>
        </div>
      ))}
    </div>
  </div>
);

const Visual = ({ kind }: { kind: string }) => {
  if (kind === "opening")
    return (
      <PhotoPair
        leftSrc="models/door-open.png"
        leftLabel="3D設計イメージ"
        leftLightBg
        rightSrc="hardware/device-closed.jpg"
        rightLabel="塗装仕上げした実機"
      />
    );
  if (kind === "concept")
    return (
      <div
        style={{
          position: "relative",
          height: 430,
          borderRadius: 18,
          overflow: "hidden",
          border: `1px solid ${gold}55`,
          background: "#04141a",
        }}
      >
        <Img
          src={staticFile("hardware/device-open.jpg")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 18,
            bottom: 14,
            padding: "7px 14px",
            borderRadius: 8,
            background: "rgba(4, 18, 24, 0.85)",
            color: gold,
            fontSize: 18,
            fontWeight: 700,
          }}
        >
          実機動作イメージ（トビラ開放・雨の景色）
        </div>
      </div>
    );
  if (kind === "closing")
    return (
      <PhotoPair
        leftSrc="hardware/device-closed.jpg"
        leftLabel="古代ギリシャ神殿の造形・塗装"
        rightSrc="hardware/device-open.jpg"
        rightLabel="動くトビラ体験"
      />
    );
  if (kind === "beforeDemo")
    return (
      <Steps
        labels={[
          "ツマミで\n友達と日付を選択",
          "自動開閉と\n映像・送風",
          "終了操作や\n60秒無操作で\n自動復帰",
        ]}
      />
    );
  if (kind === "flow") return <DesignAndProgress />;
  if (kind === "weatherFuture")
    return (
      <Steps
        labels={[
          "ペルチェ素子を\n本体へ搭載済",
          "温度制御で\n温風・冷風へ",
          "地震通知や\nセンサー連携へ",
        ]}
      />
    );
  if (kind === "integration" || kind.startsWith("knock"))
    return <KnockVisual kind={kind} />;
  if (kind === "map") return <JapanMap />;
  if (kind === "worlds" || kind === "playback") return <WeatherGrid />;
  if (kind === "wind") return <Wind />;
  if (kind === "data")
    return <Steps labels={["場所と日付", "Web APIで\n天気を取得", "4種の映像へ\n自動連動"]} />;
  if (kind === "date")
    return (
      <div style={{ ...styleCard, height: 400 }}>
        <div style={{ fontSize: 23, color: gold, marginBottom: 20 }}>
          日付選択 / 今日から15日後まで
        </div>
        <div style={{ fontSize: 34, marginBottom: 24 }}>友達 A の街</div>
        {["12月15日", "12月16日", "12月17日"].map((x, i) => (
          <div
            key={x}
            style={{
              padding: "10px 14px",
              background: i === 1 ? gold : "transparent",
              color: i === 1 ? "#08222a" : muted,
              borderRadius: 12,
              fontSize: 29,
              marginBottom: 8,
              fontWeight: i === 1 ? 700 : 400,
            }}
          >
            {i === 1 ? "▶ " : "　 "}
            {x}
          </div>
        ))}
        <div style={{ fontSize: 18, color: muted, marginTop: 18 }}>
          ツマミを回して選択・押して決定
        </div>
      </div>
    );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {[
        ["01", "街の空気感を届ける", "友達・日付選択 → 天気API → 4種VR映像・送風"],
        ["02", "相手の気配を届ける", "TobiraKnock → Flask / AWS IoT Core (MQTT) → 振動"],
        ["03", "世界観と実機を統一", "古代ギリシャ神殿の造形・塗装・自作回路で動作実証"],
      ].map(([num, title, detail]) => (
        <div key={num} style={{ ...styleCard, padding: "18px 22px" }}>
          <div style={{ fontSize: 24, fontWeight: 700 }}>
            <span style={{ color: gold, marginRight: 16 }}>{num}</span>
            {title}
          </div>
          <div style={{ fontSize: 19, color: muted, marginTop: 6 }}>
            {detail}
          </div>
        </div>
      ))}
    </div>
  );
};

const Page = ({
  index,
  demoVideo,
  narrationEnabled,
}: {
  index: number;
  demoVideo: string | null;
  narrationEnabled: boolean;
}) => {
  const s = scenes[index];
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = f / (s.seconds * fps);
  const cues =
    (narrationTracks as TrackEntry[]).find((track) => track.sceneId === s.kind)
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
            right: 36,
            bottom: 16,
            padding: "8px 18px",
            borderRadius: 8,
            background: "#071d26ee",
            color: gold,
            fontFamily: font,
            fontSize: 20,
            fontWeight: 700,
          }}
        >
          中間報告の振り返り / 今回は、構想から実機の体験へ
        </div>
        <SubtitleBar sceneId={s.kind} enabled={narrationEnabled} />
      </AbsoluteFill>
    );

  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse at 80% 30%, #183d48 0%, #071d26 65%)",
        color: "#f7faf8",
        fontFamily: font,
        padding: "40px 86px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 20,
          color: gold,
          letterSpacing: 3,
        }}
      >
        <span>{s.label}</span>
        <span style={{ color: muted }}>PRESENCE GATE</span>
      </div>
      <Fade>
        <h1
          style={{
            fontSize: 47,
            lineHeight: 1.32,
            margin: "18px 0 8px",
            fontWeight: 700,
            letterSpacing: 1,
          }}
        >
          {s.title}
        </h1>
        <div style={{ fontSize: 25, color: gold, lineHeight: 1.45 }}>
          {s.subtitle}
        </div>
      </Fade>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 52,
          alignItems: "center",
          marginTop: 28,
        }}
      >
        <div>
          <Visual kind={s.kind} />
        </div>
        <div>
          {s.bullets.map((x, i) => (
            <Fade key={x} delay={10 + i * 8}>
              <div
                style={{
                  fontSize: 28,
                  lineHeight: 1.58,
                  padding: "16px 22px",
                  marginBottom: 12,
                  borderLeft: `4px solid ${i === stage ? gold : "#ffffff22"}`,
                  background: i === stage ? "#ffffff0b" : "transparent",
                  color: i === stage ? "#ffffff" : muted,
                  borderRadius: "0 10px 10px 0",
                }}
              >
                {x}
              </div>
            </Fade>
          ))}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 162,
          left: 86,
          right: 86,
          color: muted,
          fontSize: 20,
          lineHeight: 1.4,
        }}
      >
        {s.caption}
      </div>
      <SubtitleBar sceneId={s.kind} enabled={narrationEnabled} />
      <div
        style={{
          position: "absolute",
          bottom: 18,
          left: 86,
          right: 86,
          display: "flex",
          alignItems: "center",
          gap: 22,
        }}
      >
        <span style={{ fontSize: 18, color: gold }}>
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
        <span style={{ fontSize: 17, color: muted }}>プレゼンスゲート</span>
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
            <Page
              index={index}
              demoVideo={demoVideo}
              narrationEnabled={narrationEnabled}
            />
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
