import { Icon } from '../../shared/icons.jsx';

const A4_W = 210;
const A4_H = 297;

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
    const w = Math.min(item.widthMm || 50, A4_W);
    const h = Math.min(item.heightMm || 50, A4_H);
    const isFullPage = w >= A4_W - 4 && h >= A4_H - 4;

    for (let i = 0; i < count; i += 1) {
      if (isFullPage) {
        if (i === 0 && placed.length === 0) {
          placed.push({
            key: `${item.id || 'cur'}-${i}`,
            previewUrl: item.previewUrl,
            x: 0,
            y: 0,
            w: A4_W,
            h: A4_H,
          });
        } else {
          overflowCount += 1;
        }
        continue;
      }

      const effectiveMargin = w > A4_W - margin * 2 ? 0 : margin;
      if (x + w + effectiveMargin > A4_W) {
        x = effectiveMargin;
        y += rowH + gap;
        rowH = 0;
      }
      if (y + h + effectiveMargin > A4_H) {
        overflowCount += 1;
        continue;
      }
      placed.push({
        key: `${item.id || 'cur'}-${i}`,
        previewUrl: item.previewUrl,
        x: Math.max(0, x),
        y: Math.max(0, y),
        w,
        h,
      });
      x += w + gap;
      rowH = Math.max(rowH, h);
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
              Full A4 page view · {placed.length} sticker(s) on sheet
              {overflowCount > 0 ? ` (+${overflowCount} on next A4 sheet)` : ''}
            </p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onClose} aria-label="Close">
            <Icon name="X" size={16} />
          </button>
        </div>

        <div className="a4-customer-scroll">
          <div className="a4-customer-sheet a4-responsive-sheet">
            {placed.map((p) => (
              <div
                key={p.key}
                className="a4-customer-item"
                style={{
                  left: `${(p.x / A4_W) * 100}%`,
                  top: `${(p.y / A4_H) * 100}%`,
                  width: `${(p.w / A4_W) * 100}%`,
                  height: `${(p.h / A4_H) * 100}%`,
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
