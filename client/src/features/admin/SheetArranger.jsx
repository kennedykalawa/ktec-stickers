import { useRef, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const SCREEN_PX_PER_MM = 2.3;
const PRINT_300DPI_PX_PER_MM = 300 / 25.4;

/**
 * Shelf-packs stickers tightly onto A4 pages (210x297 mm) with minimal whitespace.
 * Splits items across multiple `pageIndex` values when `maxPerPage` or A4 height is reached.
 */
export function autoPackItems(items, marginMm = 2, gapMm = 1.5, maxPerPage = 0) {
  let cursorX = marginMm;
  let cursorY = marginMm;
  let rowHeight = 0;
  let countOnPage = 0;
  let pageIndex = 0;

  return items.map((item) => {
    const w = item.rotationDeg % 180 === 0 ? item.widthMm : item.heightMm;
    const h = item.rotationDeg % 180 === 0 ? item.heightMm : item.widthMm;

    if (maxPerPage > 0 && countOnPage >= maxPerPage) {
      pageIndex += 1;
      countOnPage = 0;
      cursorX = marginMm;
      cursorY = marginMm;
      rowHeight = 0;
    }

    if (cursorX + w + marginMm > A4_WIDTH_MM) {
      cursorX = marginMm;
      cursorY += rowHeight + gapMm;
      rowHeight = 0;
    }

    if (cursorY + h + marginMm > A4_HEIGHT_MM) {
      pageIndex += 1;
      countOnPage = 0;
      cursorX = marginMm;
      cursorY = marginMm;
      rowHeight = 0;
    }

    const placed = { ...item, xMm: cursorX, yMm: cursorY, pageIndex };
    cursorX += w + gapMm;
    rowHeight = Math.max(rowHeight, h);
    countOnPage += 1;
    return placed;
  });
}

export function SheetArranger({ items, onUpdateItems, onPrinted }) {
  const [title, setTitle] = useState(() => `Batch ${new Date().toLocaleDateString('en-KE')}`);
  const [selectedUid, setSelectedUid] = useState(null);
  const [maxPerPage, setMaxPerPage] = useState(0);
  const [activePage, setActivePage] = useState(0);
  const [showRealPreview, setShowRealPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSheet, setSavedSheet] = useState(null);
  const [message, setMessage] = useState('');
  const dragRef = useRef(null);

  const stageW = Math.round(A4_WIDTH_MM * SCREEN_PX_PER_MM);
  const stageH = Math.round(A4_HEIGHT_MM * SCREEN_PX_PER_MM);

  const totalPages = Math.max(
    1,
    items.reduce((max, it) => Math.max(max, (it.pageIndex || 0) + 1), 1),
  );
  const safePage = Math.min(activePage, totalPages - 1);
  const pageItems = items.filter((it) => (it.pageIndex || 0) === safePage);

  function handlePointerDown(e, item) {
    e.stopPropagation();
    setSelectedUid(item.uid);
    dragRef.current = {
      uid: item.uid,
      startX: e.clientX,
      startY: e.clientY,
      origXMm: item.xMm,
      origYMm: item.yMm,
    };
  }

  function handlePointerMove(e) {
    if (!dragRef.current) return;
    const { uid, startX, startY, origXMm, origYMm } = dragRef.current;
    const dxMm = (e.clientX - startX) / SCREEN_PX_PER_MM;
    const dyMm = (e.clientY - startY) / SCREEN_PX_PER_MM;

    onUpdateItems(
      items.map((it) =>
        it.uid === uid
          ? {
              ...it,
              xMm: Math.max(0, Math.min(A4_WIDTH_MM - it.widthMm, Math.round(origXMm + dxMm))),
              yMm: Math.max(0, Math.min(A4_HEIGHT_MM - it.heightMm, Math.round(origYMm + dyMm))),
            }
          : it,
      ),
    );
  }

  function handlePointerUp() {
    dragRef.current = null;
  }

  function handleRotate(uid) {
    onUpdateItems(
      items.map((it) =>
        it.uid === uid ? { ...it, rotationDeg: (it.rotationDeg + 90) % 360 } : it,
      ),
    );
  }

  function handleDuplicate(item) {
    const copy = {
      ...item,
      uid: `${item.shortCode}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      xMm: Math.min(A4_WIDTH_MM - item.widthMm, item.xMm + 4),
      yMm: Math.min(A4_HEIGHT_MM - item.heightMm, item.yMm + 4),
      pageIndex: safePage,
    };
    onUpdateItems([...items, copy]);
    setSelectedUid(copy.uid);
  }

  function handleResizeSelected(field, value) {
    const num = Math.max(10, Math.min(297, Number(value) || 10));
    onUpdateItems(
      items.map((it) => (it.uid === selectedUid ? { ...it, [field]: num } : it)),
    );
  }

  const selectedItem = items.find((it) => it.uid === selectedUid) || null;

  function handleRemove(uid) {
    onUpdateItems(items.filter((it) => it.uid !== uid));
    if (selectedUid === uid) setSelectedUid(null);
  }

  function handleAutoPack(customLimit = maxPerPage) {
    onUpdateItems(autoPackItems(items, 2, 1.5, Number(customLimit) || 0));
    setActivePage(0);
    setMessage(
      customLimit > 0
        ? `Packed tightly with max ${customLimit} sticker(s) per A4 page.`
        : 'Auto-packed tightly on A4 with minimal white space.',
    );
  }

  function handleFillPageWithSelected() {
    const template = selectedItem || items[0];
    if (!template) return;
    const cols = Math.max(1, Math.floor((A4_WIDTH_MM - 4 + 1.5) / (template.widthMm + 1.5)));
    const rows = Math.max(1, Math.floor((A4_HEIGHT_MM - 4 + 1.5) / (template.heightMm + 1.5)));
    const maxFit = cols * rows;
    const targetCount = maxPerPage > 0 ? Math.min(maxPerPage, maxFit) : maxFit;

    const filled = [];
    for (let i = 0; i < targetCount; i += 1) {
      filled.push({
        ...template,
        uid: `${template.shortCode}-fill-${Date.now()}-${i}`,
        rotationDeg: template.rotationDeg || 0,
      });
    }
    onUpdateItems(autoPackItems(filled, 2, 1.5, targetCount));
    setActivePage(0);
    setMessage(`Filled A4 page with ${filled.length} copies of ${template.shortCode}.`);
  }

  async function handleSaveSheet() {
    if (!pageItems.length) return;
    setSaving(true);
    setMessage('');
    try {
      const data = await apiRequest('/api/sheets', {
        method: 'POST',
        body: JSON.stringify({
          title: totalPages > 1 ? `${title} (Page ${safePage + 1})` : title,
          layout: pageItems.map(
            ({ shortCode, imagePath, xMm, yMm, widthMm, heightMm, rotationDeg }) => ({
              shortCode,
              imagePath,
              xMm,
              yMm,
              widthMm,
              heightMm,
              rotationDeg,
            }),
          ),
        }),
      });
      setSavedSheet(data.sheet);
      setMessage(`Saved A4 Sheet #${data.sheet.id} (Page ${safePage + 1}).`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleExport300Dpi() {
    if (!pageItems.length) return;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(A4_WIDTH_MM * PRINT_300DPI_PX_PER_MM);
    canvas.height = Math.round(A4_HEIGHT_MM * PRINT_300DPI_PX_PER_MM);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await Promise.all(
      pageItems.map(
        (item) =>
          new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              const x = item.xMm * PRINT_300DPI_PX_PER_MM;
              const y = item.yMm * PRINT_300DPI_PX_PER_MM;
              const w = item.widthMm * PRINT_300DPI_PX_PER_MM;
              const h = item.heightMm * PRINT_300DPI_PX_PER_MM;
              ctx.save();
              ctx.translate(x + w / 2, y + h / 2);
              ctx.rotate((item.rotationDeg * Math.PI) / 180);
              ctx.drawImage(img, -w / 2, -h / 2, w, h);
              ctx.restore();
              resolve();
            };
            img.onerror = resolve;
            img.src = item.imageUrl;
          }),
      ),
    );

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-p${safePage + 1}-a4-300dpi.png`;
    a.click();
    setMessage(`Exported Page ${safePage + 1} at 300 DPI (2480×3508 px).`);
  }

  async function handleMarkPrinted() {
    if (!savedSheet) return;
    try {
      await apiRequest(`/api/sheets/${savedSheet.id}/printed`, { method: 'PATCH' });
      setMessage(`Sheet #${savedSheet.id} and its stickers marked as Printed.`);
      onPrinted?.();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <div className="card sheet-panel">
      <div className="sheet-header">
        <div>
          <h3>A4 Sheet Arranger (210×297 mm)</h3>
          <p className="mono sheet-sub">
            {items.length} total sticker(s) · Page {safePage + 1} of {totalPages} ({pageItems.length}{' '}
            on this page)
          </p>
        </div>
        <div className="sheet-actions">
          <input
            type="text"
            className="input-field sheet-title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Sheet title"
          />
          <label className="per-page-box mono">
            <span>Max / Page:</span>
            <input
              type="number"
              min="0"
              max="200"
              className="input-field per-page-input mono"
              title="0 = Auto max fit"
              value={maxPerPage}
              onChange={(e) => {
                const val = Math.max(0, Number(e.target.value) || 0);
                setMaxPerPage(val);
              }}
            />
          </label>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!items.length}
            onClick={() => handleAutoPack(maxPerPage)}
          >
            <Icon name="LayoutGrid" size={16} />
            <span>Auto-Pack Tight</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!items.length}
            onClick={handleFillPageWithSelected}
          >
            <Icon name="CopyPlus" size={16} />
            <span>Fill A4 Page</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!pageItems.length}
            onClick={() => setShowRealPreview(true)}
          >
            <Icon name="Eye" size={16} />
            <span>Real A4 Preview</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!pageItems.length || saving}
            onClick={handleSaveSheet}
          >
            <Icon name="Save" size={16} />
            <span>{saving ? 'Saving...' : 'Save Sheet'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!pageItems.length}
            onClick={handleExport300Dpi}
          >
            <Icon name="Printer" size={16} />
            <span>Export 300 DPI A4</span>
          </button>
          {savedSheet && (
            <button type="button" className="btn btn-secondary" onClick={handleMarkPrinted}>
              <Icon name="CheckCircle2" size={16} />
              <span>Mark Printed</span>
            </button>
          )}
        </div>
      </div>

      {totalPages > 1 && (
        <div className="chip-row">
          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`chip ${safePage === idx ? 'chip-active' : ''}`}
              onClick={() => setActivePage(idx)}
            >
              Page {idx + 1}
            </button>
          ))}
        </div>
      )}

      {message && <div className="sheet-notice mono">{message}</div>}

      {selectedItem && (
        <div className="sheet-notice control-row">
          <label className="control-label">
            Selected ({selectedItem.shortCode}) Width (mm)
            <input
              type="number"
              min="10"
              max="210"
              className="input-field mono"
              value={selectedItem.widthMm}
              onChange={(e) => handleResizeSelected('widthMm', e.target.value)}
            />
          </label>
          <label className="control-label">
            Height (mm)
            <input
              type="number"
              min="10"
              max="297"
              className="input-field mono"
              value={selectedItem.heightMm}
              onChange={(e) => handleResizeSelected('heightMm', e.target.value)}
            />
          </label>
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => handleDuplicate(selectedItem)}
            >
              <Icon name="Copy" size={14} />
              <span>Duplicate</span>
            </button>
          </div>
        </div>
      )}

      <div className="a4-scroll">
        <div
          className="a4-page"
          style={{ width: `${stageW}px`, height: `${stageH}px` }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onClick={() => setSelectedUid(null)}
        >
          {pageItems.map((item) => {
            const isSelected = item.uid === selectedUid;
            return (
              <div
                key={item.uid}
                className={`a4-item ${isSelected ? 'a4-item-selected' : ''}`}
                style={{
                  left: `${item.xMm * SCREEN_PX_PER_MM}px`,
                  top: `${item.yMm * SCREEN_PX_PER_MM}px`,
                  width: `${item.widthMm * SCREEN_PX_PER_MM}px`,
                  height: `${item.heightMm * SCREEN_PX_PER_MM}px`,
                  transform: `rotate(${item.rotationDeg}deg)`,
                }}
                onPointerDown={(e) => handlePointerDown(e, item)}
              >
                <img src={item.imageUrl} alt={item.shortCode} draggable={false} />
                {isSelected && (
                  <div className="a4-item-tools" onPointerDown={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      title="Rotate 90°"
                      onClick={() => handleRotate(item.uid)}
                    >
                      ↻
                    </button>
                    <button
                      type="button"
                      title="Remove"
                      onClick={() => handleRemove(item.uid)}
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {showRealPreview && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Real A4 Preview">
          <div className="card modal-card print-preview-modal">
            <div className="modal-header">
              <div>
                <h3>
                  Real A4 Print Preview · Page {safePage + 1}/{totalPages}
                </h3>
                <p className="mono section-hint">
                  210×297 mm · {pageItems.length} sticker(s) · Dashed cut lines
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowRealPreview(false)}
              >
                <Icon name="X" size={16} />
              </button>
            </div>
            <div className="a4-scroll">
              <div
                className="a4-page"
                style={{
                  width: `${Math.round(A4_WIDTH_MM * 1.85)}px`,
                  height: `${Math.round(A4_HEIGHT_MM * 1.85)}px`,
                }}
              >
                {pageItems.map((item) => (
                  <div
                    key={`prev-${item.uid}`}
                    className="a4-preview-cut-item"
                    style={{
                      left: `${item.xMm * 1.85}px`,
                      top: `${item.yMm * 1.85}px`,
                      width: `${item.widthMm * 1.85}px`,
                      height: `${item.heightMm * 1.85}px`,
                      transform: `rotate(${item.rotationDeg}deg)`,
                    }}
                  >
                    <img src={item.imageUrl} alt={item.shortCode} draggable={false} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
