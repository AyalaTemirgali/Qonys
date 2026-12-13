export type UserRole = "owner" | "seeker" | "moderator";

export interface User {
  id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  avatar_url?: string | null;
  created_at?: string;
}

export interface AuthResponse {
  message?: string;
  accessToken: string;
  user: User;
}

export type PropertyStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "archived";

export type DealType = "rent" | "sale";

export type PropertyType =
  | "apartment"
  | "house"
  | "commercial"
  | "land";

export interface Property {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  deal_type: DealType;
  property_type: PropertyType;
  price: string | number;
  currency: string;
  city: string;
  district: string | null;
  address: string;
  rooms: number | null;
  area: string | number;
  floor: number | null;
  total_floors: number | null;
  year_built: number | null;
  status: PropertyStatus;
  views_count: number;
  latitude: number;
  longitude: number;
  created_at: string;
  updated_at: string;
  rejection_reason?: string | null;
  moderated_at?: string | null;
}

export interface PropertiesResponse {
  data: Property[];

  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}