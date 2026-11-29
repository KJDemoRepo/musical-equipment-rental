export interface Equipment {
  id: number;
  name: string;
  category: string;
  brand: string | null;
  dailyRate: number;
  description: string | null;
}

export type EquipmentRequest = Omit<Equipment, 'id'>;
