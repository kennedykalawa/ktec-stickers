import { Icon } from '../../shared/icons.jsx';

const A4_W = 210;
const A4_H = 297;
const PREVIEW_SCALE = 1.85;

function packForPreview(items) {
  const margin = 2;
  const gap = 1.5;
  let x = margin;
  let y = margin;
  let rowH = 0;
  const placed = [];
  let overflowCount = 0;

  items.forEach((item) => {
    const count = Math.min(item.quantity || 1, 40);
    for (let i = 0; i < count; i += 1) {
      if (x + item.widthMm + margin > A4_W) {
        x = margin;
        y += rowH + gap;
        rowH = 0;
      }
      if (y + item.heightMm + margin > A4_H) {
        overflowCount += 1;
        continue;
      }
      placed.push({
        key: `${item.id || 'cur'}-${i}`,
        previewUrl: item.previewUrl,
        x,
        y,
        w: item.widthMm,
        h: item.heightMm,
      });
      x += item.widthMm + gap;
      rowH = Math.max(rowH, item.heightMm);
    }
  });

  return { placed, overflowCount };
}

export function PrintPreviewModal({ items, onClose }) {
  const { placed, overflowCount } = packForPreview(items);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="A4 Print Preview"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="card modal-card print-preview-modal">
        <div className="modal-header">
          <div>
            <h3>A4 Print Sheet Preview (210×297 mm)</h3>
            <p className="mono section-hint">
              Dashed lines show die-cut boundaries · {placed.length} sticker(s) shown
              {overflowCount > 0 ? ` (+${overflowCount} on next A4 sheet)` : ''}
            </p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onClose} aria-label="Close">
            <Icon name="X" size={16} />
          </button>
        </div>

        <div className="a4-customer-scroll">
          <div
            className="a4-customer-sheet"
            style={{
              width: `${Math.round(A4_W * PREVIEW_SCALE)}px`,
              height: `${Math.round(A4_H * PREVIEW_SCALE)}px`,
            }}
          >
            {placed.map((p) => (
              <div
                key={p.key}
                className="a4-customer-item"
                style={{
                  left: `${p.x * PREVIEW_SCALE}px`,
                  top: `${p.y * PREVIEW_SCALE}px`,
                  width: `${p.w * PREVIEW_SCALE}px`,
                  height: `${p.h * PREVIEW_SCALE}px`,
                }}
              >
                <img src={p.previewUrl} alt="Sticker print preview" draggable={false} />
              </div>
            ))}
            <div className="preview-watermark mono" aria-hidden="true">
              KTEC STICKERS PRINT PREVIEW
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
