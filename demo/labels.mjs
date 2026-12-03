import { ASSETS } from './inspection.mjs';
import { inspectionLink } from './links.mjs';

const labels = document.getElementById('labels');
const warning = document.getElementById('warning');
const printButton = document.getElementById('print');
const svgNS = 'http://www.w3.org/2000/svg';

function text(tag, value, className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function qrSvg(url, id) {
  const qr = globalThis.qrcode(0, 'M');
  qr.addData(url.href);
  qr.make();
  const width = qr.getModuleCount();
  const margin = 4;
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width + 2 * margin} ${width + 2 * margin}`);
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label', `QR code for ${id}`);
  svg.setAttribute('shape-rendering','crispEdges');
  const white = document.createElementNS(svgNS, 'rect');
  white.setAttribute('width','100%'); white.setAttribute('height','100%'); white.setAttribute('fill','#fff');
  svg.append(white);
  const black = document.createElementNS(svgNS, 'path');
  const data = [];
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      if (qr.isDark(y, x)) data.push(`M${x + margin},${y + margin}h1v1h-1z`);
    }
  }
  black.setAttribute('fill','#000'); black.setAttribute('d', data.join(''));
  svg.append(black);
  return svg;
}

try {
  for (const asset of ASSETS) {
    const url = inspectionLink(location.href, asset.id);
    const label = text('article', '', 'asset');
    const link = text('a', 'Open ' + asset.id + ' inspection', 'screen-only');
    link.href = url.href;
    label.append(text('strong','FleetHound · DEMO'),text('h2', asset.id + ' · ' + asset.name),
      text('p', asset.location),qrSvg(url, asset.id),link);
    labels.append(label);
  }
  printButton.disabled = false;
  printButton.addEventListener('click', () => window.print());
  if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
    warning.textContent = 'These labels point to this computer only. For a phone scan, open this page at a test address the phone can reach before printing.';
    warning.hidden = false;
  }
} catch (error) {
  labels.replaceChildren();
  warning.textContent = 'QR labels unavailable. ' + (error instanceof Error ? error.message : '');
  warning.hidden = false;
}
