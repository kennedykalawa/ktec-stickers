import { Icon } from '../../shared/icons.jsx';

export function PriceBar({
  catalog,
  sizeTier,
  finish,
  quantity,
  customerName,
  customerPhone,
  notes,
  pricing,
  saving,
  onChangeSize,
  onChangeFinish,
  onChangeQuantity,
  onChangeCustomerName,
  onChangeCustomerPhone,
  onChangeNotes,
  onPreviewPrint,
  onAddToBag,
  onSave,
}) {
  return (
    <div className="card price-panel">
      <div className="control-group">
        <label className="control-label">1. Sticker Size</label>
        <div className="tier-grid">
