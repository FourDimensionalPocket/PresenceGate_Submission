import { Composition } from "remotion";
import { MyComposition, VoiceCredit } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Composition
        id="VoiceCredit"
        component={VoiceCredit}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
