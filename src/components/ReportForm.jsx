import React, { useState, useRef, useCallback } from "react";

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      const [, base64] = result.split(",");
      resolve({ dataUrl: result, base64 });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ReportForm({ onClose, onSubmit, submitting, error }) {
  const [text, setText] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [mimeType, setMimeType] = useState("image/jpeg");
  const [coords, setCoords] = useState(null);
  const [locStatus, setLocStatus] = useState("idle");
  const fileInputRef = useRef(null);

  const handleFile = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMimeType(file.type || "image/jpeg");
    const { dataUrl, base64 } = await fileToBase64(file);
    setImageDataUrl(dataUrl);
    setImageBase64(base64);
  }, []);

  const handleLocate = useCallback(() => {
    if (!navigator.geolocation) {
      setLocStatus("error");
      return;
    }
    setLocStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocStatus("done");
      },
      () => setLocStatus("error"),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  const canSubmit = text.trim().length > 3 && coords && !submitting;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      text: text.trim(),
      imageBase64,
      mimeType,
      imageDataUrl,
      lat: coords.lat,
      lng: coords.lng,
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-header">
          <h2>Report something</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="report-form">
          <label className="field-label" htmlFor="text">
            What's happening
          </label>
          <textarea
            id="text"
            placeholder="e.g. No water since this morning on our street"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            autoFocus
          />

          <label className="field-label">Photo (optional)</label>
          <div className="dropzone" onClick={() => fileInputRef.current?.click()}>
            {imageDataUrl ? (
              <img src={imageDataUrl} alt="Attached" />
            ) : (
              <div className="dropzone-placeholder">
                <span className="dropzone-icon">📷</span>
                <span>Tap to add a photo</span>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFile}
              hidden
            />
          </div>

          <label className="field-label">Location</label>
          <button type="button" className="btn-secondary locate-btn" onClick={handleLocate}>
            {locStatus === "loading"
              ? "Locating…"
              : locStatus === "done"
              ? `📍 ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`
              : "📍 Use my current location"}
          </button>
          {locStatus === "error" && (
            <p className="field-error">
              Couldn't get your location. Check browser permissions and try again.
            </p>
          )}

          {error && <p className="field-error">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={!canSubmit}>
              {submitting ? "Analyzing…" : "Submit report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
