import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';

export function PricingSettings() {
  const [sizeTiers, setSizeTiers] = useState([]);
  const [finishes, setFinishes] = useState([]);
  const [settings, setSettings] = useState({
    normalMoq: 3,
    bulkMoq: 50,
    bulkDiscount50: 10,
    bulkDiscount100: 15,
    bulkDiscount250: 25,
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/stickers/pricing')
      .then((data) => {
        setSizeTiers(data.sizeTiers || []);
        setFinishes(data.finishes || []);
        if (data.settings) setSettings(data.settings);
      })
      .catch((err) => setError(err.message));
  }, []);

  function updateTier(id, field, value) {
    setSizeTiers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)),
    );
  }

  function updateFinish(id, field, value) {
    setFinishes((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [field]: value } : f)),
    );
  }

  function updateSetting(field, value) {
    setSettings((prev) => ({ ...prev, [field]: Number(value) || 0 }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const data = await apiRequest('/api/stickers/pricing', {
        method: 'PUT',
        body: JSON.stringify({ sizeTiers, finishes, settings }),
      });
      setSizeTiers(data.sizeTiers);
      setFinishes(data.finishes);
      if (data.settings) setSettings(data.settings);
      setMessage('Pricing & MOQ rules updated! Customers will see the new rules immediately.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card pricing-settings-card" onSubmit={handleSave}>
      <div className="admin-title-row">
        <h3>Dynamic Pricing, MOQ &amp; Bulk Discounts (KES)</h3>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Icon name="Save" size={16} />
          <span>{saving ? 'Saving...' : 'Save Pricing & MOQ'}</span>
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {message && <div className="sheet-notice mono">{message}</div>}

      <div className="pricing-tables">
        <div>
          <h4>Minimum Order Quantities (MOQ) &amp; Bulk Discounts</h4>
          <div className="pricing-grid">
            <div className="pricing-row-card">
              <strong className="mono">Order Limits (MOQ)</strong>
              <label className="control-label">
                Normal User MOQ
                <input
                  type="number"
                  min="1"
                  max="100"
                  className="input-field mono"
                  value={settings.normalMoq}
                  onChange={(e) => updateSetting('normalMoq', e.target.value)}
                />
              </label>
              <label className="control-label">
                Organization / Bulk MOQ
                <input
                  type="number"
                  min="5"
                  max="1000"
                  className="input-field mono"
                  value={settings.bulkMoq}
                  onChange={(e) => updateSetting('bulkMoq', e.target.value)}
                />
              </label>
            </div>
            <div className="pricing-row-card">
              <strong className="mono">Bulk Discounts (%)</strong>
              <label className="control-label">
                At Bulk MOQ+ (%)
                <input
                  type="number"
                  min="0"
                  max="70"
                  className="input-field mono"
                  value={settings.bulkDiscount50}
                  onChange={(e) => updateSetting('bulkDiscount50', e.target.value)}
                />
              </label>
              <label className="control-label">
                100+ Stickers (%)
                <input
                  type="number"
                  min="0"
                  max="70"
                  className="input-field mono"
                  value={settings.bulkDiscount100}
                  onChange={(e) => updateSetting('bulkDiscount100', e.target.value)}
                />
              </label>
              <label className="control-label">
                250+ Stickers (%)
                <input
                  type="number"
                  min="0"
                  max="70"
                  className="input-field mono"
                  value={settings.bulkDiscount250}
                  onChange={(e) => updateSetting('bulkDiscount250', e.target.value)}
                />
              </label>
            </div>
          </div>
        </div>

        <div>
          <h4>Size Tiers</h4>
          <div className="pricing-grid">
            {sizeTiers.map((tier) => (
              <div key={tier.id} className="pricing-row-card">
                <strong className="mono">{tier.id}</strong>
                <label className="control-label">
                  Label
                  <input
                    type="text"
                    className="input-field"
                    value={tier.label}
                    onChange={(e) => updateTier(tier.id, 'label', e.target.value)}
                  />
                </label>
                <label className="control-label">
                  Width (mm)
                  <input
                    type="number"
                    min="10"
                    className="input-field mono"
                    value={tier.widthMm}
                    onChange={(e) => updateTier(tier.id, 'widthMm', Number(e.target.value))}
                  />
                </label>
                <label className="control-label">
                  Height (mm)
                  <input
                    type="number"
                    min="10"
                    className="input-field mono"
                    value={tier.heightMm}
                    onChange={(e) => updateTier(tier.id, 'heightMm', Number(e.target.value))}
                  />
                </label>
                <label className="control-label">
                  Price (KES)
                  <input
                    type="number"
                    min="1"
                    className="input-field mono"
                    value={tier.unitPriceKes}
                    onChange={(e) => updateTier(tier.id, 'unitPriceKes', Number(e.target.value))}
                  />
                </label>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4>Material Finishes</h4>
          <div className="pricing-grid">
            {finishes.map((f) => (
              <div key={f.id} className="pricing-row-card">
                <strong className="mono">{f.id}</strong>
                <label className="control-label">
                  Label
                  <input
                    type="text"
                    className="input-field"
                    value={f.label}
                    onChange={(e) => updateFinish(f.id, 'label', e.target.value)}
                  />
                </label>
                <label className="control-label">
                  Extra per sticker (KES)
                  <input
                    type="number"
                    min="0"
                    className="input-field mono"
                    value={f.extraPerUnitKes}
                    onChange={(e) =>
                      updateFinish(f.id, 'extraPerUnitKes', Number(e.target.value))
                    }
                  />
                </label>
              </div>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
}
