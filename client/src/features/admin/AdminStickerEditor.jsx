import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { renderStickerToCanvas, getCanvasDimensions } from '../studio/StickerCanvas.jsx';

export function AdminStickerEditor({ sticker, onClose, onSaved }) {
  const [matchImageAspect, setMatchImageAspect] = useState(true);
  const [design, setDesign] = useState(
    () =>
      sticker.canvasJson || {
        shape: 'square',
        bgType: 'transparent',
        bgColor: '#ffffff',
        bgColor2: '#e2e8f0',
        borderWidth: 0,
        borderColor: '#ffffff',
        imageScale: 1,
        imageRotation: 0,
        imageOffsetX: 0,
        imageOffsetY: 0,
        flipX: false,
        flipY: false,
        brightness: 100,
        contrast: 100,
        grayscale: false,
        text: '',
        fontFamily: "'DM Sans', sans-serif",
        fontSize: 32,
        textColor: '#ffffff',
        textOutlineWidth: 3,
        textOutlineColor: '#0f172a',
        textOffsetX: 0,
        textOffsetY: 0,
        textRotation: 0,
      },
  );
  const [baseImg, setBaseImg] = useState(null);
  const [bgImg, setBgImg] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canvasRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setBaseImg(img);
    img.src = sticker.imageUrl;
  }, [sticker.imageUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const tier = { widthMm: sticker.widthMm, heightMm: sticker.heightMm };
    const { width, height } = getCanvasDimensions(tier, baseImg, matchImageAspect, 260);
    canvas.width = width;
    canvas.height = height;
    renderStickerToCanvas(canvas, design, baseImg, 1, bgImg);
  }, [design, baseImg, bgImg, sticker, matchImageAspect]);

  function updateDesign(patch) {
    setDesign((prev) => ({ ...prev, ...patch }));
  }

  function handleUploadReplace(e, isBackground = false) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        if (isBackground) {
          setBgImg(img);
          updateDesign({ bgType: 'image' });
        } else {
          setBaseImg(img);
          updateDesign({ imageScale: 1, imageOffsetX: 0, imageOffsetY: 0, imageRotation: 0 });
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      const target = document.createElement('canvas');
      const pxPerMm = 300 / 25.4;
      const tier = { widthMm: sticker.widthMm, heightMm: sticker.heightMm };
      const previewDims = getCanvasDimensions(tier, baseImg, matchImageAspect, 260);
      const maxExportPx = Math.round(Math.max(sticker.widthMm, sticker.heightMm) * pxPerMm);
      const exportDims = getCanvasDimensions(tier, baseImg, matchImageAspect, maxExportPx);
      target.width = exportDims.width;
      target.height = exportDims.height;
      const scale = exportDims.height / previewDims.height;
      renderStickerToCanvas(target, design, baseImg, scale, bgImg);

      const blob = await new Promise((resolve) => target.toBlob(resolve, 'image/png'));
      const formData = new FormData();
      formData.append('image', blob, `${sticker.shortCode}-edited.png`);
      formData.append('canvasJson', JSON.stringify(design));

      const data = await apiRequest(`/api/stickers/${encodeURIComponent(sticker.shortCode)}`, {
        method: 'PUT',
        body: formData,
      });
      onSaved(data.sticker);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit Sticker">
      <div className="card modal-card admin-editor-modal">
        <div className="modal-header">
          <h3>Admin Sticker Editor · {sticker.shortCode}</h3>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            <Icon name="X" size={16} />
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <div className="admin-editor-preview">
          <canvas ref={canvasRef} />
        </div>

        <div className="chip-row">
          <label className="btn btn-secondary upload-btn">
            <Icon name="Upload" size={14} />
            <span>Replace Image</span>
            <input type="file" accept="image/*" hidden onChange={(e) => handleUploadReplace(e, false)} />
          </label>
          <label className="btn btn-secondary upload-btn">
            <Icon name="ImagePlus" size={14} />
            <span>Add Background</span>
            <input type="file" accept="image/*" hidden onChange={(e) => handleUploadReplace(e, true)} />
          </label>
          <button
            type="button"
            className={`chip ${design.flipX ? 'chip-active' : ''}`}
            onClick={() => updateDesign({ flipX: !design.flipX })}
          >
            Flip H
          </button>
          <button
            type="button"
            className={`chip ${design.flipY ? 'chip-active' : ''}`}
            onClick={() => updateDesign({ flipY: !design.flipY })}
          >
            Flip V
          </button>
          <button
            type="button"
            className={`chip ${design.grayscale ? 'chip-active' : ''}`}
            onClick={() => updateDesign({ grayscale: !design.grayscale })}
          >
            B&amp;W
          </button>
          <button
            type="button"
            className={`chip ${matchImageAspect ? 'chip-active' : ''}`}
            onClick={() => setMatchImageAspect((prev) => !prev)}
          >
            Match Image Size
          </button>
        </div>

        <div className="control-row">
          <div className="control-group">
            <label className="control-label">Shape</label>
            <div className="chip-row">
              {['rounded', 'circle', 'square'].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`chip ${design.shape === s ? 'chip-active' : ''}`}
                  onClick={() => updateDesign({ shape: s })}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="control-group">
            <label className="control-label">Background</label>
            <div className="chip-row">
              {['transparent', 'solid', 'gradient'].map((bg) => (
                <button
                  key={bg}
                  type="button"
                  className={`chip ${design.bgType === bg ? 'chip-active' : ''}`}
                  onClick={() => updateDesign({ bgType: bg })}
                >
                  {bg}
                </button>
              ))}
              {design.bgType !== 'transparent' && (
                <input
                  type="color"
                  value={design.bgColor || '#ffffff'}
                  onChange={(e) => updateDesign({ bgColor: e.target.value })}
                />
              )}
              {design.bgType === 'gradient' && (
                <input
                  type="color"
                  value={design.bgColor2 || '#e2e8f0'}
                  onChange={(e) => updateDesign({ bgColor2: e.target.value })}
                />
              )}
            </div>
          </div>
        </div>

        <div className="control-row">
          <div className="control-group">
            <label className="control-label">Text Overlay</label>
            <textarea
              rows={2}
              className="input-field"
              value={design.text || ''}
              onChange={(e) => updateDesign({ text: e.target.value })}
            />
          </div>
          <div className="control-group">
            <label className="control-label">Text Font &amp; Colors</label>
            <div className="chip-row">
              <select
                className="input-field"
                value={design.fontFamily || "'DM Sans', sans-serif"}
                onChange={(e) => updateDesign({ fontFamily: e.target.value })}
              >
                <option value="'DM Sans', sans-serif">DM Sans</option>
                <option value="'DM Mono', monospace">DM Mono</option>
                <option value="Georgia, serif">Serif</option>
              </select>
              <input
                type="color"
                title="Text color"
                value={design.textColor || '#ffffff'}
                onChange={(e) => updateDesign({ textColor: e.target.value })}
              />
              <input
                type="color"
                title="Border color"
                value={design.borderColor || '#ffffff'}
                onChange={(e) => updateDesign({ borderColor: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="control-row">
          <div className="control-group">
            <label className="control-label">Zoom ({Math.round((design.imageScale || 1) * 100)}%)</label>
            <input
              type="range"
              min="0.4"
              max="2.5"
              step="0.05"
              value={design.imageScale || 1}
              onChange={(e) => updateDesign({ imageScale: Number(e.target.value) })}
            />
          </div>
          <div className="control-group">
            <label className="control-label">Rotate ({design.imageRotation || 0}°)</label>
            <input
              type="range"
              min="-180"
              max="180"
              value={design.imageRotation || 0}
              onChange={(e) => updateDesign({ imageRotation: Number(e.target.value) })}
            />
          </div>
          <div className="control-group">
            <label className="control-label">Border ({design.borderWidth || 0}px)</label>
            <input
              type="range"
              min="0"
              max="18"
              value={design.borderWidth || 0}
              onChange={(e) => updateDesign({ borderWidth: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="control-row">
          <div className="control-group">
            <label className="control-label">Brightness ({design.brightness ?? 100}%)</label>
            <input
              type="range"
              min="50"
              max="150"
              value={design.brightness ?? 100}
              onChange={(e) => updateDesign({ brightness: Number(e.target.value) })}
            />
          </div>
          <div className="control-group">
            <label className="control-label">Contrast ({design.contrast ?? 100}%)</label>
            <input
              type="range"
              min="50"
              max="150"
              value={design.contrast ?? 100}
              onChange={(e) => updateDesign({ contrast: Number(e.target.value) })}
            />
          </div>
          <div className="control-group">
            <label className="control-label">Text Size ({design.fontSize || 32}px)</label>
            <input
              type="range"
              min="14"
              max="72"
              value={design.fontSize || 32}
              onChange={(e) => updateDesign({ fontSize: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSave}>
            <Icon name="Save" size={16} />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
