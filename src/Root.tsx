import { Composition } from "remotion";
import { ChAlphaPromo, CH_ALPHA_DURATION } from "./chalpha/ChAlphaPromo";
import { ChAlphaKeyVisualPromo, CH_ALPHA_KV_DURATION } from "./chalpha/KeyVisualPromo";
import { ChAlphaStoryPromo, CH_ALPHA_STORY_DURATION } from "./chalpha/StoryPromo";
import { ChAlphaVoicePromo, CH_ALPHA_VOICE_DURATION } from "./chalpha/VoicePromo";
import { ChAlphaStatsPromo, CH_ALPHA_STATS_DURATION } from "./chalpha/StatsPromo";
import { DenoiseLogo, DENOISE_FPS, DENOISE_SECONDS } from "./denoise/DenoiseLogo";
import {
  ERROR_TEXT_FPS,
  ERROR_TEXT_SECONDS,
  ErrorReturnAlpha,
  ErrorReturnText,
} from "./captext/ErrorReturnText";
import { HelloWorld } from "./HelloWorld";
import { ChAlphaFortigelPromo, CH_ALPHA_FORTIGEL_DURATION } from "./chalpha/FortigelPromo";
import { LESSON_FPS, LESSON_SECONDS, LessonTitleAlpha } from "./captext/LessonTitle";
import { JerseyShowcase, SHOWCASE_DURATION } from "./jersey/JerseyShowcase";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="HelloWorld"
        component={HelloWorld}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          title: "Luật của Phong",
          subtitle: "Made with Remotion",
        }}
      />
      <Composition
        id="JerseyShowcase"
        component={JerseyShowcase}
        durationInFrames={SHOWCASE_DURATION}
        fps={30}
        width={1080}
        height={1080}
      />
      <Composition
        id="ChAlphaPromo"
        component={ChAlphaPromo}
        durationInFrames={CH_ALPHA_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ChAlphaStatsPromo"
        component={ChAlphaStatsPromo}
        durationInFrames={CH_ALPHA_STATS_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ChAlphaKeyVisual"
        component={ChAlphaKeyVisualPromo}
        durationInFrames={CH_ALPHA_KV_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ChAlphaStory"
        component={ChAlphaStoryPromo}
        durationInFrames={CH_ALPHA_STORY_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ChAlphaVoice"
        component={ChAlphaVoicePromo}
        durationInFrames={CH_ALPHA_VOICE_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DenoiseLogo16x9"
        component={DenoiseLogo}
        durationInFrames={DENOISE_SECONDS * DENOISE_FPS}
        fps={DENOISE_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="ErrorReturnAlpha"
        component={ErrorReturnAlpha}
        durationInFrames={Math.round(ERROR_TEXT_SECONDS * ERROR_TEXT_FPS)}
        fps={ERROR_TEXT_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="ErrorReturnGreen"
        component={ErrorReturnText}
        durationInFrames={Math.round(ERROR_TEXT_SECONDS * ERROR_TEXT_FPS)}
        fps={ERROR_TEXT_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="LessonTitleAlpha"
        component={LessonTitleAlpha}
        durationInFrames={Math.round(LESSON_SECONDS * LESSON_FPS)}
        fps={LESSON_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="ChAlphaFortigel"
        component={ChAlphaFortigelPromo}
        durationInFrames={CH_ALPHA_FORTIGEL_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
