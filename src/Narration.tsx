import { Audio } from "@remotion/media";
import { staticFile } from "remotion";
import tracks from "./narrationTracks.json";

// Each file starts inside its own scene, leaving a short visual lead-in.
// Audio is bounded by the parent's Sequence. Fit it to the timing before enabling.
export const Narration = ({
  sceneId,
  enabled,
}: {
  sceneId: string;
  enabled: boolean;
}) => {
  if (!enabled) return null;
  const track = tracks.find((item) => item.sceneId === sceneId);
  if (!track || !track.file) return null;
  return (
    <Audio
      src={`${staticFile(track.file)}?v=${track.version}`}
      muted={false}
      from={track.fromFrame}
      volume={1}
    />
  );
};
