import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { renderStickerToCanvas, getCanvasDimensions } from '../studio/StickerCanvas.jsx';

export function AdminStickerEditor({ sticker, onClose, onSaved }) {
  const [matchImageAspect, setMatchImageAspect] = useState(true);
  const [design, setDesign] = useState(
    () =>
      sticker.canvasJson || {
        shape: 'square',
        bgType: 'transparent',
        bgColor: '#ffffff',
        bgColor2: '#e2e8f0',
        borderWidth: 0,
        borderColor: '#ffffff',
        imageScale: 1,
        imageRotation: 0,
        imageOffsetX: 0,
        imageOffsetY: 0,
        flipX: false,
        flipY: false,
        brightness: 100,
        contrast: 100,
        grayscale: false,
        text: '',
        fontFamily: "'DM Sans', sans-serif",
        fontSize: 32,
        textColor: '#ffffff',
        textOutlineWidth: 3,
        textOutlineColor: '#0f172a',
        textOffsetX: 0,
        textOffsetY: 0,
        textRotation: 0,
      },
  );
  const [baseImg, setBaseImg] = useState(null);
  const [bgImg, setBgImg] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canvasRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setBaseImg(img);
    img.src = sticker.imageUrl;
  }, [sticker.imageUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const tier = { widthMm: sticker.widthMm, heightMm: sticker.heightMm };
    const { width, height } = getCanvasDimensions(tier, baseImg, matchImageAspect, 260);
    canvas.width = width;
    canvas.height = height;
    renderStickerToCanvas(canvas, design, baseImg, 1, bgImg);
  }, [design, baseImg, bgImg, sticker, matchImageAspect]);

  function updateDesign(patch) {
    setDesign((prev) => ({ ...prev, ...patch }));
  }

  function handleUploadReplace(e, isBackground = false) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        if (isBackground) {
          setBgImg(img);
          updateDesign({ bgType: 'image' });
        } else {
