import React from 'react';
import { CircleEllipsis, FileText, PlusSquare, ShoppingBag } from 'lucide-react';
import type { ErrandType } from '../core/types';

interface CategoryGlyphProps {
  type: ErrandType;
  size?: number;
  color?: string;
}

export const CategoryGlyph: React.FC<CategoryGlyphProps> = ({
  type,
  size = 24,
  color = '#FFFFFF',
}) => {
  const props = { size, color, strokeWidth: 2.1 };
  switch (type) {
    case 'groceries':
      return <ShoppingBag {...props} />;
    case 'pharmacy':
      return <PlusSquare {...props} />;
    case 'small_errand':
      return <FileText {...props} />;
    case 'other':
      return <CircleEllipsis {...props} />;
  }
};
