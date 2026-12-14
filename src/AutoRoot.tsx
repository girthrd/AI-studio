import React from "react";
import { Composition } from "remotion";
import {
  AutoKnowledge,
  AUTO_DURATION,
} from "./AutoKnowledge";

export const AutoRoot: React.FC = () => {
  return (
    <Composition
      id="AutoKnowledge"
      component={AutoKnowledge}
      durationInFrames={AUTO_DURATION}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
