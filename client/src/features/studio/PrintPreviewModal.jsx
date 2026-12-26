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
