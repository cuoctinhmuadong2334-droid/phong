import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { bodyFont } from "../fonts";
import { Background } from "./Background";
import { Captions } from "./Captions";
import { COLORS } from "./content";
import { FORTIGEL_CUES, FORTIGEL_VOICE_FILE } from "./fortigelVoiceover";
import { HealBurst, LightLeak, Sparkle } from "./Fx";
import { Joint } from "./Joint";
import { KeyVisualStage, KvCallToAction, KvIngredients } from "./KeyVisualPromo";
import { AMPOULE_IMAGE, Product } from "./Product";
import { clamp } from "./Scenes";
import { SceneTimeline, timelineDuration, type TimelineScene, type TimelineTransition } from "./Transitions";
import { Heading } from "./VoicePromo";

// CH-Alpha PLUS re-edit for the new narration (see fortigelVoiceover.ts):
//   A key visual "collagen chuyên biệt cho sụn khớp nhập khẩu từ Đức"
//   B "mỗi ống chứa chuẩn 5.000mg FORTIGEL®, hỗ trợ tái tạo màng sụn"
//   C "kích thích tự sản sinh collagen type II tự nhiên"
//   D "vỏ quả tầm xuân dập tắt sưng viêm cực êm, không lo ngại đau dạ dày"
//   E end card with the order button.
// Frames inside a scene are local to that scene (30 fps).

const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);
const rise = (f: number, start: number, duration: number, curve = EASE_OUT) =>
  interpolate(f, [start, start + duration], [0, 1], { ...clamp, easing: curve });

const GLINTS: [x: number, y: number][] = [
  [760, 952],
  [985, 1040],
  [305, 1012],
  [226, 1037],
];

const glass: React.CSSProperties = {
  background: "rgba(255,255,255,0.14)",
  border: "1.5px solid rgba(255,255,255,0.4)",
};

/** Rounded glass label that pops in. */
const Pill: React.FC<{
  text: string;
  at: number;
  size?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ text, at, size = 40, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = spring({ frame: frame - at, fps, config: { damping: 12 } });
  return (
    <div
      style={{
        ...glass,
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        padding: "14px 34px",
        borderRadius: 999,
        fontFamily: bodyFont,
        fontSize: size,
        fontWeight: 800,
        letterSpacing: 2,
        color: "white",
        textShadow: "0 2px 8px rgba(0,0,0,0.3)",
        opacity: interpolate(t, [0, 0.4], [0, 1], clamp),
        transform: `scale(${0.7 + 0.3 * t})`,
        ...style,
      }}
    >
      {children}
      {text}
    </div>
  );
};

// ---------------------------------------------------------------------------------------
// A. Key visual with the "imported in the original box from Germany" label.
const GermanyLabel: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = spring({ frame: frame - at, fps, config: { damping: 14 } });
  return (
    <div
      style={{
        position: "absolute",
        top: 590,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        opacity: interpolate(t, [0, 0.4], [0, 1], clamp),
        transform: `translateY(${(1 - t) * 30}px)`,
      }}
    >
      <div
        style={{
          ...glass,
          padding: "16px 40px",
          borderRadius: 999,
          fontFamily: bodyFont,
          fontSize: 36,
          fontWeight: 800,
          letterSpacing: 3,
          color: "white",
          textShadow: "0 2px 8px rgba(0,0,0,0.3)",
        }}
      >
        NHẬP KHẨU NGUYÊN HỘP TỪ ĐỨC
      </div>
    </div>
  );
};

const KvIntro: React.FC<{ duration: number }> = ({ duration }) => (
  <KeyVisualStage
    camera="pullback"
    animateTitles
    sweeps={[12]}
    duration={duration}
    badgePulseAt={116}
    fx
  >
    <LightLeak start={50} duration={60} />
    <GermanyLabel at={104} />
    {GLINTS.map(([x, y], i) => (
      <Sparkle key={i} x={x} y={y} size={70} at={86 + i * 18} />
    ))}
  </KeyVisualStage>
);

// ---------------------------------------------------------------------------------------
// B. 5.000 mg FORTIGEL® per ampoule, then the cartilage thickens.
const formatDots = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const DoseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const count = 5000 * rise(frame, 8, 58);
  const dock = rise(frame, 88, 24, EASE_IN_OUT); // counter block moves up and shrinks
  const ampIn = spring({ frame: frame - 2, fps, config: { damping: 13 } });
  const ampOut = rise(frame, 84, 22, EASE_IN_OUT);
  const jointIn = rise(frame, 100, 20);
  const health = interpolate(frame, [104, 152], [0.12, 1], clamp);
  const flow = interpolate(frame, [100, 114, 138, 154], [0, 1, 1, 0], clamp);
  const pulse = 0.5 + 0.5 * Math.sin(frame / 6);
  return (
    <AbsoluteFill>
      <Background />
      {/* glow behind the ampoule */}
      <div
        style={{
          position: "absolute",
          left: 540 - 340,
          top: 1000 - 340,
          width: 680,
          height: 680,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(143,211,255,${0.35 + 0.15 * pulse}), rgba(143,211,255,0) 65%)`,
          opacity: ampIn * (1 - ampOut),
        }}
      />
      {/* ampoule */}
      <div
        style={{
          position: "absolute",
          left: 540 - 75,
          top: 1000 - 387 + ampOut * 380 + (1 - ampIn) * 700,
          transform: `rotate(${22 - 6 * ampIn}deg) scale(${1 - 0.55 * ampOut})`,
          opacity: 1 - ampOut,
        }}
      >
        <Product width={150} image={AMPOULE_IMAGE} sweepEvery={60} />
      </div>
      {/* counter */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 150 - dock * 100,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
          fontFamily: bodyFont,
          color: "white",
          transform: `scale(${1 - 0.42 * dock})`,
          transformOrigin: "50% 0%",
          opacity: rise(frame, 2, 12),
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 6, color: COLORS.cartilage }}>
          MỖI ỐNG CHỨA CHUẨN
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14, lineHeight: 1.05 }}>
          <span style={{ fontSize: 230, fontWeight: 800, textShadow: "0 0 40px rgba(143,211,255,0.55)" }}>
            {formatDots(count)}
          </span>
          <span style={{ fontSize: 96, fontWeight: 800 }}>mg</span>
        </div>
        <Pill text="FORTIGEL®" at={30} size={64} style={{ padding: "10px 52px" }} />
      </div>
      {/* cartilage regeneration */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 200 }}>
        <Heading small="HỖ TRỢ" big="TÁI TẠO MÀNG SỤN" at={96} />
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 640,
          display: "flex",
          justifyContent: "center",
          opacity: jointIn,
          transform: `scale(${0.8 + 0.2 * jointIn})`,
        }}
      >
        <Joint width={520} health={health} inflammation={0} flow={flow} />
      </div>
      <HealBurst cx={540} cy={640 + 0.5 * 693} at={[116, 138]} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------
// C. Collagen type II, naturally.
const Leaf: React.FC = () => (
  <svg width="40" height="40" viewBox="0 0 24 24">
    <path
      d="M5 19C5 10 10 4 20 4c0 10-5 15-13 15M5 19c3-4 6-7 10-9"
      fill="none"
      stroke="white"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CollagenScene: React.FC = () => {
  const frame = useCurrentFrame();
  const flow = interpolate(frame, [10, 24, 80, 100], [0, 1, 1, 0], clamp);
  const health = interpolate(frame, [20, 96], [0.4, 1], clamp);
  return (
    <AbsoluteFill>
      <Background />
      <Heading small="KÍCH THÍCH TỰ SẢN SINH" big="COLLAGEN TYPE II" at={6} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, display: "flex", justifyContent: "center" }}>
        <Joint width={540} health={health} inflammation={0} flow={flow} />
      </div>
      <HealBurst cx={540} cy={360 + 0.5 * 720} at={[62, 84]} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1130, display: "flex", justifyContent: "center" }}>
        <Pill text="TỰ NHIÊN" at={66} size={48}>
          <Leaf />
        </Pill>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------
// D. Rosehip peel: calms the swelling very gently, and no stomach worries.
const Stomach: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 1.1} viewBox="0 0 300 330" style={{ overflow: "visible" }}>
    <defs>
      <linearGradient id="st-fill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffb0a8" />
        <stop offset="1" stopColor="#e0605f" />
      </linearGradient>
    </defs>
    <path
      d="M118 12 C118 52 128 70 156 84 C222 78 282 120 282 196 C282 272 214 318 148 316 C70 314 18 270 18 204 C18 150 66 128 100 112 C84 94 84 50 84 12 Z"
      fill="url(#st-fill)"
      stroke="white"
      strokeWidth="9"
      strokeLinejoin="round"
    />
    <path d="M62 190 C70 160 100 144 132 148" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="10" strokeLinecap="round" />
  </svg>
);

const RosehipScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // phase 1: photo card
  const cardIn = rise(frame, 0, 30);
  const dock = rise(frame, 56, 26, EASE_IN_OUT);
  const out = rise(frame, 128, 22, EASE_IN_OUT);
  const zoom = 1 + 0.1 * rise(frame, 0, 190, (x) => x);
  // phase 2: swelling is put out
  const inflam = interpolate(frame, [70, 118], [1, 0], clamp);
  const jointIn = rise(frame, 62, 20);
  const health = 0.6;
  // phase 3: stomach with a check
  const sIn = spring({ frame: frame - 136, fps, config: { damping: 12 } });
  const check = spring({ frame: frame - 156, fps, config: { damping: 9 } });
  const glow = 0.5 + 0.5 * Math.sin(frame / 7);
  const cardScale = 1 - 0.27 * dock;
  return (
    <AbsoluteFill>
      <Background />
      {/* photo card */}
      <div
        style={{
          position: "absolute",
          left: 100,
          top: 330 - dock * 240 - out * 700,
          width: 880,
          height: 583,
          transform: `translateX(${(1 - cardIn) * 900}px) rotate(${(1 - cardIn) * 8}deg) scale(${cardScale})`,
          transformOrigin: "50% 0%",
          borderRadius: 40,
          overflow: "hidden",
          border: "10px solid white",
          boxShadow: "0 30px 60px rgba(0,0,0,0.45)",
          opacity: 1 - out,
        }}
      >
        <Img
          src={staticFile("chalpha/rosehip.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})` }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 330 + 583 * cardScale - 30 - dock * 240 - out * 700,
          display: "flex",
          justifyContent: "center",
          opacity: 1 - out,
        }}
      >
        <Pill text="VỎ QUẢ TẦM XUÂN" at={16} size={44} style={{ background: COLORS.blue, border: "3px solid white" }} />
      </div>

      {/* swelling put out */}
      <div style={{ opacity: 1 - out }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 490, opacity: rise(frame, 60, 16) }}>
          <Heading small="DẬP TẮT" big="SƯNG VIÊM" at={60} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 850,
            display: "flex",
            justifyContent: "center",
            opacity: jointIn,
            transform: `scale(${0.8 + 0.2 * jointIn})`,
          }}
        >
          <Joint width={380} health={health} inflammation={inflam} flow={0} />
        </div>
        <HealBurst cx={540} cy={850 + 0.5 * 507} at={[96, 114]} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 1370, display: "flex", justifyContent: "center" }}>
          <Pill text="CỰC ÊM" at={104} size={44}>
            <Leaf />
          </Pill>
        </div>
      </div>

      {/* stomach */}
      {frame >= 130 && (
        <div style={{ opacity: sIn }}>
          <Heading small="KHÔNG LO NGẠI" big="ĐAU DẠ DÀY" at={138} />
          <div
            style={{
              position: "absolute",
              left: 540 - 260,
              top: 560,
              width: 520,
              height: 520,
              borderRadius: "50%",
              border: "6px solid rgba(143,211,255,0.9)",
              boxShadow: `0 0 ${40 + 30 * glow}px rgba(143,211,255,0.7), inset 0 0 ${40 + 30 * glow}px rgba(143,211,255,0.4)`,
              transform: `scale(${0.7 + 0.3 * sIn})`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 540 - 175,
              top: 575,
              transform: `scale(${0.6 + 0.4 * sIn})`,
              transformOrigin: "50% 50%",
              filter: "drop-shadow(0 12px 18px rgba(0,0,0,0.4))",
            }}
          >
            <Stomach size={350} />
          </div>
          <div
            style={{
              position: "absolute",
              left: 540 + 70,
              top: 880,
              width: 150,
              height: 150,
              borderRadius: "50%",
              background: COLORS.blue,
              border: "8px solid white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `scale(${check})`,
              boxShadow: "0 12px 24px rgba(0,0,0,0.4)",
            }}
          >
            <svg width="86" height="86" viewBox="0 0 24 24">
              <path
                d="M4 12.5 L9.5 18 L20 6"
                fill="none"
                stroke="white"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <HealBurst cx={540} cy={820} at={[156]} />
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------
// E. End card.
const KvOutro: React.FC<{ duration: number }> = ({ duration }) => (
  <KeyVisualStage camera="settle" animateTitles={false} sweeps={[24]} duration={duration}>
    <KvIngredients
      start={6}
      label="ĐIỂM NỔI BẬT"
      prefix=""
      items={["FORTIGEL® 5.000mg", "Vỏ quả tầm xuân", "Nhập khẩu từ Đức"]}
    />
    <KvCallToAction start={26} fx />
    {GLINTS.slice(0, 3).map(([x, y], i) => (
      <Sparkle key={i} x={x} y={y} size={60} at={20 + i * 18} />
    ))}
  </KeyVisualStage>
);

const SCENES: TimelineScene[] = [
  { duration: 151, tone: "onLight", Component: KvIntro },
  { duration: 164, tone: "onDark", Component: DoseScene },
  { duration: 116, tone: "onDark", Component: CollagenScene },
  { duration: 190, tone: "onDark", Component: RosehipScene },
  { duration: 85, tone: "onLight", Component: KvOutro },
];

const TRANSITIONS: TimelineTransition[] = [
  { kind: "flash", duration: 14 },
  { kind: "glare", duration: 16 },
  { kind: "flash", duration: 14 },
  { kind: "glare", duration: 16 },
];

export const CH_ALPHA_FORTIGEL_DURATION = timelineDuration(SCENES, TRANSITIONS);

export const ChAlphaFortigelPromo: React.FC = () => (
  <SceneTimeline scenes={SCENES} transitions={TRANSITIONS}>
    <Captions top={1500} cues={FORTIGEL_CUES} />
    {FORTIGEL_VOICE_FILE && <Audio src={staticFile(FORTIGEL_VOICE_FILE)} />}
  </SceneTimeline>
);
