import React, { useMemo } from "react";
import type { CountryColors, StyleSpec, Word } from "../types";
import { FONT, shade } from "./ctx";
import { resolveColor } from "../lib/colors";
import { fontStack } from "../lib/style";
import { inkOn } from "../lib/ui";

interface Chunk {
  words: Word[];
  start: number;
  end: number;
}

/** Group narration words into 2–4 word lower-third chunks (break on punctuation / pauses). */
export const chunkWords = (words: Word[], maxWords = 3): Chunk[] => {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) out.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    // dialogue lines (style "line") never share a chunk with narration
    if (cur.length && (prev.scene !== w.scene || w.start - prev.end > 0.35 || (prev.style ?? "") !== (w.style ?? "") || prev.speaker !== w.speaker)) flush();
    cur.push(w);
    const punct = /[.,!?;:—–]$/.test(w.word);
    if (cur.length >= maxWords || (punct && cur.length >= 2) || /[.!?]$/.test(w.word)) flush();
  });
  flush();
  // merge single-word orphans into previous chunk when close
  const merged: Chunk[] = [];
  for (const c of out) {
    const last = merged[merged.length - 1];
    if (c.words.length === 1 && last && last.words.length < 4 && c.start - last.end < 0.2 && last.words[0].scene === c.words[0].scene && (last.words[0].style ?? "") === (c.words[0].style ?? "")) {
      last.words.push(...c.words);
      last.end = c.end;
    } else merged.push({ ...c, words: [...c.words] });
  }
  return merged;
};

export const Subtitles: React.FC<{ words: Word[]; t: number; W: number; H: number; yPct?: number; maxWords?: number; style?: StyleSpec; colors?: CountryColors }> = ({
  words,
  t,
  W,
  H,
  yPct = 76,
  maxWords = 3,
  style,
  colors,
}) => {
  const chunks = useMemo(() => chunkWords(words, maxWords), [words, maxWords]);
  const idx = chunks.findIndex((c, i) => t >= c.start - 0.05 && t < (chunks[i + 1] ? Math.min(chunks[i + 1].start - 0.05, c.end + 0.6) : c.end + 0.6));
  if (idx < 0) return null;
  const c = chunks[idx];
  const age = t - c.start;
  // smooth rise + fade-in per chunk (no bounce)
  // the entrance starts 0.1 s before the first word so it is fully readable when the word is spoken
  const ea = age + 0.1;
  const e = ea <= 0 ? 0 : ea >= 0.18 ? 1 : 1 - Math.pow(2, (-10 * ea) / 0.18);
  const ty = (1 - e) * 26;
  // shrink long chunks so 2–4 words stay on one line (Montserrat 900 ≈ 0.78em per uppercase glyph + chip padding)
  const chars = c.words.reduce((n, w) => n + w.word.length, 0) + (c.words.length - 1);
  const fontSize = Math.max(52, Math.min(76, (W - 200) / (chars * 0.82 + 0.8)));
  // character dialogue: italic, quoted, speaker-tinted, sentence case
  const line = c.words[0].style === "line";
  const who = c.words[0].speaker_country ?? c.words[0].speaker;
  const spk = line && colors && who ? resolveColor(who, colors).fill : null;
  const lineColor = spk ? shade(spk, 0.55) : "#FFF3B0";
  const family = style ? fontStack(style.fonts.body) : FONT;
  const upper = !line && (style?.subtitle_case ?? "upper") === "upper";
  const accent = style?.accent ?? "#FFE600";
  const ink = inkOn(accent);
  // karaoke: the word being spoken right now sits on an accent chip
  let cur = -1;
  c.words.forEach((w, i) => {
    if (t >= w.start - 0.03) cur = i;
  });
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: (yPct / 100) * H,
        transform: `translateY(-50%) translateY(${ty}px)`,
        opacity: e,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "6px 4px",
        width: W - 120,
      }}
    >
      {c.words.map((w, i) => {
        const active = i <= cur;
        const now = i === cur && !line;
        const first = i === 0 && line;
        const last = i === c.words.length - 1 && line;
        const wAge = t - w.start;
        const chipS = now ? (wAge < 0.1 ? 0.9 + (Math.max(0, wAge) / 0.1) * 0.1 : 1) : 1;
        return (
          <span
            key={i}
            style={{
              position: "relative",
              display: "inline-block",
              padding: `${fontSize * 0.06}px ${fontSize * 0.2}px ${fontSize * 0.02}px`,
              borderRadius: fontSize * 0.2,
              background: now ? accent : "transparent",
              boxShadow: now ? `0 10px 26px rgba(0,0,0,0.45), 0 0 30px ${accent}55` : "none",
              transform: `scale(${chipS}) rotate(${now ? -1.5 : 0}deg)`,
              fontFamily: family,
              fontWeight: 900,
              fontSize: line ? fontSize * 1.05 : fontSize,
              fontStyle: line ? "italic" : "normal",
              lineHeight: 1.12,
              letterSpacing: upper ? "0.01em" : "0",
              textTransform: upper ? "uppercase" : "none",
              color: line ? (active ? lineColor : "rgba(255,243,176,0.5)") : now ? ink : active ? "#FFFFFF" : "rgba(255,255,255,0.5)",
              textShadow: now ? "none" : "0 2px 3px rgba(0,0,0,0.7), 0 6px 22px rgba(0,0,0,0.7)",
              WebkitTextStroke: now ? "0px transparent" : "2px rgba(0,0,0,0.75)",
              paintOrder: "stroke fill",
            }}
          >
            {first ? "“" : ""}
            {line ? w.word.replace(/^["“]|["”]$/g, "") : w.word.replace(/[,;:]$/, "")}
            {last ? "”" : ""}
          </span>
        );
      })}
    </div>
  );
};
