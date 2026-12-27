import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { trackEvent } from '../../shared/tracker.js';
import { markStickerWhatsappShared } from '../share/share.service.js';
import { DEFAULT_PRICING, computePrice } from '../studio/studio-pricing.js';
import './order.css';

export function OrderPage({ initialStickers = [], onClearInitialStickers }) {
  const [catalog, setCatalog] = useState(DEFAULT_PRICING);
  const [orderType, setOrderType] = useState('normal');
  const [orderItems, setOrderItems] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [neededBy, setNeededBy] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [batchResult, setBatchResult] = useState(null);

  useEffect(() => {
    apiRequest('/api/stickers/pricing')
      .then((data) => {
        if (data?.sizeTiers?.length) setCatalog(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!initialStickers?.length) return;
    const mapped = initialStickers.map((s) => ({
      uid: `shop-${s.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: s.title,
      imageUrl: s.imageUrl,
      file: null,
      sizeTier: s.defaultSizeTier || 'small',
      finish: 'glossy',
      quantity: 1,
    }));
    setOrderItems((prev) => [...prev, ...mapped]);
    onClearInitialStickers?.();
  }, [initialStickers, onClearInitialStickers]);

  const settings = { ...DEFAULT_PRICING.settings, ...(catalog.settings || {}) };
  const activeMoq = orderType === 'bulk' ? settings.bulkMoq : settings.normalMoq;

  function handleAddFiles(e) {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    const added = files.map((file) => ({
      uid: `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: file.name.replace(/\.[^.]+$/, ''),
      imageUrl: URL.createObjectURL(file),
      file,
      sizeTier: 'small',
      finish: 'glossy',
      quantity: orderType === 'bulk' ? 10 : 1,
    }));
    setOrderItems((prev) => [...prev, ...added]);
    setError('');
    e.target.value = '';
  }

  function updateItem(uid, patch) {
    setOrderItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, ...patch } : it)));
  }

  function removeItem(uid) {
    setOrderItems((prev) => prev.filter((it) => it.uid !== uid));
  }

  const totalQty = orderItems.reduce((sum, it) => sum + Math.max(1, Number(it.quantity) || 1), 0);

  let batchDiscountPercent = 0;
  if (orderType === 'bulk' || totalQty >= Number(settings.bulkMoq)) {
    if (totalQty >= 250) batchDiscountPercent = Number(settings.bulkDiscount250);
    else if (totalQty >= 100) batchDiscountPercent = Number(settings.bulkDiscount100);
    else if (totalQty >= Number(settings.bulkMoq)) batchDiscountPercent = Number(settings.bulkDiscount50);
  }

  const itemBreakdowns = orderItems.map((it) => {
    const calc = computePrice(catalog, {
      sizeTier: it.sizeTier,
      finish: it.finish,
      quantity: Math.max(1, Number(it.quantity) || 1),
      orderType: 'normal',
    });
    const subtotal = calc.unitPrice * calc.quantity;
    const discountAmount = Math.round((subtotal * batchDiscountPercent) / 100);
    return {
      ...it,
      unitPrice: calc.unitPrice,
      lineTotal: Math.max(0, subtotal - discountAmount),
    };
  });

  const grandTotal = itemBreakdowns.reduce((sum, it) => sum + it.lineTotal, 0);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!orderItems.length) {
      setError('Select stickers from the Shop or upload at least one sticker artwork.');
      return;
    }
    if (totalQty < activeMoq) {
      setError(
        `Combined total (${totalQty}) must be at least ${activeMoq} stickers for ${orderType} orders.`,
      );
      return;
    }
    if (orderType === 'bulk' && !organizationName.trim()) {
      setError('Please enter your Organization, Brand, or Event name.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const formData = new FormData();
      const meta = [];

      for (const it of orderItems) {
        let blob = it.file;
        if (!blob) {
          const resp = await fetch(it.imageUrl);
          blob = await resp.blob();
        }
        formData.append('images', blob, `${it.title || 'sticker'}.png`);
        meta.push({
          sizeTier: it.sizeTier,
          finish: it.finish,
          quantity: Math.max(1, Number(it.quantity) || 1),
        });
      }

      const combinedNotes = [neededBy ? `Needed by: ${neededBy}` : '', notes.trim()]
        .filter(Boolean)
        .join(' · ');

      formData.append('items', JSON.stringify(meta));
      formData.append('orderType', orderType);
      formData.append('organizationName', organizationName.trim());
      formData.append('customerName', customerName.trim());
      formData.append('customerPhone', customerPhone.trim());
      formData.append('notes', combinedNotes);

      const res = await apiRequest('/api/stickers/batch', {
        method: 'POST',
        body: formData,
      });

      await Promise.all(
        (res.stickers || []).map((s) => markStickerWhatsappShared(s.shortCode).catch(() => {})),
      );

      trackEvent('order', 'SAVE_STICKER', {
        orderType,
        designCount: orderItems.length,
        totalQty,
      });
      setBatchResult(res);
      setOrderItems([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="order-page">
      <div className="sticker-hero-strip">
        <div>
          <h1 className="sticker-hero-title">Multi-Sticker &amp; Bulk Order Page</h1>
          <p className="sticker-hero-sub">
            Select stickers from Shop or upload your own, set how many of each to print, and order together.
          </p>
        </div>
        <div className="sticker-pills">
          <span className="sticker-float-pill mono">Normal MOQ: {settings.normalMoq}</span>
          <span className="sticker-float-pill mono">Bulk MOQ: {settings.bulkMoq}+</span>
          <span className="sticker-float-pill mono">Up to {settings.bulkDiscount250}% Off</span>
        </div>
      </div>

      <div className="order-mode-tabs">
        <button
          type="button"
          className={`btn ${orderType === 'normal' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            setOrderType('normal');
            setError('');
          }}
        >
          <Icon name="User" size={16} />
          <span>Normal Order (Combined Min {settings.normalMoq})</span>
        </button>
        <button
          type="button"
          className={`btn ${orderType === 'bulk' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            setOrderType('bulk');
            setError('');
          }}
        >
          <Icon name="Building2" size={16} />
          <span>Organization / Events Bulk (Combined Min {settings.bulkMoq})</span>
        </button>
      </div>

      <form className="order-grid" onSubmit={handleSubmit}>
