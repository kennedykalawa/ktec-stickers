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
  }

  useEffect(() => {
    loadCatalog();
  }, []);

  function handleFilesSelected(e) {
    const selected = Array.from(e.target.files || []).filter((f) =>
      f.type.startsWith('image/'),
    );
    if (!selected.length) {
      setError('No valid image files found in selection.');
      return;
    }
    setError('');
    setFiles(selected);
  }

  async function handleUpload(e) {
    e.preventDefault();
    if (!files.length) {
      setError('Please choose one or more sticker images or a folder.');
      return;
    }
    setUploading(true);
    setError('');
    setMessage('');
    let uploadedCount = 0;

    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        setProgress(`Uploading ${i + 1} / ${files.length}...`);
        const formData = new FormData();
        formData.append('image', file);
        const derivedTitle =
          files.length === 1 && title.trim()
            ? title.trim()
            : file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        formData.append('title', derivedTitle);
        formData.append('category', category);
        formData.append('defaultSizeTier', defaultSizeTier);

        await apiRequest('/api/stickers/catalog', {
          method: 'POST',
          body: formData,
        });
        uploadedCount += 1;
      }

      setTitle('');
      setFiles([]);
      setProgress('');
      setMessage(`Published ${uploadedCount} sticker(s) to Ktec Stickers shop!`);
      loadCatalog();
    } catch (err) {
      setError(`${err.message} (${uploadedCount} uploaded before error)`);
    } finally {
      setUploading(false);
      setProgress('');
    }
  }

  async function handleDelete(id) {
    try {
      await apiRequest(`/api/stickers/catalog/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="catalog-manager">
      <form className="card catalog-upload-card" onSubmit={handleUpload}>
        <h3>Upload Stickers or Folder for Customers to View &amp; Order</h3>
        {error && <div className="alert-error">{error}</div>}
        {message && <div className="sheet-notice mono">{message}</div>}

        <div className="control-row">
          <div className="control-group">
            <label className="control-label">Title (used for single upload; filename used for batch)</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Nairobi Graffiti Crown"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="control-group">
            <label className="control-label">Category</label>
            <select
              className="input-field"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="control-group">
            <label className="control-label">Default Size</label>
            <select
              className="input-field"
              value={defaultSizeTier}
              onChange={(e) => setDefaultSizeTier(e.target.value)}
            >
              <option value="small">Smallest</option>
              <option value="medium">Medium</option>
              <option value="half_a4">Half A4</option>
              <option value="a4">Full A4</option>
            </select>
          </div>
        </div>

        <div className="header-actions">
          <label className="btn btn-secondary upload-btn">
            <Icon name="Upload" size={16} />
            <span>Choose Stickers (Multiple)</span>
            <input
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={handleFilesSelected}
            />
          </label>
          <label className="btn btn-secondary upload-btn">
            <Icon name="FolderUp" size={16} />
            <span>Choose Folder</span>
            <input
              type="file"
              accept="image/*"
              multiple
              webkitdirectory=""
              directory=""
              hidden
              onChange={handleFilesSelected}
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={uploading || !files.length}>
            <Icon name="PlusCircle" size={16} />
            <span>
              {uploading
                ? progress || 'Publishing...'
                : files.length
                  ? `Publish ${files.length} Sticker(s)`
                  : 'Publish to Shop'}
            </span>
          </button>
        </div>

        {files.length > 0 && (
          <p className="mono section-hint">
            Selected {files.length} image(s): {files.slice(0, 4).map((f) => f.name).join(', ')}
            {files.length > 4 ? ` +${files.length - 4} more` : ''}
          </p>
        )}
      </form>

      <div className="card">
        <h3>Published Shop Stickers ({items.length})</h3>
        {items.length === 0 ? (
          <p className="mono section-hint">No admin stickers uploaded yet.</p>
        ) : (
          <div className="catalog-grid">
            {items.map((item) => (
              <div key={item.id} className="catalog-item-card">
                <img src={item.imageUrl} alt={item.title} className="catalog-item-img" />
                <div className="catalog-item-meta">
                  <strong>{item.title}</strong>
                  <span className="mono section-hint">
                    {item.category} · {item.defaultSizeTier}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleDelete(item.id)}
                >
                  <Icon name="Trash2" size={14} />
                  <span>Remove</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
