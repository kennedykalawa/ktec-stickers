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
