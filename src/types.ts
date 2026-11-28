export interface SiteSettings { id: number; default_theme: string; site_title: string; tagline: string; family_photo_1: string | null; family_photo_2: string | null }
export interface Album { id: string; title: string; description: string | null; category: string; event_date: string | null; cover_path: string | null; is_public: boolean }
export interface JourneyEvent { id: string; event_date: string; title: string; story: string | null }
export interface FanNote { id: string; name: string; city: string | null; message: string; status: string; created_at: string }
