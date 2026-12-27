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
