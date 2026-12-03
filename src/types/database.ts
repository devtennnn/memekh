// Hand-written row types matching supabase/migrations. Regenerate with:
//   npx supabase gen types typescript --project-id <ref> > src/types/supabase.generated.ts
export type UserRole = "user" | "moderator" | "admin";
export type MemeStatus = "published" | "hidden" | "removed";
export type ReactionKind = "like" | "laugh";
export type BattleStatus = "draft" | "active" | "ended";
export type ReportStatus = "pending" | "resolved" | "dismissed";
export type ContentLang = "km" | "en";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  role: UserRole;
  is_banned: boolean;
  interests: string[];
  onboarded_at: string | null;
  created_at: string;
}
export interface Category {
  id: string;
  name: string;
  name_km: string | null;
  slug: string;
  description: string;
  created_at: string;
}
export interface MemeTemplate {
  id: string;
  title: string;
  image_url: string;
  category_id: string | null;
  language: ContentLang;
  is_active: boolean;
  created_at: string;
}
export interface Meme {
  id: string;
  user_id: string;
  title: string;
  image_url: string;
  thumbnail_url: string | null;
  category_id: string | null;
  language: ContentLang;
  status: MemeStatus;
  views: number;
  created_at: string;
  updated_at: string;
}
/** Row returned by the list_memes() RPC (published memes + public stats). */
export interface MemeCardData {
  id: string;
  user_id: string;
  title: string;
  image_url: string;
  thumbnail_url: string | null;
  category_id: string | null;
  language: ContentLang;
  views: number;
  created_at: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  category_slug: string | null;
  category_name: string | null;
  category_name_km: string | null;
  like_count: number;
  laugh_count: number;
  comment_count: number;
  score: number;
  /** true for built-in sample content shown when Supabase is not configured */
  isDemo?: boolean;
}
export interface Comment {
  id: string;
  user_id: string;
  meme_id: string;
  content: string;
  created_at: string;
}
export interface Battle {
  id: string;
  title: string;
  description: string;
  start_at: string;
  end_at: string;
  status: BattleStatus;
  created_at: string;
}
export interface LeaderboardRow {
  meme_id: string;
  title: string;
  image_url: string;
  thumbnail_url: string | null;
  user_id: string;
  username: string;
  display_name: string;
  votes: number;
}
export interface Report {
  id: string;
  reporter_id: string;
  meme_id: string;
  reason: string;
  status: ReportStatus;
  created_at: string;
}
export interface SiteStats {
  members: number;
  memes: number;
  comments: number;
  reactions: number;
}
export interface TopCreator {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  meme_count: number;
  reaction_count: number;
}

export type NotificationType = "follow" | "comment" | "reaction";
export interface NotificationRow {
  id: string;
  type: NotificationType;
  detail: string | null;
  meme_id: string | null;
  created_at: string;
  read_at: string | null;
  actor: { username: string; display_name: string; avatar_url: string | null } | null;
  meme: { id: string; title: string; thumbnail_url: string | null; image_url: string } | null;
}
