import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

/** 开源字体（SIL OFL 1.1）：思源宋体标题 + 思源黑体正文 + JetBrains Mono 技术标注 */
export const FONT_DISPLAY = '"Noto Serif SC", "Songti SC", "STSong", serif';
export const FONT_BODY = '"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", sans-serif';
export const FONT_CODE = '"JetBrains Mono", "SF Mono", Menlo, monospace';

type FontDef = { family: string; weight: string; file: string };

const FONT_FILES: FontDef[] = [
  { family: "Noto Serif SC", weight: "500", file: "NotoSerifSC-500.woff2" },
  { family: "Noto Serif SC", weight: "600", file: "NotoSerifSC-600.woff2" },
  { family: "Noto Sans SC", weight: "400", file: "NotoSansSC-400.woff2" },
  { family: "Noto Sans SC", weight: "500", file: "NotoSansSC-500.woff2" },
  { family: "JetBrains Mono", weight: "400", file: "JetBrainsMono-400.woff2" },
  { family: "JetBrains Mono", weight: "500", file: "JetBrainsMono-500.woff2" },
];

let loading: Promise<void> | null = null;

const loadAllFonts = (): Promise<void> => {
  if (typeof document === "undefined") return Promise.resolve();
  if (!loading) {
    loading = Promise.all(
      FONT_FILES.map(async (font) => {
        const face = new FontFace(
          font.family,
          `url("${staticFile(`fonts/${font.file}`)}") format("woff2")`,
          { weight: font.weight, style: "normal" },
        );
        await face.load();
        document.fonts.add(face);
      }),
    ).then(() => undefined);
  }
  return loading;
};

/** Remotion 会等待字体加载完成后再截帧，避免首帧回退字体 */
export const useLithoFonts = (): boolean => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("加载光刻短片开源字体"));
  useEffect(() => {
    let alive = true;
    loadAllFonts()
      .then(() => {
        if (alive) setReady(true);
      })
      .catch((err) => {
        console.error("字体加载失败，使用系统回退字体", err);
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);
  return ready;
};
