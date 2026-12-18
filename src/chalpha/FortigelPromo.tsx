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
// Soft anatomical stomach: oesophagus on top, fundus bulging left, greater curvature below,
// lesser curvature on the right, antrum narrowing to the pylorus and the start of the duodenum.
const STOMACH_BODY =
  "M132 92 C70 72 12 132 16 214 C20 312 96 380 192 378 C268 376 322 334 330 276 L330 238 C304 224 258 212 234 176 C216 150 208 118 176 92 Z";

const Stomach: React.FC<{ size: number; calm?: number }> = ({ size, calm = 0 }) => (
  <svg
    width={size}
    height={(size * 400) / 420}
    viewBox="0 0 420 400"
    style={{
      overflow: "visible",
      filter: calm > 0.01 ? `drop-shadow(0 0 ${26 * calm}px rgba(143,211,255,${0.85 * calm}))` : undefined,
    }}
  >
    <defs>
      <radialGradient id="st-body" gradientUnits="userSpaceOnUse" cx="150" cy="190" r="250">
        <stop offset="0" stopColor="#ffd3c6" />
        <stop offset="0.5" stopColor="#f5958f" />
        <stop offset="1" stopColor="#cb4f66" />
      </radialGradient>
      <linearGradient id="st-tube" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#ffc9b0" />
        <stop offset="1" stopColor="#f59a80" />
      </linearGradient>
      <clipPath id="st-clip">
        <path d={STOMACH_BODY} />
      </clipPath>
      <filter id="st-inner" x="-20%" y="-20%" width="140%" height="140%">
        <feFlood floodColor="#7a1f3a" floodOpacity="0.6" />
        <feComposite in2="SourceAlpha" operator="out" />
        <feGaussianBlur stdDeviation="14" />
        <feComposite in2="SourceAlpha" operator="in" />
        <feBlend in2="SourceGraphic" />
      </filter>
      <filter id="st-blur6">
        <feGaussianBlur stdDeviation="6" />
      </filter>
    </defs>

    {/* oesophagus */}
    <rect x="128" y="0" width="48" height="104" rx="8" fill="url(#st-tube)" />
    <rect x="128" y="0" width="12" height="104" rx="6" fill="rgba(255,255,255,0.35)" />
    {/* duodenum */}
    <path d="M326 257 C372 257 396 214 384 160" fill="none" stroke="#cf6a66" strokeWidth="46" strokeLinecap="round" />
    <path d="M326 257 C372 257 396 214 384 160" fill="none" stroke="url(#st-tube)" strokeWidth="38" strokeLinecap="round" />
    <path d="M330 247 C366 247 384 214 376 168" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="8" strokeLinecap="round" />

    {/* stomach body */}
    <g filter="url(#st-inner)">
      <path d={STOMACH_BODY} fill="url(#st-body)" />
    </g>
    <g clipPath="url(#st-clip)">
      {[
        "M30 150 C80 120 120 180 170 150 S250 160 300 222",
        "M18 208 C70 182 120 244 182 208 S268 234 322 272",
        "M26 266 C80 244 132 306 196 274 S282 296 326 318",
        "M64 326 C116 306 158 350 220 330 S292 338 322 352",
        "M66 108 C106 96 138 136 188 122",
      ].map((d, i) => (
        <g key={i}>
          <path d={d} fill="none" stroke="rgba(110,25,50,0.16)" strokeWidth="9" strokeLinecap="round" transform="translate(0 7)" />
          <path d={d} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="8" strokeLinecap="round" />
        </g>
      ))}
      {/* faint vessels along the greater curvature */}
      <path d="M34 196 C28 262 62 336 132 366" fill="none" stroke="#a8324f" strokeWidth="3.5" opacity="0.4" />
      <path d="M32 236 C52 250 70 262 84 262 M48 300 C70 304 86 312 102 324" fill="none" stroke="#a8324f" strokeWidth="2.5" opacity="0.35" />
      {/* soothing blue tint once the rosehip has arrived */}
      <path d={STOMACH_BODY} fill={`rgba(143,211,255,${0.3 * calm})`} />
    </g>
    <path d={STOMACH_BODY} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="3" strokeLinejoin="round" />
    <path d="M322 236 C336 248 336 268 322 280" fill="none" stroke="#b9485a" strokeWidth="7" strokeLinecap="round" opacity="0.6" />
    {/* glossy highlight on the fundus */}
    <ellipse cx="92" cy="146" rx="38" ry="16" transform="rotate(-38 92 146)" fill="white" opacity="0.55" filter="url(#st-blur6)" />
    <circle cx="60" cy="176" r="6" fill="white" opacity="0.7" />
  </svg>
);

/** One rosehip: red-orange berry with a brown calyx and a small leaf. */
const Rosehip: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 1.4} viewBox="-30 -42 60 84" style={{ overflow: "visible" }}>
    <defs>
      <radialGradient id="rh-body" cx="0.35" cy="0.3" r="0.9">
        <stop offset="0" stopColor="#ff8a5c" />
        <stop offset="0.55" stopColor="#e8283a" />
        <stop offset="1" stopColor="#a50f26" />
      </radialGradient>
    </defs>
    <path d="M0 -30 C6 -42 14 -44 20 -40 C14 -38 8 -34 0 -30 Z" fill="#4f9d3b" />
    <path d="M0 -26 L0 -34" stroke="#5a3b1a" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="0" cy="4" rx="22" ry="30" fill="url(#rh-body)" stroke="rgba(90,0,15,0.5)" strokeWidth="1.5" />
    <g fill="#4a2a14">
      <circle cx="0" cy="-24" r="5" />
      {[-60, -30, 0, 30, 60].map((a) => (
        <rect key={a} x="-1.5" y="-33" width="3" height="9" rx="1.5" transform={`rotate(${a} 0 -24)`} />
      ))}
    </g>
    <ellipse cx="-9" cy="-6" rx="5" ry="11" fill="white" opacity="0.5" transform="rotate(12 -9 -6)" />
  </svg>
);

const BERRIES: { from: [number, number]; at: number; spin: number }[] = [
  { from: [110, 430], at: 142, spin: -160 },
  { from: [980, 470], at: 147, spin: 200 },
  { from: [150, 1090], at: 152, spin: 140 },
  { from: [950, 1060], at: 157, spin: -220 },
];
const BERRY_FLIGHT = 18;
const STOMACH_C = { x: 540, y: 830 };

const FlyingRosehips: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {BERRIES.map((b, i) => {
        const p = (frame - b.at) / BERRY_FLIGHT;
        if (p < 0 || p > 1) return null;
        const e = Easing.in(Easing.quad)(p);
        const cx = (b.from[0] + STOMACH_C.x) / 2;
        const cy = Math.min(b.from[1], STOMACH_C.y) - 200; // arc over the top
        const x = (1 - e) * (1 - e) * b.from[0] + 2 * (1 - e) * e * cx + e * e * STOMACH_C.x;
        const y = (1 - e) * (1 - e) * b.from[1] + 2 * (1 - e) * e * cy + e * e * STOMACH_C.y;
        const scale = 1.1 - 0.75 * e;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - 36,
              top: y - 50,
              transform: `rotate(${b.spin * p}deg) scale(${scale})`,
              opacity: interpolate(p, [0, 0.12, 0.85, 1], [0, 1, 1, 0], clamp),
              filter: "drop-shadow(0 8px 10px rgba(0,0,0,0.35))",
            }}
          >
            <Rosehip size={72} />
          </div>
        );
      })}
    </>
  );
};

/** Small light dots that drift up from the calmed stomach. */
const CalmDots: React.FC<{ from: number }> = ({ from }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {new Array(9).fill(0).map((_, i) => {
        const t = frame - from - i * 3;
        if (t < 0 || t > 40) return null;
        const x = 540 - 150 + ((i * 97) % 300);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + Math.sin(t / 5 + i) * 10,
              top: STOMACH_C.y + 60 - t * 5.5,
              width: 10 + (i % 3) * 4,
              height: 10 + (i % 3) * 4,
              borderRadius: "50%",
              background: "rgba(200,235,255,0.9)",
              boxShadow: "0 0 14px rgba(143,211,255,0.9)",
              opacity: Math.sin((Math.PI * t) / 40),
            }}
          />
        );
      })}
    </>
  );
};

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
  const check = spring({ frame: frame - 168, fps, config: { damping: 9 } });
  const calm = rise(frame, 160, 22);
  const breathe = frame > 150 ? 0.022 * Math.sin((frame - 150) / 7) * rise(frame, 150, 20) : 0;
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
              left: STOMACH_C.x - 270,
              top: STOMACH_C.y - 270,
              width: 540,
              height: 540,
              borderRadius: "50%",
              border: "6px solid rgba(143,211,255,0.9)",
              boxShadow: `0 0 ${40 + 30 * glow}px rgba(143,211,255,0.7), inset 0 0 ${40 + 30 * glow}px rgba(143,211,255,0.4)`,
              transform: `scale(${0.7 + 0.3 * sIn})`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: STOMACH_C.x - 195,
              top: STOMACH_C.y - 185,
              transform: `scale(${(0.6 + 0.4 * sIn) * (1 + breathe)})`,
              transformOrigin: "50% 50%",
              filter: "drop-shadow(0 14px 20px rgba(0,0,0,0.4))",
            }}
          >
            <Stomach size={390} calm={calm} />
          </div>
          <FlyingRosehips />
          <HealBurst cx={STOMACH_C.x} cy={STOMACH_C.y} at={[160, 165, 170, 175]} />
          <CalmDots from={168} />
          <div
            style={{
              position: "absolute",
              left: STOMACH_C.x + 110,
              top: STOMACH_C.y + 120,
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
