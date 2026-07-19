import React from 'react';
import * as Lucide from 'lucide-react-native';

interface CategoryIconProps {
  name: string;
  color: string;
  size?: number;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ name, color, size = 24 }) => {
  // Resolve lucide icons dynamically
  const IconComponent = (Lucide as any)[name] || Lucide.DollarSign;
  return <IconComponent color={color} size={size} />;
};
