const defaultTileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

export const mapTileUrl = import.meta.env.VITE_MAP_TILE_URL || defaultTileUrl;
export const mapAttribution =
  import.meta.env.VITE_MAP_ATTRIBUTION || '&copy; OpenStreetMap contributors';
