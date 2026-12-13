"use client";

import { useEffect, useRef, useState } from "react";
import type { DragEvent } from "react";
import { useTranslations } from "next-intl";

import {
  ImagePlus,
  Images,
  Trash2,
  Star,
  UploadCloud,
} from "lucide-react";

export type SelectedPhoto = {
  id: string;
  file: File;
  preview: string;
};

type Props = {
  photos: SelectedPhoto[];
  onChange: (photos: SelectedPhoto[]) => void;
  disabled?: boolean;
};

export default function PhotoUploader({
  photos,
  onChange,
  disabled = false,
}: Props) {
  const t = useTranslations("Photos");

  const inputRef = useRef<HTMLInputElement>(null);

  const urlsRef = useRef(new Set<string>());

  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const urls = urlsRef.current;

    return () => {
      urls.forEach((url) => {
        URL.revokeObjectURL(url);
      });

      urls.clear();
    };
  }, []);

  function addFiles(files: FileList | File[]) {
    if (disabled) return;

    setError("");

    const incoming = Array.from(files);

    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    const selected: SelectedPhoto[] = [];

    let errorMessage = "";

    for (const file of incoming) {
      if (photos.length + selected.length >= 10) {
        errorMessage = t("limitError");
        break;
      }

      if (!allowed.includes(file.type)) {
        errorMessage = t("formatError");
        continue;
      }

      if (file.size > 5 * 1024 * 1024) {
        errorMessage = t("sizeError");
        continue;
      }

      const duplicate = [...photos, ...selected].some(
        (photo) =>
          photo.file.name === file.name &&
          photo.file.size === file.size &&
          photo.file.lastModified === file.lastModified
      );

      if (duplicate) continue;

      const preview = URL.createObjectURL(file);

      urlsRef.current.add(preview);

      selected.push({
        id: crypto.randomUUID(),
        file,
        preview,
      });
    }

    if (selected.length) {
      onChange([...photos, ...selected]);
    }

    setError(errorMessage);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function removePhoto(id: string) {
    if (disabled) return;

    const photo = photos.find(
      (item) => item.id === id
    );

    if (photo) {
      URL.revokeObjectURL(photo.preview);
      urlsRef.current.delete(photo.preview);
    }

    onChange(
      photos.filter((item) => item.id !== id)
    );

    setError("");
  }

  function makeCover(id: string) {
    if (disabled) return;

    const photo = photos.find(
      (item) => item.id === id
    );

    if (!photo) return;

    onChange([
      photo,
      ...photos.filter((item) => item.id !== id),
    ]);
  }

  function handleDrop(
    event: DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();
    setDragging(false);

    if (!disabled) {
      addFiles(event.dataTransfer.files);
    }
  }

  return (
    <section className="listing-card">

      <div className="listing-section-title">
        <Images size={24} />

        <h2>{t("title")}</h2>

        <span className="photo-counter">
          {photos.length} / 10
        </span>
      </div>

      <p className="listing-hint">
        {t("description")}
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        disabled={disabled}
        onChange={(event) => {
          if (event.target.files) {
            addFiles(event.target.files);
          }
        }}
      />

      <div className="photo-grid">

        {photos.map((photo, index) => (
          <div
            key={photo.id}
            className="photo-item"
          >

            <div className="photo-image">

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.preview}
                alt={`${t("photo")} ${index + 1}`}
              />

              {index === 0 && (
                <span className="photo-cover">
                  <Star size={13} />
                  {t("cover")}
                </span>
              )}

              <button
                type="button"
                className="photo-remove"
                aria-label={t("remove")}
                title={t("remove")}
                disabled={disabled}
                onClick={() =>
                  removePhoto(photo.id)
                }
              >
                <Trash2 size={17} />
              </button>

            </div>

            {index !== 0 && (
              <button
                type="button"
                className="photo-make-cover"
                disabled={disabled}
                onClick={() =>
                  makeCover(photo.id)
                }
              >
                <Star size={14} />
                {t("makeCover")}
              </button>
            )}

          </div>
        ))}

        {photos.length < 10 && (
          <div
            className={
              dragging
                ? "photo-dropzone dragging"
                : "photo-dropzone"
            }
            onDragOver={(event) => {
              event.preventDefault();

              if (!disabled) {
                setDragging(true);
              }
            }}
            onDragLeave={() =>
              setDragging(false)
            }
            onDrop={handleDrop}
          >

            <button
              type="button"
              className="photo-add"
              disabled={disabled}
              onClick={() =>
                inputRef.current?.click()
              }
            >
              {photos.length === 0 ? (
                <UploadCloud size={38} />
              ) : (
                <ImagePlus size={32} />
              )}

              <strong>{t("add")}</strong>

              <span>{t("drag")}</span>
            </button>

          </div>
        )}

      </div>

      {error && (
        <p
          className="photo-error"
          role="alert"
        >
          {error}
        </p>
      )}

      <p className="listing-hint">
        {t("formats")}
      </p>

    </section>
  );
}