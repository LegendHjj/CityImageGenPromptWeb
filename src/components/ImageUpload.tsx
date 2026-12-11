import { useEffect, useState } from "react";
import { Upload, X } from "lucide-react";
import { Image } from "./Images";
export function ImageUpload({
  label,
  blob,
  path,
  onChange,
}: {
  label: string;
  blob?: Blob;
  path: string;
  onChange: (blob: Blob | undefined) => void;
}) {
  const [url, setURL] = useState("");
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  useEffect(() => {
    if (!blob) {
      setURL("");
      return;
    }
    const value = URL.createObjectURL(blob);
    setURL(value);
    return () => URL.revokeObjectURL(value);
  }, [blob]);
  const accept = async (file?: File) => {
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("This image is over 20 MB. Please resize it before uploading.");
      return;
    }
    try {
      const image = await createImageBitmap(file);
      image.close();
      onChange(file);
      if (file.size > 8 * 1024 * 1024)
        setError(
          "Large image: consider resizing before publishing. Your original is preserved.",
        );
    } catch {
      setError("This file could not be decoded as an image. Try another file.");
    }
  };
  return (
    <div
      className={`upload-field ${drag ? "dragging" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        void accept(e.dataTransfer.files[0]);
      }}
    >
      <div className="section-top">
        <h3>{label} image</h3>
        {(blob || path) && (
          <button
            type="button"
            className="icon-button"
            aria-label={`Remove ${label.toLowerCase()} image`}
            onClick={() => onChange(undefined)}
          >
            <X size={15} />
          </button>
        )}
      </div>
      {(url || path) && (
        <Image src={url || path} alt={`${label} upload preview`} />
      )}
      <label className="drop-zone">
        <Upload size={20} />
        <span>
          {blob || path ? "Replace image" : "Drop an image, or browse"}
        </span>
        <small>JPEG, PNG or WebP · up to 20 MB</small>
        <input
          aria-label={`${label} image`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            void accept(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
