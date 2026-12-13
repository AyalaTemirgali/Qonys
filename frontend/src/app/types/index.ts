export type UserRole =
  | "owner"
  | "seeker"
  | "moderator";

export interface User {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  avatar_url?: string | null;
}

export interface Property {
  id: string;
  owner_id: string;
  title: string;
  description: string;

  deal_type: "rent" | "sale";

  property_type:
    | "apartment"
    | "house"
    | "commercial"
    | "land";

  price: number | string;
  currency: string;

  city: string;
  district: string | null;
  address: string;

  rooms: number | null;
  area: number | string;
  floor: number | null;
  total_floors: number | null;

  latitude: number;
  longitude: number;

  status:
    | "pending"
    | "approved"
    | "rejected"
    | "archived";

  photos?: PropertyPhoto[];

  created_at: string;
}

export interface PropertyPhoto {
  id: string;
  property_id: string;
  object_key: string;
  url?: string;
  is_cover: boolean;
  sort_order: number;
}

export interface AuthResponse {
  message: string;
  user: User;
  accessToken: string;
}

