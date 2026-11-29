export interface Booking {
  id: number;
  equipmentId: number;
  customerName: string;
  customerEmail: string;
  postalCode: string | null;
  city: string | null;
  state: string | null;
  startDate: string;
  endDate: string;
  totalCost: number;
}

export interface BookingRequest {
  equipmentId: number;
  customerName: string;
  customerEmail: string;
  postalCode?: string | null;
  city?: string | null;
  state?: string | null;
  startDate: string;
  endDate: string;
}
