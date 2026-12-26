import { useEffect, useRef } from 'react';

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

/**
 * Renders the complete sticker composition (shape clip, die-cut border, background,
 * filtered foreground image, and rotated multiline text) onto a target canvas.
 * `exportScale` scales preview coordinates up to 300 DPI print resolution.
 */
export function renderStickerToCanvas(
  canvas,
  design,
  loadedImage,
  exportScale = 1,
  loadedBgImage = null,
) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const pad =
    design.borderWidth > 0
      ? Math.round((design.borderWidth + 2) * exportScale)
      : Math.round(2 * exportScale);
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  ctx.save();
  ctx.beginPath();
  if (design.shape === 'circle') {
    const r = Math.min(innerW, innerH) / 2;
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
  } else if (design.shape === 'rounded') {
    drawRoundedRect(ctx, pad, pad, innerW, innerH, Math.round(28 * exportScale));
  } else {
    ctx.rect(pad, pad, innerW, innerH);
  }

  if (design.borderWidth > 0) {
    ctx.lineWidth = design.borderWidth * 2 * exportScale;
    ctx.strokeStyle = design.borderColor || '#ffffff';
    ctx.stroke();
  }

  ctx.clip();

  // 1. Background layer (solid, gradient, or uploaded background image)
  if (design.bgType === 'solid') {
    ctx.fillStyle = design.bgColor || '#2563eb';
    ctx.fillRect(0, 0, w, h);
  } else if (design.bgType === 'gradient') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, design.bgColor || '#2563eb');
    grad.addColorStop(1, design.bgColor2 || '#7c3aed');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (design.bgType === 'image' && loadedBgImage) {
    const coverScale = Math.max(w / loadedBgImage.width, h / loadedBgImage.height);
    const bgW = loadedBgImage.width * coverScale;
    const bgH = loadedBgImage.height * coverScale;
    ctx.drawImage(loadedBgImage, (w - bgW) / 2, (h - bgH) / 2, bgW, bgH);
  }

  // 2. Foreground uploaded image layer (with filters & flip)
  if (loadedImage) {
    const baseScale = Math.min(innerW / loadedImage.width, innerH / loadedImage.height);
    const scale = baseScale * (design.imageScale || 1);
    const drawW = loadedImage.width * scale;
    const drawH = loadedImage.height * scale;

    ctx.save();
    ctx.translate(
      w / 2 + (design.imageOffsetX || 0) * exportScale,
      h / 2 + (design.imageOffsetY || 0) * exportScale,
    );
    ctx.rotate(((design.imageRotation || 0) * Math.PI) / 180);
    ctx.scale(design.flipX ? -1 : 1, design.flipY ? -1 : 1);

    const brightness = design.brightness ?? 100;
    const contrast = design.contrast ?? 100;
    const grayscale = design.grayscale ? 100 : 0;
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) grayscale(${grayscale}%)`;

    ctx.drawImage(loadedImage, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  // 3. Text sticker layer
  if (design.text && design.text.trim()) {
    const fontSize = Math.round((design.fontSize || 34) * exportScale);
    const weight = design.fontBold === false ? '500' : '700';
    ctx.font = `${weight} ${fontSize}px ${design.fontFamily || "'DM Sans', sans-serif"}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const lines = design.text.split('\n');
    const lineHeight = fontSize * 1.18;

    ctx.save();
    ctx.translate(
      w / 2 + (design.textOffsetX || 0) * exportScale,
      h / 2 + (design.textOffsetY || 0) * exportScale,
    );
    ctx.rotate(((design.textRotation || 0) * Math.PI) / 180);

    const startY = -((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, idx) => {
      const y = startY + idx * lineHeight;
      if (design.textOutlineWidth > 0) {
        ctx.lineWidth = design.textOutlineWidth * exportScale;
        ctx.strokeStyle = design.textOutlineColor || '#0f172a';
        ctx.lineJoin = 'round';
        ctx.strokeText(line, 0, y);
      }
      ctx.fillStyle = design.textColor || '#ffffff';
      ctx.fillText(line, 0, y);
    });
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Computes canvas dimensions that either match the uploaded image's natural aspect
 * ratio or lock to the selected print tier's physical ratio.
 */
export function getCanvasDimensions(tier, loadedImage, matchImageAspect, baseHeight = 340) {
  const aspect =
    matchImageAspect && loadedImage && loadedImage.height > 0
      ? loadedImage.width / loadedImage.height
      : tier.widthMm / tier.heightMm;

  if (aspect >= 1) {
    const width = Math.round(baseHeight * Math.min(aspect, 1.8));
    const height = Math.round(width / aspect);
    return { width, height, aspect };
  }
  const height = baseHeight;
  const width = Math.max(160, Math.round(height * aspect));
  return { width, height, aspect };
}

export function StickerCanvas({
  design,
  loadedImage,
  loadedBgImage,
  tier,
  canvasRef,
  matchImageAspect = true,
  onToggleMatchAspect,
  dragTarget = 'image',
  onChangeDragTarget,
  onMoveImage,
  onMoveText,
  onZoomImage,
}) {
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0, mode: 'image' });

  const { width: previewWidth, height: previewHeight } = getCanvasDimensions(
    tier,
    loadedImage,
    matchImageAspect,
    340,
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = previewWidth;
    canvas.height = previewHeight;
    renderStickerToCanvas(canvas, design, loadedImage, 1, loadedBgImage);
  }, [canvasRef, design, loadedImage, loadedBgImage, previewWidth, previewHeight]);

  function handlePointerDown(e) {
    const mode = dragTarget === 'text' || !loadedImage ? 'text' : 'image';
    dragRef.current = {
      active: true,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: mode === 'text' ? design.textOffsetX || 0 : design.imageOffsetX || 0,
      origY: mode === 'text' ? design.textOffsetY || 0 : design.imageOffsetY || 0,
    };
  }

  function handlePointerMove(e) {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (dragRef.current.mode === 'text') {
      onMoveText?.(dragRef.current.origX + dx, dragRef.current.origY + dy);
    } else {
      onMoveImage?.(dragRef.current.origX + dx, dragRef.current.origY + dy);
    }
  }

  function handlePointerUp() {
    dragRef.current.active = false;
  }

  function handleWheel(e) {
    if (!loadedImage || !onZoomImage) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    const next = Math.max(0.4, Math.min(2.5, Number(((design.imageScale || 1) + delta).toFixed(2))));
    onZoomImage(next);
  }

  return (
    <div className="canvas-stage" onContextMenu={(e) => e.preventDefault()}>
      <div className="chip-row canvas-mode-bar">
        <span className="mono canvas-mode-label">Direct Drag:</span>
        <button
          type="button"
          className={`chip ${dragTarget === 'image' ? 'chip-active' : ''}`}
          disabled={!loadedImage}
          onClick={() => onChangeDragTarget?.('image')}
        >
          Image
        </button>
        <button
          type="button"
          className={`chip ${dragTarget === 'text' || !loadedImage ? 'chip-active' : ''}`}
          onClick={() => onChangeDragTarget?.('text')}
        >
          Text
        </button>
        {loadedImage && (
          <button
            type="button"
            className={`chip ${matchImageAspect ? 'chip-active' : ''}`}
            onClick={() => onToggleMatchAspect?.(!matchImageAspect)}
          >
            Match Image Size
          </button>
        )}
      </div>
      <canvas
        ref={canvasRef}
        className="sticker-canvas protected-media"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
      />
      <p className="canvas-hint mono">
        {tier.label} · {tier.widthMm}×{tier.heightMm} mm · Drag directly on canvas · Scroll to zoom
      </p>
    </div>
  );
}
