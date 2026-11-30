import React from 'react';
import { Cross, FileText, HandHeart, ShoppingBasket } from 'lucide-react';
import { ERRAND_COPY } from '../core/l10n';
import type { ErrandType } from '../core/types';

interface ErrandIconProps {
  type: ErrandType;
  size?: number;
  circleSize?: number;
}

export const ErrandIcon: React.FC<ErrandIconProps> = ({
  type,
  size = 24,
  circleSize = 48,
}) => {
  const meta = ERRAND_COPY[type];

  const renderGlyph = () => {
    switch (type) {
      case 'groceries':
        return <ShoppingBasket size={size} color={meta.color} strokeWidth={2.2} />;
      case 'pharmacy':
        return <Cross size={size} color={meta.color} strokeWidth={2.4} />;
      case 'small_errand':
        return <FileText size={size} color={meta.color} strokeWidth={2.2} />;
      case 'other':
        return <HandHeart size={size} color={meta.color} strokeWidth={2.2} />;
    }
  };

  return (
    <div
      className="errand-icon-circle"
      style={{
        width: circleSize,
        height: circleSize,
        backgroundColor: meta.softBg,
      }}
    >
      {renderGlyph()}
    </div>
  );
};
