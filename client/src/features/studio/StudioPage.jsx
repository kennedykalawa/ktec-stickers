import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { trackEvent } from '../../shared/tracker.js';
import { ShareModal } from '../share/ShareModal.jsx';
import { markStickerWhatsappShared } from '../share/share.service.js';
import { PriceBar } from './PriceBar.jsx';
import { PrintPreviewModal } from './PrintPreviewModal.jsx';
import { SAMPLE_STICKERS } from './sample-stickers.js';
import { StickerCanvas, getCanvasDimensions, renderStickerToCanvas } from './StickerCanvas.jsx';
import { DEFAULT_PRICING, computePrice } from './studio-pricing.js';
import './studio.css';

const INITIAL_DESIGN = {
  shape: 'rounded',
  bgType: 'gradient',
  bgColor: '#0f172a',
  bgColor2: '#1e3a8a',
  borderWidth: 8,
  borderColor: '#38bdf8',
  imageScale: 1,
  imageRotation: 0,
  imageOffsetX: 0,
  imageOffsetY: 0,
  flipX: false,
  flipY: false,
  brightness: 100,
  contrast: 100,
  grayscale: false,
  text: '</>\nEAT. SLEEP.\nCODE.',
  fontFamily: "'DM Mono', monospace",
  fontSize: 30,
  fontBold: true,
  textColor: '#38bdf8',
  textOutlineWidth: 0,
  textOutlineColor: '#0f172a',
  textOffsetX: 0,
  textOffsetY: 0,
  textRotation: 0,
};

const EDITOR_TABS = [
  { id: 'samples', label: 'Samples', icon: 'Sparkles' },
  { id: 'background', label: 'Background', icon: 'Layers' },
  { id: 'image', label: 'Image Edit', icon: 'Image' },
  { id: 'text', label: 'Text', icon: 'Type' },
  { id: 'border', label: 'Shape & Border', icon: 'Square' },
];

const SAMPLE_CATEGORIES = ['All', 'Graffiti', 'Aesthetic', 'Techie', 'Normal'];

export function StudioPage({
  initialShopSticker = null,
  onClearInitialShopSticker,
  onGoToShop,
  onSendToOrder,
}) {
  const [catalog, setCatalog] = useState(DEFAULT_PRICING);
  const [design, setDesign] = useState(INITIAL_DESIGN);
  const [loadedImage, setLoadedImage] = useState(null);
  const [loadedBgImage, setLoadedBgImage] = useState(null);
  const [matchImageAspect, setMatchImageAspect] = useState(true);
  const [activeTab, setActiveTab] = useState('text');
  const [sampleCat, setSampleCat] = useState('All');
  const [sizeTier, setSizeTier] = useState('small');
  const [customWidthMm, setCustomWidthMm] = useState(50);
  const [customHeightMm, setCustomHeightMm] = useState(50);
  const [finish, setFinish] = useState('glossy');
  const [quantity, setQuantity] = useState(3);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedSticker, setSavedSticker] = useState(null);
  const [orderBag, setOrderBag] = useState([]);
  const [previewItems, setPreviewItems] = useState(null);
  const [shopCatalog, setShopCatalog] = useState([]);
  const [dragTarget, setDragTarget] = useState('image');

  const canvasRef = useRef(null);

  useEffect(() => {
    apiRequest('/api/stickers/pricing')
      .then((data) => {
        if (data?.sizeTiers?.length) {
          setCatalog(data);
          const moq = data.settings?.normalMoq || 3;
          setQuantity((prev) => Math.max(prev, moq));
        }
      })
      .catch(() => {});
    apiRequest('/api/stickers/catalog')
      .then((data) => {
        if (data?.items) setShopCatalog(data.items);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!initialShopSticker) return;
    handleSelectShopSticker(initialShopSticker);
    onClearInitialShopSticker?.();
  }, [initialShopSticker]);

  const pricing = computePrice(catalog, {
    sizeTier,
    finish,
    quantity,
    customWidthMm,
    customHeightMm,
    skipMoq: true,
  });

  function handleSelectSizeTier(nextTierId) {
    setSizeTier(nextTierId);
    const tierObj = catalog.sizeTiers.find((t) => t.id === nextTierId);
    if (tierObj) {
      setCustomWidthMm(tierObj.widthMm);
      setCustomHeightMm(tierObj.heightMm);
    }
  }

  function handleChangeCustomSize(axis, rawValue) {
    const val = Math.max(20, Math.min(axis === 'width' ? 210 : 297, Number(rawValue) || 20));
    if (axis === 'width') setCustomWidthMm(val);
    else setCustomHeightMm(val);
  }

  function updateDesign(patch) {
    setDesign((prev) => ({ ...prev, ...patch }));
  }

  function loadImageFile(file, onLoaded) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => onLoaded(img, reader.result);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function handleForegroundUpload(e) {
    loadImageFile(e.target.files?.[0], (img) => {
      trackEvent('studio', 'UPLOAD_IMAGE');
      setLoadedImage(img);
      updateDesign({
        imageScale: 1,
        imageRotation: 0,
        imageOffsetX: 0,
        imageOffsetY: 0,
        flipX: false,
        flipY: false,
        brightness: 100,
        contrast: 100,
        grayscale: false,
      });
      setActiveTab('image');
    });
  }

  function handleBackgroundUpload(e) {
    loadImageFile(e.target.files?.[0], (img) => {
      setLoadedBgImage(img);
      updateDesign({ bgType: 'image' });
      setActiveTab('background');
    });
  }

  function handleBulkUpload(e) {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    files.forEach((file) => {
      loadImageFile(file, (_img, dataUrl) => {
        const itemPricing = computePrice(catalog, { sizeTier, finish, quantity: 1 });
        setOrderBag((prev) => [
          ...prev,
          {
            id: `bag-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name.replace(/\.[^.]+$/, ''),
            blob: file,
            previewUrl: dataUrl,
            sizeTier,
            finish,
            quantity: 1,
            notes: '',
            widthMm: itemPricing.tier.widthMm,
            heightMm: itemPricing.tier.heightMm,
            unitPrice: itemPricing.unitPrice,
            totalPrice: itemPricing.totalPrice,
            canvasJson: null,
          },
        ]);
      });
    });
    e.target.value = '';
  }

  function applySample(sample) {
    setLoadedBgImage(null);
    if (sample.imageUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        setLoadedImage(img);
        setDragTarget('image');
        setDesign((prev) => ({
          ...prev,
          ...sample.design,
          imageScale: 0.72,
          imageOffsetX: 0,
          imageOffsetY: -22,
          imageRotation: 0,
        }));
      };
      img.src = sample.imageUrl;
    } else {
      setLoadedImage(null);
      setDragTarget('text');
      setDesign((prev) => ({
        ...prev,
        ...sample.design,
        textOffsetY: sample.design.textOffsetY ?? 0,
        textRotation: sample.design.textRotation ?? 0,
      }));
    }
  }

  function handleSelectShopSticker(item) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setLoadedImage(img);
      setDragTarget('image');
      setSizeTier(item.defaultSizeTier || 'small');
      updateDesign({
        bgType: 'transparent',
        text: '',
        imageScale: 1,
        imageOffsetX: 0,
        imageOffsetY: 0,
        imageRotation: 0,
      });
    };
    img.src = item.imageUrl;
  }

  async function exportHighResBlob() {
    const target = document.createElement('canvas');
    const previewDims = getCanvasDimensions(pricing.tier, loadedImage, matchImageAspect, 340);
    const maxExportPx = Math.max(pricing.tier.px300Dpi.width, pricing.tier.px300Dpi.height);
    const exportDims = getCanvasDimensions(
      pricing.tier,
      loadedImage,
      matchImageAspect,
      maxExportPx,
    );
    const scale = exportDims.height / previewDims.height;
    target.width = exportDims.width;
    target.height = exportDims.height;
    renderStickerToCanvas(target, design, loadedImage, scale, loadedBgImage);
    return new Promise((resolve) => target.toBlob(resolve, 'image/png'));
  }

  async function handleSaveSingle() {
    const minMoq = catalog.settings?.normalMoq || 3;
    if (quantity < minMoq) {
      setError(`Minimum single-design order is ${minMoq} stickers (or add multiple designs to your Order Bag to reach ${minMoq}+ total).`);
      return;
    }
    setError('');
    setSaving(true);
    try {
      const blob = await exportHighResBlob();
      const formData = new FormData();
      formData.append('image', blob, 'sticker.png');
      formData.append('sizeTier', sizeTier);
      formData.append('customWidthMm', String(customWidthMm));
      formData.append('customHeightMm', String(customHeightMm));
      formData.append('finish', finish);
      formData.append('quantity', String(quantity));
      formData.append('customerName', customerName);
      formData.append('customerPhone', customerPhone);
      formData.append('notes', notes);
      formData.append('canvasJson', JSON.stringify(design));

      const data = await apiRequest('/api/stickers', {
        method: 'POST',
        body: formData,
      });
      trackEvent('studio', 'SAVE_STICKER', {
        shortCode: data.sticker.shortCode,
        sizeTier,
        quantity,
      });
      setSavedSticker(data.sticker);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddToBag() {
    setError('');
    const blob = await exportHighResBlob();
    const previewUrl = canvasRef.current?.toDataURL('image/png') || URL.createObjectURL(blob);
    setOrderBag((prev) => [
      ...prev,
      {
        id: `bag-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: design.text?.split('\n')[0] || 'Custom Sticker',
        blob,
        previewUrl,
        sizeTier,
        finish,
        quantity,
        notes,
        widthMm: pricing.tier.widthMm,
        heightMm: pricing.tier.heightMm,
        unitPrice: pricing.unitPrice,
        totalPrice: pricing.totalPrice,
        canvasJson: design,
      },
    ]);
  }

  async function handleSendCurrentToOrder() {
    const blob = await exportHighResBlob();
    const previewUrl = canvasRef.current?.toDataURL('image/png') || URL.createObjectURL(blob);
    const title = design.text?.split('\n')[0]?.trim() || 'Studio Sticker';
    onSendToOrder?.([
      {
        id: `studio-${Date.now()}`,
        title,
        imageUrl: previewUrl,
        file: new File([blob], `${title}.png`, { type: 'image/png' }),
        sizeTier,
        finish,
        quantity,
      },
    ]);
  }

  function handleSendBagToOrder() {
    if (!orderBag.length) return;
    onSendToOrder?.(
      orderBag.map((item) => ({
        id: item.id,
        title: item.name,
        imageUrl: item.previewUrl,
        file: new File([item.blob], `${item.name || 'sticker'}.png`, { type: 'image/png' }),
        sizeTier: item.sizeTier,
        finish: item.finish,
        quantity: item.quantity,
      })),
    );
    setOrderBag([]);
  }

  function updateBagItem(id, patch) {
    setOrderBag((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...patch };
        const calc = computePrice(catalog, {
          sizeTier: next.sizeTier,
          finish: next.finish,
          quantity: next.quantity,
        });
        return {
          ...next,
          widthMm: calc.tier.widthMm,
          heightMm: calc.tier.heightMm,
          unitPrice: calc.unitPrice,
          totalPrice: calc.totalPrice,
        };
      }),
    );
  }

  function removeBagItem(id) {
    setOrderBag((prev) => prev.filter((item) => item.id !== id));
  }

  function handleEditBagItem(item) {
    const img = new Image();
    img.onload = () => {
      setLoadedImage(img);
      setSizeTier(item.sizeTier);
      setFinish(item.finish);
      setQuantity(item.quantity);
      setNotes(item.notes || '');
      if (item.canvasJson) {
        setDesign((prev) => ({ ...prev, ...item.canvasJson }));
      } else {
        setDesign((prev) => ({
          ...prev,
          bgType: 'transparent',
          text: '',
          imageScale: 1,
          imageRotation: 0,
          imageOffsetX: 0,
          imageOffsetY: 0,
        }));
      }
      setActiveTab('image');
      removeBagItem(item.id);
    };
    img.src = item.previewUrl;
  }

  async function handleSendBagOrder() {
    if (!orderBag.length) return;
    const minMoq = catalog.settings?.normalMoq || 3;
    const totalBagQty = orderBag.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    if (totalBagQty < minMoq) {
      setError(`Combined Order Bag total (${totalBagQty}) must be at least ${minMoq} stickers.`);
      return;
    }
    setError('');
    setSaving(true);
    try {
      const formData = new FormData();
      const meta = [];
      for (const item of orderBag) {
        formData.append('images', item.blob, `${item.name || 'sticker'}.png`);
        meta.push({
          sizeTier: item.sizeTier,
          finish: item.finish,
          quantity: item.quantity,
          customWidthMm: item.widthMm,
          customHeightMm: item.heightMm,
        });
      }
      formData.append('items', JSON.stringify(meta));
      formData.append('orderType', totalBagQty >= (catalog.settings?.bulkMoq || 50) ? 'bulk' : 'normal');
      formData.append('customerName', customerName);
      formData.append('customerPhone', customerPhone);
      formData.append('notes', notes);

      const res = await apiRequest('/api/stickers/batch', { method: 'POST', body: formData });
      await Promise.all(
        (res.stickers || []).map((s) => markStickerWhatsappShared(s.shortCode).catch(() => {})),
      );
      setOrderBag([]);
      window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleOpenCurrentPrintPreview() {
    const url = canvasRef.current?.toDataURL('image/png');
    if (!url) return;
    trackEvent('studio', 'PRINT_PREVIEW', { sizeTier, quantity });
    setPreviewItems([
      {
        id: 'current',
        previewUrl: url,
        widthMm: pricing.tier.widthMm,
        heightMm: pricing.tier.heightMm,
        quantity,
      },
    ]);
  }

  const filteredSamples =
    sampleCat === 'All'
      ? SAMPLE_STICKERS
      : SAMPLE_STICKERS.filter((s) => s.category === sampleCat);

  const bagTotal = orderBag.reduce((sum, item) => sum + item.totalPrice, 0);

  return (
    <div className="studio-wrapper">
      <div className="sticker-hero-strip">
        <div>
          <h1 className="sticker-hero-title">Custom Die-Cut Stickers, Made Your Way</h1>
          <p className="sticker-hero-sub">
            Upload your art, pick a Graffiti/Techie/Aesthetic sample, preview on A4, and order via WhatsApp.
          </p>
        </div>
        <div className="sticker-pills">
          <span className="sticker-float-pill mono">From KES 20</span>
          <span className="sticker-float-pill mono">300 DPI Print</span>
          <span className="sticker-float-pill mono">Waterproof Vinyl</span>
        </div>
      </div>

      <div className="studio-layout">
      <div className="studio-left">
        <div className="card studio-preview-card">
          <div className="studio-toolbar">
            <label className="btn btn-primary upload-btn">
              <Icon name="Upload" size={16} />
              <span>Upload Sticker Image</span>
              <input type="file" accept="image/*" hidden onChange={handleForegroundUpload} />
            </label>
            <label className="btn btn-secondary upload-btn">
              <Icon name="ImagePlus" size={16} />
              <span>Add Background</span>
              <input type="file" accept="image/*" hidden onChange={handleBackgroundUpload} />
            </label>
            <label className="btn btn-secondary upload-btn">
              <Icon name="FolderUp" size={16} />
              <span>Upload Own Stickers (Bulk)</span>
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={handleBulkUpload}
              />
            </label>
            <label className="btn btn-secondary upload-btn">
              <Icon name="Folder" size={16} />
              <span>Upload Folder</span>
              <input
                type="file"
                accept="image/*"
                multiple
                webkitdirectory=""
                directory=""
                hidden
                onChange={handleBulkUpload}
              />
            </label>
            {loadedImage && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    updateDesign({ imageRotation: ((design.imageRotation || 0) + 90) % 360 })
                  }
                >
                  <Icon name="RotateCw" size={16} />
                  <span>Rotate 90°</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setLoadedImage(null)}
                >
                  <Icon name="Trash2" size={16} />
                  <span>Remove Image</span>
                </button>
              </>
            )}
          </div>

          <StickerCanvas
            canvasRef={canvasRef}
            design={design}
            loadedImage={loadedImage}
            loadedBgImage={loadedBgImage}
            tier={pricing.tier}
            matchImageAspect={matchImageAspect}
            onToggleMatchAspect={setMatchImageAspect}
            dragTarget={dragTarget}
            onChangeDragTarget={setDragTarget}
            onMoveImage={(x, y) => updateDesign({ imageOffsetX: x, imageOffsetY: y })}
            onMoveText={(x, y) => updateDesign({ textOffsetX: x, textOffsetY: y })}
            onZoomImage={(scale) => updateDesign({ imageScale: scale })}
          />
        </div>

        <div className="card editor-controls">
          <div className="editor-tabs">
            {EDITOR_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`editor-tab ${activeTab === tab.id ? 'editor-tab-active' : ''}`}
                onClick={() => {
                  if (tab.id === 'samples' && onGoToShop) {
                    onGoToShop();
                  } else {
                    setActiveTab(tab.id);
                  }
                }}
              >
                <Icon name={tab.icon} size={15} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {activeTab === 'samples' && (
            <div className="samples-section">
              {shopCatalog.length > 0 && (
                <div className="shop-gallery-block">
                  <p className="section-hint">
                    <strong>Ktec Shop Stickers</strong> — click any sticker to customize or order:
                  </p>
                  <div className="samples-grid">
                    {shopCatalog.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="sample-card shop-sample-card"
                        onClick={() => handleSelectShopSticker(item)}
                        onContextMenu={(e) => e.preventDefault()}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          draggable={false}
                          className="shop-sample-thumb protected-media"
                        />
                        <span className="sample-cat mono">{item.category}</span>
                        <span className="sample-label">{item.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="chip-row sample-cats">
                {SAMPLE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`chip ${sampleCat === cat ? 'chip-active' : ''}`}
                    onClick={() => setSampleCat(cat)}
                  >
                    {cat}
                  </button>
                ))}
                {onGoToShop && (
                  <button type="button" className="btn btn-secondary" onClick={onGoToShop}>
                    <Icon name="Store" size={14} />
                    <span>Open Full Shop →</span>
                  </button>
                )}
              </div>
              <div className="samples-grid">
                {filteredSamples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    className="sample-card"
                    onClick={() => applySample(sample)}
                  >
                    <span className="sample-cat mono">{sample.category}</span>
                    <span className="sample-label">{sample.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'background' && (
            <div className="control-row">
              <div className="control-group">
                <label className="control-label">Background Style</label>
                <div className="chip-row">
                  {['transparent', 'solid', 'gradient', 'image'].map((type) => (
                    <button
                      key={type}
                      type="button"
                      className={`chip ${design.bgType === type ? 'chip-active' : ''}`}
                      onClick={() => updateDesign({ bgType: type })}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              {(design.bgType === 'solid' || design.bgType === 'gradient') && (
                <div className="control-group">
                  <label className="control-label">Background Colors</label>
                  <div className="chip-row">
                    <input
                      type="color"
                      aria-label="Primary background color"
                      value={design.bgColor}
                      onChange={(e) => updateDesign({ bgColor: e.target.value })}
                    />
                    {design.bgType === 'gradient' && (
                      <input
                        type="color"
                        aria-label="Secondary gradient color"
                        value={design.bgColor2}
                        onChange={(e) => updateDesign({ bgColor2: e.target.value })}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'image' && (
            <div className="control-stack">
              {!loadedImage ? (
                <p className="section-hint">
                  Upload a photo above or pick an illustrated sample to zoom, rotate, flip, or apply filters.
                </p>
              ) : (
                <>
                  <div className="control-row">
                    <div className="control-group">
                      <label className="control-label">Zoom ({Math.round(design.imageScale * 100)}%)</label>
                      <input
                        type="range"
                        min="0.4"
                        max="2.5"
                        step="0.05"
                        value={design.imageScale}
                        onChange={(e) => updateDesign({ imageScale: Number(e.target.value) })}
                      />
                    </div>
                    <div className="control-group">
                      <label className="control-label">Rotate ({design.imageRotation}°)</label>
                      <input
                        type="range"
                        min="-180"
                        max="180"
                        value={design.imageRotation}
                        onChange={(e) => updateDesign({ imageRotation: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="control-row">
                    <div className="control-group">
                      <label className="control-label">Brightness ({design.brightness}%)</label>
                      <input
                        type="range"
                        min="50"
                        max="150"
                        value={design.brightness}
                        onChange={(e) => updateDesign({ brightness: Number(e.target.value) })}
                      />
                    </div>
                    <div className="control-group">
                      <label className="control-label">Contrast ({design.contrast}%)</label>
                      <input
                        type="range"
                        min="50"
                        max="150"
                        value={design.contrast}
                        onChange={(e) => updateDesign({ contrast: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="chip-row">
                    <button
                      type="button"
                      className={`chip ${design.flipX ? 'chip-active' : ''}`}
                      onClick={() => updateDesign({ flipX: !design.flipX })}
                    >
                      Flip Horizontal
                    </button>
                    <button
                      type="button"
                      className={`chip ${design.flipY ? 'chip-active' : ''}`}
                      onClick={() => updateDesign({ flipY: !design.flipY })}
                    >
                      Flip Vertical
                    </button>
                    <button
                      type="button"
                      className={`chip ${design.grayscale ? 'chip-active' : ''}`}
                      onClick={() => updateDesign({ grayscale: !design.grayscale })}
                    >
                      B&amp;W Filter
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'text' && (
            <div className="control-stack">
              <div className="control-row">
                <div className="control-group">
                  <label className="control-label" htmlFor="sticker-text">
                    Sticker Text / Words
                  </label>
                  <textarea
                    id="sticker-text"
                    rows={2}
                    className="input-field"
                    placeholder="Type words for your sticker..."
                    value={design.text}
                    onChange={(e) => updateDesign({ text: e.target.value })}
                  />
                </div>
                <div className="control-group">
                  <label className="control-label">Font &amp; Colors</label>
                  <div className="chip-row">
                    <select
                      className="input-field"
                      value={design.fontFamily}
                      onChange={(e) => updateDesign({ fontFamily: e.target.value })}
                    >
                      <option value="'DM Sans', sans-serif">DM Sans</option>
                      <option value="'DM Mono', monospace">DM Mono (Code)</option>
                      <option value="Georgia, serif">Serif</option>
                    </select>
                    <input
                      type="color"
                      title="Text color"
                      value={design.textColor}
                      onChange={(e) => updateDesign({ textColor: e.target.value })}
                    />
                    <input
                      type="color"
                      title="Outline color"
                      value={design.textOutlineColor}
                      onChange={(e) => updateDesign({ textOutlineColor: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="control-row">
                <div className="control-group">
                  <label className="control-label">Text Size ({design.fontSize}px)</label>
                  <input
                    type="range"
                    min="14"
                    max="72"
                    value={design.fontSize}
                    onChange={(e) => updateDesign({ fontSize: Number(e.target.value) })}
                  />
                </div>
                <div className="control-group">
                  <label className="control-label">Text Tilt ({design.textRotation}°)</label>
                  <input
                    type="range"
                    min="-45"
                    max="45"
                    value={design.textRotation}
                    onChange={(e) => updateDesign({ textRotation: Number(e.target.value) })}
                  />
                </div>
                <div className="control-group">
                  <label className="control-label">Move Y ({design.textOffsetY}px)</label>
                  <input
                    type="range"
                    min="-120"
                    max="120"
                    value={design.textOffsetY}
                    onChange={(e) => updateDesign({ textOffsetY: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'border' && (
            <div className="control-row">
              <div className="control-group">
                <label className="control-label">Sticker Shape</label>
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
                <label className="control-label">Die-Cut Border ({design.borderWidth}px)</label>
                <div className="chip-row">
                  <input
                    type="range"
                    min="0"
                    max="18"
                    value={design.borderWidth}
                    onChange={(e) => updateDesign({ borderWidth: Number(e.target.value) })}
                  />
                  <input
                    type="color"
                    title="Border color"
                    value={design.borderColor}
                    onChange={(e) => updateDesign({ borderColor: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="studio-right">
        {error && <div className="alert-error">{error}</div>}
        <PriceBar
          catalog={catalog}
          sizeTier={sizeTier}
          customWidthMm={customWidthMm}
          customHeightMm={customHeightMm}
          finish={finish}
          quantity={quantity}
          customerName={customerName}
          customerPhone={customerPhone}
          notes={notes}
          pricing={pricing}
          saving={saving}
          onChangeSize={handleSelectSizeTier}
          onChangeCustomSize={handleChangeCustomSize}
          onChangeFinish={setFinish}
          onChangeQuantity={setQuantity}
          onChangeCustomerName={setCustomerName}
          onChangeCustomerPhone={setCustomerPhone}
          onChangeNotes={setNotes}
          onPreviewPrint={handleOpenCurrentPrintPreview}
          onAddToBag={handleAddToBag}
          onSendToOrder={onSendToOrder ? handleSendCurrentToOrder : null}
          onSave={handleSaveSingle}
        />

        {orderBag.length > 0 && (
          <div className="card bag-panel">
            <div className="bag-header">
              <h3>
                Order Bag ({orderBag.length} {orderBag.length === 1 ? 'design' : 'designs'})
              </h3>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPreviewItems(orderBag)}
              >
                <Icon name="Eye" size={15} />
                <span>Preview All on A4</span>
              </button>
              {onSendToOrder && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSendBagToOrder}
                >
                  <Icon name="PackageCheck" size={15} />
                  <span>Send Bag to Order Page →</span>
                </button>
              )}
            </div>

            <div className="bag-list">
              {orderBag.map((item) => (
                <div key={item.id} className="bag-item">
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    draggable={false}
                    className="bag-thumb protected-media"
                    onContextMenu={(e) => e.preventDefault()}
                  />
                  <div className="bag-info">
                    <div className="bag-top">
                      <strong>{item.name}</strong>
                      <span className="mono">KES {item.totalPrice}</span>
                    </div>
                    <div className="bag-controls">
                      <select
                        className="input-field"
                        value={item.sizeTier}
                        onChange={(e) => updateBagItem(item.id, { sizeTier: e.target.value })}
                      >
                        {catalog.sizeTiers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label} (KES {t.unitPriceKes})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        max="1000"
                        className="input-field qty-input mono"
                        value={item.quantity}
                        onChange={(e) =>
                          updateBagItem(item.id, {
                            quantity: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => handleEditBagItem(item)}
                        title="Edit in Studio"
                      >
                        <Icon name="Edit3" size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => removeBagItem(item.id)}
                        aria-label="Remove item"
                      >
                        <Icon name="Trash2" size={14} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Specific note for this sticker..."
                      value={item.notes}
                      onChange={(e) => updateBagItem(item.id, { notes: e.target.value })}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="total-footer">
              <div>
                <span className="total-label">Bag Grand Total</span>
                <div className="total-amount mono">KES {bagTotal.toLocaleString('en-KE')}</div>
              </div>
              <button
                type="button"
                className="btn btn-whatsapp"
                disabled={saving}
                onClick={handleSendBagOrder}
              >
                <Icon name="MessageCircle" size={18} />
                <span>{saving ? 'Sending...' : 'Order All on WhatsApp'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {savedSticker && (
        <ShareModal
          sticker={savedSticker}
          onClose={() => setSavedSticker(null)}
          onShared={(updated) => setSavedSticker(updated)}
        />
      )}

      {previewItems && (
        <PrintPreviewModal items={previewItems} onClose={() => setPreviewItems(null)} />
      )}
      </div>
    </div>
  );
}
