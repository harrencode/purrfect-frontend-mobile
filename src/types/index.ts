export type User = {
  id: number | string;
  email: string;
  name?: string;
  profile_photo_url?: string | null; 
};

export type AuthResponse = {
  access_token: string;
  token_type: string;
  user: User;
};

export type Pet = {
  id: number | string;
  name: string;
  species?: string;
  breed?: string;
  age?: number;
  gender?: string;
  distance_km?: number;
  description?: string;
  image_url?: string | null;
};
