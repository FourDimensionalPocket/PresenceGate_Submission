import { bundle } from "@remotion/bundler";
import {
  openBrowser,
  selectComposition,
  renderStill,
  renderMedia,
} from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

const fps = 30;
const root = process.cwd();
const ffmpeg = path.join(
  root,
  "node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe",
);
const ffprobe = path.join(
  root,
  "node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe",
);
const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const scenes = JSON.parse(await fs.readFile("src/scenes.json", "utf8"));
const tracks = JSON.parse(
  await fs.readFile("src/narrationTracks.json", "utf8"),
);
const trackMap = new Map(tracks.map((t) => [t.sceneId, t]));

const workDir = path.join(root, "out/fast-gpu");
const clipsDir = path.join(workDir, "clips");
await fs.mkdir(clipsDir, { recursive: true });

function runFfmpeg(args) {
  execFileSync(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", ...args], {
    stdio: "inherit",
  });
}

// Compute frame offsets for each scene
let offset = 0;
const scenePlans = scenes.map((s, idx) => {
  const start = offset;
  const durationFrames = s.seconds * fps;
  offset += durationFrames;
  return { ...s, index: idx, start, durationFrames };
});
const creditStart = offset;
const totalSeconds = scenes.reduce((a, b) => a + b.seconds, 0) + 3;

const t0 = Date.now();
console.log(
  `[fast-gpu] Bundling composition (total ${totalSeconds}s = ${totalSeconds * fps} frames)...`,
);
const serveUrl = await bundle({ entryPoint: "src/index.ts" });

// Encode the 2 live demo videos directly on RTX 3060 NVENC (1920x1080 30fps, black pillarbox, freeze tail)
async function encodeDemoClip(plan, inputRelPath, isPortrait) {
  const outClip = path.join(
    clipsDir,
    `${String(plan.index + 1).padStart(2, "0")}-${plan.kind}.mp4`,
  );
  const inputPath = path.join(root, "public", inputRelPath);
  execFileSync(
    "python",
    [
      "scripts/encode-demo-nvenc.py",
      inputPath,
      outClip,
      String(plan.seconds),
      isPortrait ? "1" : "0",
    ],
    { stdio: "inherit" },
  );
  return outClip;
}

// Build keyframe change points for slide scenes
function getSlideSegments(plan) {
  const dur = plan.durationFrames;
  const track = trackMap.get(plan.kind);
  const pts = new Set([0]);
  if (plan.kind === "opening") {
    pts.add(180);
  }
  for (const h of track?.highlightFrames ?? []) {
    if (h > 0 && h < dur) pts.add(h);
  }
  for (const sub of track?.subtitles ?? []) {
    if (sub.startFrame > 0 && sub.startFrame < dur) pts.add(sub.startFrame);
    if (sub.endFrame > 0 && sub.endFrame < dur) pts.add(sub.endFrame);
  }
  if (plan.kind === "map") {
    for (let f = 180; f < dur; f += 180) pts.add(f);
  }
  if (plan.kind === "knockOperation") {
    for (let f = 120; f < dur; f += 120) pts.add(f);
  }
  if (plan.kind === "knockReceiver") {
    for (let f = 30; f < dur; f += 30) {
      if (f % 120 === 30 || f % 120 === 60) pts.add(f);
    }
  }
  // Fill any gap > 90 frames (3s) so progress bar advances smoothly
  const sortedBase = [...pts].sort((a, b) => a - b);
  sortedBase.push(dur);
  const finalPts = new Set(sortedBase);
  for (let i = 0; i < sortedBase.length - 1; i++) {
    const a = sortedBase[i];
    const b = sortedBase[i + 1];
    if (b - a > 90) {
      for (let f = a + 60; f < b - 20; f += 60) {
        finalPts.add(f);
      }
    }
  }
  const sorted = [...finalPts].sort((a, b) => a - b);
  const segs = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const startLocal = sorted[i];
    const endLocal = sorted[i + 1];
    const len = endLocal - startLocal;
    if (len <= 0) continue;
    // Sample slightly inside the interval so fade-in is finished (full opacity)
    const sampleOffset =
      startLocal === 0 || (plan.kind === "opening" && startLocal === 180)
        ? Math.min(len - 1, 24)
        : Math.min(len - 1, 5);
    segs.push({
      startLocal,
      endLocal,
      durationSec: len / fps,
      renderFrame: plan.start + startLocal + sampleOffset,
    });
  }
  return segs;
}

const animatedKinds = new Set(["wind", "knockConcept"]);
const browserCount = 4;
const browsers = await Promise.all(
  Array.from({ length: browserCount }, () =>
    openBrowser("chrome", { browserExecutable: chromePath }),
  ),
);

try {
  const composition = await selectComposition({
    serveUrl,
    id: "PresenceGateFinal",
    puppeteerInstance: browsers[0],
  });

  // 1. Collect all still frame render jobs (slide scenes + credit)
  const stillJobs = [];
  const slideSceneData = [];

  for (const plan of scenePlans) {
    if (plan.kind === "demo" || plan.kind === "knockDemo") continue;
    if (animatedKinds.has(plan.kind)) continue;
    const segs = getSlideSegments(plan);
    const sceneImgDir = path.join(workDir, "stills", plan.kind);
    await fs.mkdir(sceneImgDir, { recursive: true });
    segs.forEach((seg, idx) => {
      const imgPath = path.join(
        sceneImgDir,
        `seg_${String(idx).padStart(3, "0")}.jpg`,
      );
      seg.imgPath = imgPath;
      stillJobs.push({ frame: seg.renderFrame, output: imgPath });
    });
    slideSceneData.push({ plan, segs });
  }

  // Credit still
  const creditImg = path.join(workDir, "stills", "credit.jpg");
  await fs.mkdir(path.dirname(creditImg), { recursive: true });
  stillJobs.push({ frame: creditStart + 30, output: creditImg });

  const pendingStillJobs = [];
  for (const job of stillJobs) {
    try {
      const st = await fs.stat(job.output);
      if (st.size > 0) continue;
    } catch {
      // missing
    }
    pendingStillJobs.push(job);
  }
  console.log(
    `[fast-gpu] Rendering ${pendingStillJobs.length}/${stillJobs.length} keyframe stills across ${browserCount} browsers...`,
  );
  let nextJob = 0;
  let completedJobs = 0;
  await Promise.all(
    browsers.map(async (browser) => {
      while (nextJob < pendingStillJobs.length) {
        const job = pendingStillJobs[nextJob++];
        await renderStill({
          serveUrl,
          composition,
          puppeteerInstance: browser,
          frame: job.frame,
          imageFormat: "jpeg",
          jpegQuality: 94,
          output: job.output,
        });
        completedJobs++;
        if (
          completedJobs % 40 === 0 ||
          completedJobs === pendingStillJobs.length
        ) {
          console.log(
            `[fast-gpu] Stills: ${completedJobs}/${pendingStillJobs.length}`,
          );
        }
      }
    }),
  );

  // Close extra browsers before animated renderMedia
  await Promise.all(browsers.slice(1).map((b) => b.close({ silent: true })));

  // 2. Render the 2 animated scenes (wind & knockConcept) cleanly at 15fps -> NVENC 30fps
  for (const plan of scenePlans) {
    if (!animatedKinds.has(plan.kind)) continue;
    const rawAnim = path.join(workDir, `raw-${plan.kind}.mp4`);
    const outClip = path.join(
      clipsDir,
      `${String(plan.index + 1).padStart(2, "0")}-${plan.kind}.mp4`,
    );
    let hasRaw = false;
    try {
      hasRaw = (await fs.stat(rawAnim)).size > 0;
    } catch {
      hasRaw = false;
    }
    if (!hasRaw) {
      console.log(
        `[fast-gpu] Rendering animated scene ${plan.kind} (${plan.seconds}s)...`,
      );
      await renderMedia({
        serveUrl,
        composition,
        codec: "h264",
        outputLocation: rawAnim,
        frameRange: [plan.start, plan.start + plan.durationFrames - 1],
        everyNthFrame: 2,
        concurrency: 4,
        imageFormat: "jpeg",
        jpegQuality: 92,
        browserExecutable: chromePath,
        x264Preset: "ultrafast",
        muted: true,
      });
    } else {
      console.log(`[fast-gpu] Reusing cached ${rawAnim}`);
    }
    const rawProbe = JSON.parse(
      execFileSync(
        ffprobe,
        [
          "-v",
          "error",
          "-show_entries",
          "format=duration",
          "-of",
          "json",
          rawAnim,
        ],
        { encoding: "utf8" },
      ),
    );
    const rawDur = parseFloat(rawProbe.format.duration);
    const vfAnim = "format=yuv420p";
    const inputArgs =
      rawDur < plan.seconds * 0.75
        ? ["-itsscale", String(plan.seconds / rawDur), "-i", rawAnim]
        : ["-i", rawAnim];
    const wavPath = path.join(
      root,
      "public/narration-final",
      `${plan.kind}.wav`,
    );
    runFfmpeg([
      ...inputArgs,
      "-i",
      wavPath,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-vf",
      vfAnim,
      "-af",
      "adelay=667|667,aresample=48000,aformat=channel_layouts=stereo,apad",
      "-t",
      String(plan.seconds),
      "-c:v",
      "h264_nvenc",
      "-preset",
      "p4",
      "-cq",
      "19",
      "-pix_fmt",
      "yuv420p",
      "-r",
      "30",
      "-video_track_timescale",
      "15360",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-ar",
      "48000",
      "-ac",
      "2",
      outClip,
    ]);
    console.log(`[fast-gpu] Encoded animated ${plan.kind} via NVENC`);
  }

  await browsers[0].close({ silent: true });

  // 3. Encode all slide scenes with NVENC + exact narration audio
  for (const { plan, segs } of slideSceneData) {
    const listFile = path.join(workDir, `list-${plan.kind}.txt`);
    const lines = [];
    for (const seg of segs) {
      lines.push(`file '${seg.imgPath.replaceAll("\\", "/")}'`);
      lines.push(`duration ${seg.durationSec.toFixed(6)}`);
    }
    // Repeat last file per ffmpeg concat demuxer requirement
    lines.push(`file '${segs[segs.length - 1].imgPath.replaceAll("\\", "/")}'`);
    await fs.writeFile(listFile, lines.join("\n") + "\n", "utf8");

    const wavPath = path.join(
      root,
      "public/narration-final",
      `${plan.kind}.wav`,
    );
    const outClip = path.join(
      clipsDir,
      `${String(plan.index + 1).padStart(2, "0")}-${plan.kind}.mp4`,
    );
    runFfmpeg([
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      listFile,
      "-i",
      wavPath,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-vf",
      "format=yuv420p",
      "-af",
      "adelay=667|667,aresample=48000,aformat=channel_layouts=stereo,apad",
      "-t",
      String(plan.seconds),
      "-c:v",
      "h264_nvenc",
      "-preset",
      "p4",
      "-cq",
      "19",
      "-pix_fmt",
      "yuv420p",
      "-r",
      "30",
      "-video_track_timescale",
      "15360",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-ar",
      "48000",
      "-ac",
      "2",
      outClip,
    ]);
  }
  console.log(
    `[fast-gpu] Encoded ${slideSceneData.length} slide scenes via NVENC`,
  );

  // 4. Encode demo videos via NVENC
  for (const plan of scenePlans) {
    if (plan.kind === "demo") {
      await encodeDemoClip(plan, "demo/presencegate-audible.mp4", true);
    } else if (plan.kind === "knockDemo") {
      await encodeDemoClip(plan, "demo/tobira-knock-audible.mp4", false);
    }
  }

  // 5. Encode 3-second credit clip via NVENC
  const creditClip = path.join(clipsDir, "99-credit.mp4");
  runFfmpeg([
    "-loop",
    "1",
    "-i",
    creditImg,
    "-f",
    "lavfi",
    "-i",
    "anullsrc=r=48000:cl=stereo",
    "-t",
    "3",
    "-vf",
    "format=yuv420p",
    "-c:v",
    "h264_nvenc",
    "-preset",
    "p4",
    "-cq",
    "19",
    "-pix_fmt",
    "yuv420p",
    "-r",
    "30",
    "-video_track_timescale",
    "15360",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-ac",
    "2",
    creditClip,
  ]);

  // 6. Concat all 21 clips cleanly into final MP4
  const orderedClips = [
    ...scenePlans.map((p) =>
      path.join(clipsDir, `${String(p.index + 1).padStart(2, "0")}-${p.kind}.mp4`),
    ),
    creditClip,
  ];
  const concatList = path.join(workDir, "concat.txt");
  await fs.writeFile(
    concatList,
    orderedClips
      .map((c) => `file '${c.replaceAll("\\", "/")}'`)
      .join("\n") + "\n",
    "utf8",
  );

  const finalOut = path.join(root, "out/PresenceGate_Final_WithDemo.mp4");
  runFfmpeg([
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatList,
    "-c",
    "copy",
    "-movflags",
    "+faststart",
    finalOut,
  ]);

  // 7. Verify final MP4 with ffprobe
  const probeRaw = execFileSync(
    ffprobe,
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration,size:stream=codec_type,codec_name,width,height,avg_frame_rate,sample_rate,channels",
      "-of",
      "json",
      finalOut,
    ],
    { encoding: "utf8" },
  );
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[fast-gpu] DONE in ${elapsed}s -> ${finalOut}`);
  console.log(probeRaw);
} catch (err) {
  await Promise.all(
    browsers.map((b) => b.close({ silent: true }).catch(() => {})),
  );
  throw err;
}
