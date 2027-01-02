import React from 'react';
import {
  Star, Trash2, Search, ShoppingCart, User, Filter, ArrowUpDown, Check,
  TriangleAlert, ChevronRight, Package, X, Building, Contact, MapPin,
  Receipt, Layers, LayoutGrid, Folder, Truck, Tag, Heart, Bookmark,
  FileText, Quote, List, RefreshCw,
} from 'lucide-react';

// Icon register lives in fixtures/registers/assets.csv (name/role/set/glyph/
// usage only). Artwork is supplied by the lucide-react package dependency at
// build time (Lucide ISC; Feather-derived subset MIT); no icon SVG is copied
// or vendored in this repository. See docs/ICON-GUIDE.md and
// THIRD-PARTY-NOTICES.md.
export const ICON_SET = 'lucide';
export const ICONS = {
  star: Star,
  trash: Trash2,
  search: Search,
  cart: ShoppingCart,
  user: User,
  filter: Filter,
  sort: ArrowUpDown,
  check: Check,
  alert: TriangleAlert,
  chevron: ChevronRight,
  box: Package,
  close: X,
  building: Building,
  contact: Contact,
  pin: MapPin,
  receipt: Receipt,
  layers: Layers,
  catalog: LayoutGrid,
  folder: Folder,
  truck: Truck,
  tag: Tag,
  heart: Heart,
  bookmark: Bookmark,
  file: FileText,
  quote: Quote,
  list: List,
  repeat: RefreshCw,
};

export function IconSprite() {
  // No local sprite is shipped; icons are rendered from the lucide-react package.
  return null;
}

export function Icon({ name, size = 16 }) {
  const Glyph = ICONS[name];
  if (!Glyph) return null;
  return (
    <Glyph data-icon={name} width={size} height={size} strokeWidth={2}
      aria-hidden="true" focusable="false"
      style={{ flex: '0 0 auto', verticalAlign: '-3px' }} />
  );
}

export default Icon;
