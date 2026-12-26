import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';

const CATEGORIES = ['Trending', 'Graffiti', 'Techie', 'Aesthetic', 'Normal'];

export function CatalogManager() {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Trending');
  const [defaultSizeTier, setDefaultSizeTier] = useState('small');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadCatalog() {
    try {
      const data = await apiRequest('/api/stickers/catalog');
      setItems(data.items || []);
    } catch (err) {
      setError(err.message);
    }
