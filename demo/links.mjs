import { findAsset } from './inspection.mjs';

export function inspectionLink(base, assetId) {
  if (!findAsset(assetId)) throw new Error('Unknown demo equipment.');
  const url = new URL('./', base);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Open FleetHound from a web server to make scannable QR labels.');
  }
  url.searchParams.set('equipment', assetId);
  url.hash = 'operator';
  return url;
}
