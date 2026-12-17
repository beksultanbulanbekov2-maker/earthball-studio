import React from "react";
import { Composition, staticFile } from "remotion";
import { EBVideo } from "./v4/EBVideo";

// duration / size / fps come from the timeline that tools/eb4.py wrote into public/v4/timeline.json
export const Root: React.FC = () => (
  <Composition id="EB" component={EBVideo} durationInFrames={60} fps={60} width={1920} height={1080}
    calculateMetadata={async () => {
      const tl = await (await fetch(staticFile("v4/timeline.json"))).json();
      return { durationInFrames: tl.n, fps: tl.fps, width: tl.w, height: tl.h };
    }} />
);
