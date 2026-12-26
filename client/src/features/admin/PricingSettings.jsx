import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';

export function PricingSettings() {
  const [sizeTiers, setSizeTiers] = useState([]);
  const [finishes, setFinishes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/stickers/pricing')
      .then((data) => {
        setSizeTiers(data.sizeTiers || []);
        setFinishes(data.finishes || []);
      })
      .catch((err) => setError(err.message));
  }, []);

  function updateTier(id, field, value) {
    setSizeTiers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)),
    );
  }
