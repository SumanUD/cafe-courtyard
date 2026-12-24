export interface Dish {
  id: string;
  slug: string;
  name: string;
  category: string;
  tagline: string;
  image: string;
  gallery: string[];
  story: string;
  origin: string;
  ingredients: string[];
  method: string[];
  chefNotes: string;
  chefName: string;
  pairings: string[];
  dietary: string[];
  prepTime: string;
  cookTime: string;
  serves: string;
  difficulty: "" | "Easy" | "Medium" | "Challenging";
  spiceLevel: number;
  price: string;
  relatedStorySlug: string;
  featured: boolean;
  isPublished: boolean;
  sortOrder: number;
  seoTitle: string;
  seoDescription: string;
  createdAt: string;
}

export interface GalleryCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface GalleryItem {
  id: string;
  title: string;
  description: string;
  image: string;
  categoryId: string | null;
  category: string | null;
  featured: boolean;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface GalleryData {
  categories: GalleryCategory[];
  items: GalleryItem[];
}

export interface Discussion {
  id: string;
  title: string;
  prompt: string;
  category: string;
  image: string;
  author: string;
  isFeatured: boolean;
  isOpen: boolean;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  commentCount: number;
}

export interface AdminDiscussion extends Discussion {
  pendingCount: number;
  rejectedCount: number;
}

export interface PublicComment {
  id: string;
  name: string;
  comment: string;
  createdAt: string;
}

export type CommentStatus = "pending" | "approved" | "rejected";

export interface AdminComment extends PublicComment {
  discussionId: string;
  discussionTitle: string;
  email: string;
  status: CommentStatus;
}

export interface PollOption {
  id: string;
  label: string;
  description: string;
  image: string;
  votes: number;
}

export interface Poll {
  id: string;
  question: string;
  description: string;
  isActive: boolean;
  endsAt: string | null;
  createdAt: string;
  isClosed: boolean;
  options: PollOption[];
  totalVotes: number;
}

export interface PollVote {
  id: string;
  name: string;
  email: string;
  phone: string;
  option: string;
  createdAt: string;
}

export interface AdminStats {
  publishedArticles: number;
  draftArticles: number;
  publishedDishes: number;
  totalDishes: number;
  galleryImages: number;
  galleryCategories: number;
  liveDiscussions: number;
  pendingComments: number;
  approvedComments: number;
  unreadMessages: number;
  activePollVotes: number;
}
