import { useState } from "react";
import { ImageOff, Columns2, SlidersHorizontal, ChevronLeft, ChevronRight } from "lucide-react";
import { assetURL, imagePairs, type PromptEntry } from "../lib/core";
export function Image({
  src,
  alt,
  label,
}: {
  src: string;
  alt: string;
  label?: string;
}) {
  const [failed, setFailed] = useState("");
  return (
    <div className="image-frame">
      {src && failed !== src ? (
        <img
          src={assetURL(src)}
          alt={alt}
          width="640"
          height="480"
          loading="lazy"
          onError={() => setFailed(src)}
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
}: {
  entry: PromptEntry;
  pair?: { beforeImage: string; afterImage: string };
}) {
  const images = pair ?? entry;
  return (
    <div className="image-pair">
      <Image
        src={images.beforeImage}
        alt={`${entry.title} — original reference`}
        label="Before"
      />
      <Image
        src={images.afterImage}
        alt={`${entry.title} — style result`}
        label="After"
      />
    </div>
  );
}
export function BeforeAfter({ entry }: { entry: PromptEntry }) {
  const [slider, setSlider] = useState(false);
  const [value, setValue] = useState(50);
  const [index, setIndex] = useState(0);
  const pairs = imagePairs(entry);
  const current = Math.min(index, pairs.length - 1);
  const pair = pairs[current];
  return (
    <>
      <div className="comparison-visual">
        {slider ? (
          <div className="image-slider">
            <Image src={pair.beforeImage} alt={`${entry.title} before, example ${current + 1}`} />
            <div
              className="slider-after"
              style={{ clipPath: `inset(0 0 0 ${value}%)` }}
            >
              <Image src={pair.afterImage} alt={`${entry.title} after, example ${current + 1}`} />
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
        {pairs.length > 1 && (
          <div className="example-navigation">
            <button
              type="button"
              aria-label="Previous example"
              onClick={() => setIndex((current + pairs.length - 1) % pairs.length)}
            >
              <ChevronLeft size={20} />
            </button>
            <span aria-live="polite">Example {current + 1} of {pairs.length}</span>
            <button
              type="button"
              aria-label="Next example"
              onClick={() => setIndex((current + 1) % pairs.length)}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>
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
    </>
  );
}
