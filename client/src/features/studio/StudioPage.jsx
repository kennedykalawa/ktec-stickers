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

export function StudioPage({ initialShopSticker = null, onClearInitialShopSticker, onGoToShop }) {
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
