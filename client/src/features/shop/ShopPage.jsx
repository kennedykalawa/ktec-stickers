import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { saveOrderCodes } from '../../shared/order-history.js';
import { ShareModal } from '../share/ShareModal.jsx';
import { SAMPLE_STICKERS } from '../studio/sample-stickers.js';
import { DEFAULT_PRICING, computePrice } from '../studio/studio-pricing.js';
import './shop.css';

export function ShopPage({ onCustomizeSticker, onGoToStudio, onSendToOrder }) {
  const [items, setItems] = useState([]);
  const [catalog, setCatalog] = useState(DEFAULT_PRICING);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(24);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [sizeTier, setSizeTier] = useState('small');
  const [finish, setFinish] = useState('glossy');
  const [quantity, setQuantity] = useState(3);
  const [notes, setNotes] = useState('');
  const [ordering, setOrdering] = useState(false);
  const [error, setError] = useState('');
  const [savedOrder, setSavedOrder] = useState(null);

  useEffect(() => {
    Promise.all([
      apiRequest('/api/stickers/catalog').catch(() => ({ items: [] })),
      apiRequest('/api/stickers/pricing').catch(() => DEFAULT_PRICING),
    ]).then(([catData, priceData]) => {
      setItems(catData.items || []);
      if (priceData?.sizeTiers?.length) setCatalog(priceData);
      setLoading(false);
    });
  }, []);

  const sampleShopItems = SAMPLE_STICKERS.filter((s) => s.imageUrl).map((s) => ({
    id: `sample-${s.id}`,
    title: s.label,
    category: s.category,
    imageUrl: s.imageUrl,
    defaultSizeTier: 'small',
  }));

  const allItems = [...items, ...sampleShopItems];
  const categories = ['All', ...new Set(allItems.map((i) => i.category))];
  const filtered = allItems.filter((item) => {
    const matchCat = category === 'All' || item.category === category;
    const matchSearch =
      !search.trim() || item.title.toLowerCase().includes(search.trim().toLowerCase());
    return matchCat && matchSearch;
  });

  function toggleSelectSticker(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleSendSelectedToOrder() {
    const chosen = allItems.filter((item) => selectedIds.includes(item.id));
    if (!chosen.length) return;
    onSendToOrder?.(chosen);
    setSelectedIds([]);
  }

  function openQuickOrder(item) {
    const moq = catalog.settings?.normalMoq || 3;
    setSelectedItem(item);
    setSizeTier(item.defaultSizeTier || 'small');
    setFinish('glossy');
    setQuantity(moq);
    setNotes('');
    setError('');
  }

  async function handleQuickOrderSubmit(e) {
    e.preventDefault();
    if (!selectedItem) return;
    setOrdering(true);
    setError('');
    try {
      const response = await fetch(selectedItem.imageUrl);
      const blob = await response.blob();
      const formData = new FormData();
      formData.append('image', blob, `${selectedItem.title}.png`);
      formData.append('sizeTier', sizeTier);
      formData.append('finish', finish);
      formData.append('quantity', String(quantity));
      formData.append('notes', notes);

      const data = await apiRequest('/api/stickers', {
        method: 'POST',
        body: formData,
      });
      saveOrderCodes(data.sticker.shortCode);
      setSelectedItem(null);
      setSavedOrder(data.sticker);
    } catch (err) {
      setError(err.message);
    } finally {
      setOrdering(false);
    }
  }

  const quickPricing = computePrice(catalog, { sizeTier, finish, quantity });

  return (
    <div className="shop-page">
      <div className="card shop-hero">
        <div>
          <h1>Ktec Stickers Shop</h1>
          <p className="section-hint">
            Browse ready-made stickers uploaded by Ktec Stickers. Order directly or customize any design in the studio.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onGoToStudio}>
          <Icon name="Palette" size={16} />
          <span>Create Your Own Sticker</span>
        </button>
      </div>

      <div className="card shop-filters">
        <div className="chip-row">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${category === cat ? 'chip-active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="input-field search-input"
          placeholder="Search shop stickers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {selectedIds.length > 0 && (
        <div className="card shop-multi-bar">
          <span className="mono">
            <strong>{selectedIds.length}</strong> sticker(s) selected for multi-order
          </span>
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSelectedIds([])}
            >
              Clear
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSendSelectedToOrder}
            >
              <Icon name="PackageCheck" size={16} />
              <span>Send {selectedIds.length} to Order / Bulk →</span>
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card">
          <p className="mono">Loading Ktec Stickers shop...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <p className="mono">
            No shop stickers available yet. Create your own custom sticker in the Studio!
          </p>
        </div>
      ) : (
        <>
          <div className="shop-grid">
            {filtered.slice(0, visibleCount).map((item) => {
              const baseTier =
                catalog.sizeTiers.find((t) => t.id === item.defaultSizeTier) ||
                catalog.sizeTiers[0];
              const isSelected = selectedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`card shop-card ${isSelected ? 'shop-card-selected' : ''}`}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <label className="catalog-select-row">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectSticker(item.id)}
                    />
                    <span className="mono">Select for Multi-Order</span>
                  </label>
                  <div className="shop-img-wrap">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="shop-img protected-media"
                    />
                    <div className="preview-shield" aria-hidden="true" />
                  </div>
                  <div className="shop-card-body">
                    <span className="sample-cat mono">{item.category}</span>
                    <h3 className="shop-card-title">{item.title}</h3>
                    <span className="mono shop-card-price">
                      From KES {baseTier?.unitPriceKes || 20}
                    </span>
                  </div>
                  <div className="shop-card-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => openQuickOrder(item)}
                    >
                      <Icon name="ShoppingBag" size={15} />
                      <span>Order</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => onCustomizeSticker(item)}
                    >
                      <Icon name="Edit3" size={15} />
                      <span>Customize</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {filtered.length > visibleCount && (
            <div className="shop-load-more">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setVisibleCount((prev) => prev + 24)}
              >
                Load More Stickers ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      {selectedItem && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onContextMenu={(e) => e.preventDefault()}
        >
          <form className="card modal-card" onSubmit={handleQuickOrderSubmit}>
            <div className="modal-header">
              <h3>Order · {selectedItem.title}</h3>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedItem(null)}
              >
                <Icon name="X" size={16} />
              </button>
            </div>

            {error && <div className="alert-error">{error}</div>}

            <div className="share-preview">
              <img
                src={selectedItem.imageUrl}
                alt={selectedItem.title}
                draggable={false}
                className="protected-preview-img"
              />
              <div className="preview-watermark mono" aria-hidden="true">
                KTEC STICKERS
              </div>
              <div className="preview-shield" aria-hidden="true" />
            </div>

            <div className="control-group">
              <label className="control-label">Size</label>
              <select
                className="input-field"
                value={sizeTier}
                onChange={(e) => setSizeTier(e.target.value)}
              >
                {catalog.sizeTiers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.widthMm}×{t.heightMm}mm) — KES {t.unitPriceKes}
                  </option>
                ))}
              </select>
            </div>

            <div className="control-row">
              <div className="control-group">
                <label className="control-label">Finish</label>
                <select
                  className="input-field"
                  value={finish}
                  onChange={(e) => setFinish(e.target.value)}
                >
                  {catalog.finishes.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="control-group">
                <label className="control-label">
                  Quantity (Min {catalog.settings?.normalMoq || 3})
                </label>
                <input
                  type="number"
                  min={catalog.settings?.normalMoq || 3}
                  max="10000"
                  className="input-field mono"
                  value={quantity}
                  onChange={(e) => {
                    const moq = catalog.settings?.normalMoq || 3;
                    setQuantity(Math.max(moq, Number(e.target.value) || moq));
                  }}
                />
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">Specific Instructions (optional)</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Die-cut border, delivery note..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="total-footer">
              <div>
                <span className="total-label">Total</span>
                <div className="total-amount mono">
                  KES {quickPricing.totalPrice.toLocaleString('en-KE')}
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={ordering}>
                <Icon name="Send" size={16} />
                <span>{ordering ? 'Saving...' : 'Save & Share'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {savedOrder && (
        <ShareModal
          sticker={savedOrder}
          onClose={() => setSavedOrder(null)}
          onShared={(updated) => setSavedOrder(updated)}
        />
      )}
    </div>
  );
}
