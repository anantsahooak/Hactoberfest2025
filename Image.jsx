import React, { useState, useRef } from "react";

export default function ImageValidator() {
  const [previews, setPreviews] = useState([]);
  const [errors, setErrors] = useState([]);
  const inputRef = useRef(null);

  const accept = ["image/jpeg", "image/png", "image/webp"];
  const maxFileSize = 2 * 1024 * 1024;
  const minWidth = 400;
  const minHeight = 300;
  const maxWidth = 4000;
  const maxHeight = 4000;
  const requiredAspectRatio = 16 / 9;

  async function handleFiles(fileList) {
    const files = Array.from(fileList);
    const newPreviews = [];
    const newErrors = [];
    for (const file of files) {
      if (!accept.includes(file.type)) {
        newErrors.push(`${file.name}: unsupported file type`);
        continue;
      }
      if (file.size > maxFileSize) {
        newErrors.push(`${file.name}: file too large`);
        continue;
      }
      try {
        const { width, height } = await getImageDimensions(file);
        if (width < minWidth || height < minHeight) {
          newErrors.push(`${file.name}: image too small`);
          continue;
        }
        if (width > maxWidth || height > maxHeight) {
          newErrors.push(`${file.name}: image too large`);
          continue;
        }
        const ratio = width / height;
        if (Math.abs(ratio - requiredAspectRatio) > 0.02) {
          newErrors.push(`${file.name}: aspect ratio mismatch`);
          continue;
        }
        const url = URL.createObjectURL(file);
        newPreviews.push({ url, name: file.name, size: file.size, width, height, file });
      } catch {
        newErrors.push(`${file.name}: cannot read image`);
      }
    }
    setPreviews((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.url));
      return newPreviews;
    });
    setErrors(newErrors);
  }

  function getImageDimensions(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        const width = img.width;
        const height = img.height;
        URL.revokeObjectURL(url);
        resolve({ width, height });
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject();
      };
      img.src = url;
    });
  }

  function onInputChange(e) {
    handleFiles(e.target.files);
  }

  function onDrop(e) {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  }

  function onDragOver(e) {
    e.preventDefault();
  }

  function clearAll() {
    previews.forEach((p) => URL.revokeObjectURL(p.url));
    setPreviews([]);
    setErrors([]);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div style={styles.container}>
      <h2>Image Upload & Validation</h2>
      <div
        style={styles.dropzone}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onClick={() => inputRef.current && inputRef.current.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept.join(",")}
          multiple={false}
          onChange={onInputChange}
          style={{ display: "none" }}
        />
        <div style={styles.dropText}>Drag & drop or click to select</div>
      </div>
      {errors.length > 0 && (
        <div style={styles.errorBox}>
          <ul>{errors.map((err, i) => <li key={i}>{err}</li>)}</ul>
        </div>
      )}
      {previews.length > 0 && (
        <div style={styles.previewArea}>
          {previews.map((p, idx) => (
            <div key={idx} style={styles.previewCard}>
              <img src={p.url} alt={p.name} style={styles.previewImage} />
              <div style={styles.previewMeta}>
                <div>{p.name}</div>
                <div>{(p.size / 1024).toFixed(0)} KB • {p.width}×{p.height}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div style={styles.buttons}>
        <button type="button" onClick={() => inputRef.current && inputRef.current.click()} style={styles.btn}>Choose</button>
        <button type="button" onClick={clearAll} style={{ ...styles.btn, ...styles.secondary }}>Clear</button>
      </div>
    </div>
  );
}

const styles = {
  container: { maxWidth: 720, margin: "20px auto", fontFamily: "system-ui, sans-serif" },
  dropzone: { border: "2px dashed #ccc", borderRadius: 8, padding: 20, textAlign: "center", cursor: "pointer" },
  dropText: { fontSize: 15 },
  errorBox: { marginTop: 10, background: "#fee2e2", color: "#b91c1c", padding: 10, borderRadius: 6 },
  previewArea: { display: "flex", gap: 12, marginTop: 12, flexWrap: "wrap" },
  previewCard: { width: 160, border: "1px solid #e6e6e6", borderRadius: 8, overflow: "hidden" },
  previewImage: { width: "100%", height: 100, objectFit: "cover" },
  previewMeta: { padding: 8, fontSize: 13 },
  buttons: { marginTop: 12, display: "flex", gap: 8 },
  btn: { padding: "8px 12px", borderRadius: 6, border: "none", cursor: "pointer", background: "#0369a1", color: "white" },
  secondary: { background: "#94a3b8" },
};
