import { useState } from "react";
import {
  ImageOff,
  Columns2,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { assetURL, imagePairs, type PromptEntry } from "../lib/core";
export function Image({
  src,
  alt,
  label,
  thumbnail,
}: {
  src: string;
  alt: string;
  label?: string;
  thumbnail?: boolean;
}) {
  const preview =
    thumbnail && src.startsWith("/images/prompts/")
      ? assetURL(src) + ".preview.webp"
      : undefined;
  const [failed, setFailed] = useState("");
  return (
    <div className="image-frame">
      {src && failed !== src ? (
        <img
          src={assetURL(src)}
          srcSet={preview && failed !== preview ? preview : undefined}
          decoding="async"
          alt={alt}
          width="640"
          height="480"
          loading="lazy"
          onError={() =>
            setFailed(preview && failed !== preview ? preview : src)
          }
        />
      ) : (
        <div className="image-fallback">
          <ImageOff size={24} />
          <span>
            {label === "After"
              ? "Incomplete · add a result"
              : "No reference image"}
          </span>
        </div>
      )}
      {label && <span className="image-label">{label}</span>}
    </div>
  );
}
export function ImagePair({
  entry,
  pair,
  thumbnail,
}: {
  entry: PromptEntry;
  thumbnail?: boolean;
  pair?: { beforeImage: string; afterImage: string };
}) {
  const images = pair ?? entry;
  return (
    <div className="image-pair">
      <Image
        src={images.beforeImage}
        alt={`${entry.title} — original reference`}
        label="Before"
        thumbnail={thumbnail}
      />
      <Image
        src={images.afterImage}
        alt={`${entry.title} — style result`}
        label="After"
        thumbnail={thumbnail}
      />
    </div>
  );
}
export function BeforeAfter({
  entry,
  example,
  onExampleChange,
}: {
  entry: PromptEntry;
  example?: number;
  onExampleChange?: (index: number) => void;
}) {
  const [slider, setSlider] = useState(false);
  const [value, setValue] = useState(50);
  const [index, setIndex] = useState(0);
  const selectExample = onExampleChange ?? setIndex;
  const pairs = imagePairs(entry);
  const current = Math.min(example ?? index, pairs.length - 1);
  const pair = pairs[current];
  return (
    <>
      <div className="comparison-visual">
        {slider ? (
          <div className="image-slider">
            <Image
              src={pair.beforeImage}
              alt={`${entry.title} before, example ${current + 1}`}
            />
            <div
              className="slider-after"
              style={{ clipPath: `inset(0 0 0 ${value}%)` }}
            >
              <Image
                src={pair.afterImage}
                alt={`${entry.title} after, example ${current + 1}`}
              />
            </div>
            <span className="image-label">Before</span>
            <span className="image-label right">After</span>
            <div className="slider-line" style={{ left: `${value}%` }}>
              <Columns2 size={20} />
            </div>
            <input
              aria-label="Before and after reveal"
              type="range"
              min="0"
              max="100"
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
            />
          </div>
        ) : (
          <ImagePair entry={entry} pair={pair} />
        )}
      </div>
      <div className="viewer-toolbar">
        <div className="segmented comparison-toggle">
          <button aria-pressed={!slider} onClick={() => setSlider(false)}>
            <Columns2 size={15} />
            Side by side
          </button>
          <button aria-pressed={slider} onClick={() => setSlider(true)}>
            <SlidersHorizontal size={15} />
            Comparison slider
          </button>
        </div>
        {pairs.length > 1 && (
          <div className="example-navigation">
            <button
              type="button"
              aria-label="Previous example"
              onClick={() =>
                selectExample((current + pairs.length - 1) % pairs.length)
              }
            >
              <ChevronLeft size={20} />
            </button>
            <span aria-live="polite">
              Example {current + 1} of {pairs.length}
            </span>
            <button
              type="button"
              aria-label="Next example"
              onClick={() => selectExample((current + 1) % pairs.length)}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
