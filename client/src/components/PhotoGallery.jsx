import { useEffect, useRef, useState } from "react";

export default function PhotoGallery({ images, title, isSaved, onToggleSave, onShare, actionStatus }) {
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (viewerOpen && !dialog.open) {
      document.body.style.overflow = "hidden";
      dialog.showModal();
    } else if (!viewerOpen && dialog.open) {
      dialog.close();
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [viewerOpen]);

  useEffect(() => {
    if (!viewerOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setViewerIndex((prev) => (prev - 1 + images.length) % images.length);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setViewerIndex((prev) => (prev + 1) % images.length);
      } else if (event.key === "Escape") {
        event.preventDefault();
        setViewerOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [viewerOpen, images.length]);

  const openViewer = (index) => {
    setGalleryIndex(index);
    setViewerIndex(index);
    setViewerOpen(true);
  };

  const moveViewer = (delta) => {
    setViewerIndex((prev) => (prev + delta + images.length) % images.length);
  };

  return (
    <div className="listing-gallery-column">
      <div className="listing-gallery-actions">
        <button className="listing-gallery-action" type="button" onClick={onShare}>
          <i className="fa-solid fa-arrow-up-from-bracket" aria-hidden="true" />
          <span>Share</span>
        </button>
        <button
          className="listing-gallery-action"
          type="button"
          aria-pressed={isSaved}
          onClick={onToggleSave}
        >
          <i className={`fa-${isSaved ? "solid" : "regular"} fa-heart`} aria-hidden="true" />
          <span>{isSaved ? "Saved" : "Save"}</span>
        </button>
        <span className="visually-hidden" aria-live="polite">{actionStatus}</span>
      </div>

      <section
        className="listing-gallery"
        data-image-count={images.length}
        aria-label={`Photo gallery for ${title}`}
      >
        <div className="listing-gallery-track" role="region" aria-roledescription="carousel" aria-label="Listing photos">
          {images.map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              className="listing-gallery-tile"
              type="button"
              aria-label={`Open photo ${index + 1} of ${images.length}`}
              onClick={() => openViewer(index)}
            >
              <img
                src={image.url}
                alt={`${title}, photo ${index + 1}`}
                loading={index < 2 ? "eager" : "lazy"}
                decoding="async"
                draggable="false"
                sizes="(max-width: 768px) 100vw, (max-width: 1100px) 50vw, 700px"
              />
            </button>
          ))}
        </div>

        {images.length > 1 && (
          <>
            <span className="listing-gallery-counter" aria-live="polite" aria-atomic="true">
              {galleryIndex + 1} / {images.length}
            </span>
            <button className="listing-gallery-show-all" type="button" onClick={() => openViewer(0)}>
              <i className="fa-solid fa-table-cells-large" aria-hidden="true" />
              <span>Show all photos</span>
            </button>
          </>
        )}
      </section>

      <dialog
        ref={dialogRef}
        className="photo-viewer"
        aria-label="Photo viewer"
        onCancel={(event) => {
          event.preventDefault();
          setViewerOpen(false);
        }}
        onClose={() => {
          setGalleryIndex(viewerIndex);
          setViewerOpen(false);
        }}
      >
        <div className="photo-viewer-toolbar">
          <button
            className="photo-viewer-close"
            type="button"
            aria-label="Close photo viewer"
            onClick={() => setViewerOpen(false)}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
          <p className="photo-viewer-counter" aria-live="polite" aria-atomic="true">
            {viewerIndex + 1} / {images.length}
          </p>
          <span className="photo-viewer-toolbar-spacer" aria-hidden="true" />
        </div>

        <div className="photo-viewer-stage">
          <div
            className="photo-viewer-track"
            role="region"
            aria-roledescription="carousel"
            aria-label="Full-screen listing photos"
            style={{ transform: `translate3d(-${viewerIndex * 100}%, 0, 0)` }}
          >
            {images.map((image, index) => (
              <figure key={`viewer-${image.url}-${index}`} className="photo-viewer-slide" aria-hidden={index !== viewerIndex}>
                <img
                  src={image.url}
                  alt={`${title}, photo ${index + 1} of ${images.length}`}
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                  draggable="false"
                />
              </figure>
            ))}
          </div>
        </div>

        {images.length > 1 && (
          <>
            <button
              className="photo-viewer-arrow photo-viewer-previous"
              type="button"
              aria-label="Previous photo"
              onClick={() => moveViewer(-1)}
            >
              <i className="fa-solid fa-chevron-left" aria-hidden="true" />
            </button>
            <button
              className="photo-viewer-arrow photo-viewer-next"
              type="button"
              aria-label="Next photo"
              onClick={() => moveViewer(1)}
            >
              <i className="fa-solid fa-chevron-right" aria-hidden="true" />
            </button>
          </>
        )}
      </dialog>
    </div>
  );
}
