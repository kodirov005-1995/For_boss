import {
  Door,
  DoorOpen,
  Fire,
  GridFour,
  Wall,
  Warehouse,
  Wrench,
} from '@phosphor-icons/react';
import type { OrderCategory } from '../types/order';

interface CategoryIconProps {
  category: OrderCategory;
  size?: number;
  className?: string;
}

export function CategoryIcon({ category, size = 18, className = '' }: CategoryIconProps) {
  switch (category) {
    case 'pechka':
      return <Fire size={size} weight="bold" className={className} />;
    case 'panjara':
      return <GridFour size={size} weight="bold" className={className} />;
    case 'darvoza':
      return <Door size={size} weight="bold" className={className} />;
    case 'naves':
      return <Warehouse size={size} weight="bold" className={className} />;
    case 'eshik':
      return <DoorOpen size={size} weight="bold" className={className} />;
    case 'zabor':
      return <Wall size={size} weight="bold" className={className} />;
    default:
      return <Wrench size={size} weight="bold" className={className} />;
  }
}

export const ALL_CATEGORIES: OrderCategory[] = [
  'pechka',
  'panjara',
  'darvoza',
  'naves',
  'eshik',
  'zabor',
  'boshqa',
];
