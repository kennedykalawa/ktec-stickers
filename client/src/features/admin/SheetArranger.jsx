import { useRef, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const SCREEN_PX_PER_MM = 2.3;
const PRINT_300DPI_PX_PER_MM = 300 / 25.4;

export function autoPackItems(items, marginMm = 2, gapMm = 1.5, maxPerPage = 0) {
  let cursorX = marginMm;
  let cursorY = marginMm;
  let rowHeight = 0;
  let countOnPage = 0;
  let pageIndex = 0;

  return items.map((item) => {
    const w = item.rotationDeg % 180 === 0 ? item.widthMm : item.heightMm;
    const h = item.rotationDeg % 180 === 0 ? item.heightMm : item.widthMm;

    if (maxPerPage > 0 && countOnPage >= maxPerPage) {
      pageIndex += 1;
      countOnPage = 0;
      cursorX = marginMm;
      cursorY = marginMm;
      rowHeight = 0;
    }

    if (cursorX + w + marginMm > A4_WIDTH_MM) {
      cursorX = marginMm;
      cursorY += rowHeight + gapMm;
      rowHeight = 0;
    }

    if (cursorY + h + marginMm > A4_HEIGHT_MM) {
