import type { PermissionKey } from "./permissions";
export type TourStatus = "published" | "draft" | "inactive";

export type BookingStatus = "pending" | "confirmed" | "rejected" | "cancelled" | "completed";
export type BookingSource = "dashboard" | "public_website";
export type TourDepartureStatus = "active" | "inactive" | "cancelled";
export type DepartureBucket = "upcoming" | "near_full" | "full" | "cancelled" | "past";
export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded";
export type BookingPaymentType = "payment" | "refund";
export type NotificationType = "booking_request" | "departure_full" | "new_review";

export interface NotificationDTO {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface AgencyDTO {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string | null;
  secondaryColor: string | null;
  description: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  websiteUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OnboardingStatusDTO {
  step: number;
  completed: boolean;
}

export interface UserDTO {
  id: string;
  acentaId: string;
  firstName: string;
  lastName: string;
  email: string;
  /** "admin" is the agency's main manager (all permissions, team management);
   * "member" is a staff user limited to `permissions`. */
  role: "admin" | "member";
  /** Effective permissions — every permission for the main manager. */
  permissions: PermissionKey[];
  isActive: boolean;
  /** The user has clicked the link emailed to their address. */
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeamOverviewDTO {
  members: UserDTO[];
  /** The plan's user limit (null = unlimited) and how many active users count against it. */
  limit: number | null;
  activeCount: number;
  packageName: string | null;
}

export interface TourDTO {
  id: string;
  acentaId: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  location: string;
  categoryId: string;
  /** Resolved category name — always kept in sync with categoryId server-side. */
  category: string;
  pricePerPerson: number;
  currency: string;
  durationDays: number;
  durationNights: number;
  capacity: number;
  startDate: string;
  endDate: string;
  coverImageUrl: string | null;
  galleryImages: string[] | null;
  included: string | null;
  excluded: string | null;
  itinerary: string | null;
  importantInfo: string | null;
  status: TourStatus;
  /** Public storefront only: average of the published reviews (null/absent = none yet). */
  ratingAverage?: number | null;
  ratingCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TourCategoryDTO {
  id: string;
  name: string;
  tourCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TourDepartureDTO {
  id: string;
  tourId: string;
  startDate: string;
  endDate: string;
  capacity: number;
  adultPrice: number;
  childPrice: number;
  status: TourDepartureStatus;
  meetingPoint: string | null;
  bookedCount: number;
  remainingCapacity: number;
  createdAt: string;
  updatedAt: string;
}

export interface AgencyDepartureDTO extends TourDepartureDTO {
  tourName: string;
  tourSlug: string;
  bucket: DepartureBucket;
}

export type CustomerSource = "manual" | "website";

export interface CustomerDTO {
  id: string;
  acentaId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  city: string | null;
  source: CustomerSource | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomerStatsDTO {
  bookingCount: number;
  activeBookingCount: number;
  lastBookingAt: string | null;
  totalSpent: number;
}

export interface CustomerListItemDTO {
  customer: CustomerDTO;
  stats: CustomerStatsDTO;
  nextFollowUpAt: string | null;
}

export interface PaginatedCustomersDTO {
  items: CustomerListItemDTO[];
  total: number;
  page: number;
  pageSize: number;
}

export type CustomerSegment = "all" | "never_booked" | "has_booked" | "repeat" | "recent" | "dormant";

export interface DuplicateMatchDTO {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  matchedOn: "email" | "phone";
}

export type CustomerActivityKind = "manual" | "system";
export type CustomerActivityType =
  | "note"
  | "call"
  | "customer_replied"
  | "booking_created"
  | "booking_status_changed"
  | "task_created"
  | "task_completed";

export interface CustomerActivityDTO {
  id: string;
  customerId: string;
  kind: CustomerActivityKind;
  type: CustomerActivityType;
  title: string;
  description: string | null;
  eventAt: string;
  createdByUserId: string | null;
  createdByName: string | null;
  createdAt: string;
}

export type CustomerTaskPriority = "low" | "normal" | "high";
export type CustomerTaskStatus = "pending" | "completed" | "cancelled";

export interface CustomerTaskDTO {
  id: string;
  customerId: string;
  customerName?: string;
  title: string;
  description: string | null;
  dueAt: string;
  priority: CustomerTaskPriority;
  status: CustomerTaskStatus;
  createdByUserId: string;
  completedAt: string | null;
  createdAt: string;
}

export interface CustomerTaskSummaryDTO {
  overdue: number;
  today: number;
  upcoming: number;
}

export type DiscountType = "percentage" | "fixed";
export type CampaignStatus = "draft" | "active" | "paused" | "archived";
export type CampaignEffectiveStatus = "draft" | "scheduled" | "active" | "expired" | "paused" | "archived";

export interface CampaignDTO {
  id: string;
  name: string;
  description: string | null;
  shortPromoText: string | null;
  bannerImageUrl: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minimumAmount: number | null;
  startAt: string;
  endAt: string;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  appliesToAllTours: boolean;
  requiresCode: boolean;
  showOnPublicSite: boolean;
  showOnHomepageBanner: boolean;
  showDiscountTagOnCards: boolean;
  priority: number;
  terms: string | null;
  status: CampaignStatus;
  effectiveStatus: CampaignEffectiveStatus;
  tourCount: number;
  usageCount: number;
  attributedBookingCount: number;
  totalDiscountGiven: number;
  createdAt: string;
  updatedAt: string;
}

export interface DiscountCodeDTO {
  id: string;
  campaignId: string;
  code: string;
  isActive: boolean;
  startAt: string | null;
  endAt: string | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  createdAt: string;
}

export interface CampaignDetailDTO extends Omit<CampaignDTO, "tourCount"> {
  tourIds: string[];
  tours: { id: string; name: string; slug: string }[];
  usageCount: number;
  codes: DiscountCodeDTO[];
  usageHistory: {
    id: string;
    bookingReference: string | null;
    bookingStatus: string | null;
    amountBeforeDiscount: number;
    discountAmount: number;
    amountAfterDiscount: number;
    status: "applied" | "reversed";
    usedAt: string;
    reversedAt: string | null;
  }[];
}

export interface CampaignPerformanceDTO {
  campaignId: string;
  campaignName?: string;
  views: number;
  clicks: number;
  viewToClickRate: number | null;
  sessionsReachingTourView: number;
  attributedBookings: number;
  attributedSalesAmount: number;
  discountCodeUsageCount: number;
  totalDiscountGiven: number;
}

export interface PublicCampaignCardDTO {
  id: string;
  name: string;
  description: string | null;
  shortPromoText: string | null;
  bannerImageUrl: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minimumAmount: number | null;
  endAt: string;
  appliesToAllTours: boolean;
  requiresCode: boolean;
  terms: string | null;
  tours: { id: string; name: string; slug: string }[];
  publicCodes: string[];
}

export interface TourDisplayDiscountDTO {
  tourId: string;
  campaignId: string;
  campaignName: string;
  shortPromoText: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  endAt: string;
  requiresCode: boolean;
}

export interface DiscountPreviewDTO {
  campaignId: string;
  campaignName: string;
  discountAmount: number;
  amountBeforeDiscount: number;
  amountAfterDiscount: number;
}

export interface ConversionFunnelStageDTO {
  type: string;
  label: string;
  eventCount: number;
  sessionCount: number;
  conversionFromPrevious: number | null;
  dropOffFromPrevious: number | null;
}

export interface ConversionFunnelDTO {
  stages: ConversionFunnelStageDTO[];
  windowDescription: string;
}

export interface TourConversionRowDTO {
  tourId: string;
  tourName: string;
  views: number;
  formStarts: number;
  submits: number;
  successes: number;
  conversionRate: number | null;
}

export interface UtmSourceRowDTO {
  source: string;
  visits: number;
  tourViews: number;
  bookingStarts: number;
  successfulBookings: number;
  conversionRate: number | null;
}

export interface BookingDTO {
  id: string;
  acentaId: string;
  tourId: string;
  departureId: string | null;
  customerId: string;
  status: BookingStatus;
  participantCount: number;
  adultCount: number | null;
  childCount: number | null;
  adultPriceSnapshot: number | null;
  childPriceSnapshot: number | null;
  totalPrice: number;
  currency: string;
  reference: string;
  source: BookingSource;
  notes: string | null;
  paymentStatus: PaymentStatus;
  collectedAmount: number;
  /** 0 when no discount was applied. The pre-discount amount is always
   * totalPrice + discountAmount. */
  discountAmount: number;
  campaignId: string | null;
  discountCodeId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingStatusHistoryDTO {
  id: string;
  bookingId: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  note: string | null;
  createdAt: string;
}

export interface BookingPaymentDTO {
  id: string;
  bookingId: string;
  type: BookingPaymentType;
  amount: number;
  note: string | null;
  createdAt: string;
}

export type AgencyStatus = "active" | "suspended";
export type SubscriptionStatus = "trial" | "active" | "expired" | "cancelled";

/** A missing key — or `true` — means the feature is included; only an
 * explicit `false` locks it. */
export interface PackageFeatures {
  /** CSV export of reports. */
  reporting?: boolean;
  /** Premium Travel and Adventure Discovery design directions. */
  premiumDesigns?: boolean;
  /** Funnel, traffic-source, campaign and tour-conversion reports. */
  advancedReports?: boolean;
  /** Blog management in the dashboard (existing posts stay online). */
  blog?: boolean;
  /** The departure calendar page. */
  calendar?: boolean;
  /** Answering customer reviews in public. */
  reviewReplies?: boolean;
  /** Unlike the flags above, this one is OFF unless explicitly true: hides the
   * "made with Turventa" line from the agency's public site. */
  removeBranding?: boolean;
  [key: string]: boolean | undefined;
}

export interface PackageDTO {
  id: string;
  name: string;
  description: string | null;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  maxTours: number | null;
  maxUsers: number | null;
  maxCampaigns: number | null;
  maxBlogPosts: number | null;
  /** Storage included, in MB; null = unlimited. */
  maxStorageMb: number | null;
  customDomainEnabled: boolean;
  features: PackageFeatures;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OfferDiscountType = "percent" | "fixed_price";

/** The special price an agency currently holds (copied onto its subscription). */
export interface SubscriptionOfferDTO {
  name: string;
  discountType: OfferDiscountType;
  discountValue: number;
  /** null = valid on any plan. */
  packageId: string | null;
  /** null = no end. */
  endsAt: string | null;
}

export interface SubscriptionDTO {
  id: string;
  acentaId: string;
  status: SubscriptionStatus;
  trialStartsAt: string | null;
  trialEndsAt: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  package: PackageDTO | null;
  offer: SubscriptionOfferDTO | null;
  /** What the agency pays per month on its plan, offer included. */
  effectiveMonthlyPrice: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface SuperAdminDTO {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AdminAgencyListItemDTO {
  id: string;
  name: string;
  slug: string;
  email: string | null;
  status: AgencyStatus;
  onboardingCompleted: boolean;
  createdAt: string;
  subscriptionStatus: SubscriptionStatus | null;
  packageId: string | null;
  packageName: string | null;
  /** End of the trial (while on trial) or of the paid period; null if none. */
  subscriptionEndsAt: string | null;
}

/** How much of its storage allowance an agency has used. */
export interface StorageStatusDTO {
  usedBytes: number;
  /** null = unlimited. */
  limitBytes: number | null;
  /** Where the limit comes from: the agency's own override, its plan, or the platform default. */
  source: "agency" | "plan" | "default";
  /** What the plan alone allows (MB, null = unlimited). */
  planLimitMb: number | null;
  /** The platform team's override for this agency (MB), if any. */
  overrideMb: number | null;
}

export interface AgencyUsageDTO {
  storageBytes: number;
  tourCount: number;
  userCount: number;
  campaignCount: number;
  blogPostCount: number;
  bookingCount: number;
  lastActivityAt: string | null;
}

export interface AdminAgencyDetailDTO {
  agency: AgencyDTO & { status: AgencyStatus; suspendedAt: string | null; suspendedReason: string | null };
  subscription: SubscriptionDTO | null;
  usage: AgencyUsageDTO;
  storage: StorageStatusDTO;
  limits: {
    maxTours: number | null;
    maxUsers: number | null;
    maxCampaigns: number | null;
    maxBlogPosts: number | null;
    customDomainEnabled: boolean;
    features: PackageFeatures;
  };
}

export interface AdminOverviewDTO {
  totalAgencies: number;
  activeAgencies: number;
  suspendedAgencies: number;
  trialAgencies: number;
  activeSubscriptions: number;
  expiredSubscriptions: number;
  totalBookings: number;
  recentAgencies: AdminAgencyListItemDTO[];
  recentAuditLogs: AuditLogDTO[];
}

export interface AuditLogDTO {
  id: string;
  adminName: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  reason: string | null;
  changes: Record<string, unknown> | null;
  createdAt: string;
}

export interface PaginatedDTO<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// ---------------------------------------------------------------------------
// Website Studio
// ---------------------------------------------------------------------------

export type WebsiteDesignDirection = "premium_travel" | "modern_travel" | "adventure_discovery";
export type WebsiteButtonStyle = "rounded" | "pill" | "square";
export type WebsiteCornerRadius = "none" | "sm" | "md" | "lg" | "full";
export type WebsiteCardStyle = "flat" | "bordered" | "shadow";
export type WebsiteContentWidth = "narrow" | "normal" | "wide";
export type WebsiteSpacingDensity = "compact" | "comfortable" | "spacious";
export type WebsiteHeadingFont = "fraunces" | "playfair" | "inter";
export type WebsiteBodyFont = "inter" | "workSans";

export interface WebsiteTheme {
  designDirection: WebsiteDesignDirection;
  logoUrl: string | null;
  logoDarkUrl: string | null;
  faviconUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  headingTextColor: string;
  bodyTextColor: string;
  buttonStyle: WebsiteButtonStyle;
  cornerRadius: WebsiteCornerRadius;
  cardStyle: WebsiteCardStyle;
  contentWidth: WebsiteContentWidth;
  spacingDensity: WebsiteSpacingDensity;
  headingFont: WebsiteHeadingFont;
  bodyFont: WebsiteBodyFont;
}

export type WebsiteSectionType =
  | "hero"
  | "featured_tours"
  | "categories"
  | "destinations"
  | "promo"
  | "about"
  | "why_us"
  | "stats"
  | "gallery"
  | "faq"
  | "whatsapp_cta"
  | "contact"
  | "custom_content";

export interface HeroSectionConfig {
  heading: string;
  subheading: string;
  imageUrl: string | null;
  primaryButtonLabel: string;
  primaryButtonTarget: string;
  secondaryButtonLabel: string;
  secondaryButtonTarget: string;
  showSearch: boolean;
}

export interface FeaturedToursSectionConfig {
  heading: string;
  subheading: string;
  tourIds: string[];
  limit: number;
}

export interface CategoriesSectionConfig {
  heading: string;
}

export interface DestinationsSectionConfig {
  heading: string;
}

export interface PromoSectionConfig {
  heading: string;
  description: string;
  imageUrl: string | null;
  buttonLabel: string;
  buttonTarget: string;
}

export interface AboutSectionConfig {
  heading: string;
  body: string;
  imageUrl: string | null;
}

export interface WhyUsItem {
  title: string;
  description: string;
}

export interface WhyUsSectionConfig {
  heading: string;
  items: WhyUsItem[];
}

export interface StatItem {
  label: string;
  value: string;
}

export interface StatsSectionConfig {
  heading: string;
  items: StatItem[];
}

export interface GalleryImage {
  url: string;
  alt: string;
}

export interface GallerySectionConfig {
  heading: string;
  images: GalleryImage[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqSectionConfig {
  heading: string;
  items: FaqItem[];
}

export interface WhatsappCtaSectionConfig {
  heading: string;
  description: string;
}

export interface ContactSectionConfig {
  heading: string;
}

export interface CustomContentSectionConfig {
  heading: string;
  body: string;
  imageUrl: string | null;
  imagePosition: "left" | "right";
}

export type WebsiteSectionConfig =
  | HeroSectionConfig
  | FeaturedToursSectionConfig
  | CategoriesSectionConfig
  | DestinationsSectionConfig
  | PromoSectionConfig
  | AboutSectionConfig
  | WhyUsSectionConfig
  | StatsSectionConfig
  | GallerySectionConfig
  | FaqSectionConfig
  | WhatsappCtaSectionConfig
  | ContactSectionConfig
  | CustomContentSectionConfig;

export interface WebsiteSectionDTO {
  id: string;
  type: WebsiteSectionType;
  position: number;
  isVisible: boolean;
  config: WebsiteSectionConfig;
  createdAt: string;
  updatedAt: string;
}

export type WebsiteNavItemKind = "page" | "external";

export interface WebsiteNavItemDTO {
  id: string;
  label: string;
  kind: WebsiteNavItemKind;
  target: string;
  position: number;
  isVisible: boolean;
  isSystem: boolean;
}

export type WebsitePageType = "home" | "tours" | "about" | "contact";

export interface WebsitePageMetaDTO {
  pageType: WebsitePageType;
  seoTitle: string | null;
  seoDescription: string | null;
}

export type WebsiteStatus = "draft" | "published";

export interface WebsiteSettingsDTO {
  status: WebsiteStatus;
  theme: WebsiteTheme;
  hasUnpublishedChanges: boolean;
  lastSavedAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

export interface WebsiteStudioOverviewDTO {
  settings: WebsiteSettingsDTO;
  sectionCount: number;
  missingRequirements: string[];
}

export interface AssetDTO {
  id: string;
  url: string;
  altText: string | null;
  fileName: string;
  /** Size on disk, in bytes. */
  sizeBytes: number;
  usageCount: number;
  createdAt: string;
}

export interface PublishWebsiteResultDTO {
  status: WebsiteStatus;
  publishedAt: string;
}

// --- Blog -------------------------------------------------------------

/** "agency" = owned by one agency (their own public blog). "platform" =
 * TURVENTA's own corporate blog — never owned by, or editable from, any
 * agency account. Every blog DTO carries this so the client can always
 * tell which domain a post/category/tag belongs to. */
export type BlogScope = "agency" | "platform";

export type BlogPostStatus = "draft" | "scheduled" | "published" | "archived";

export interface BlogCategoryDTO {
  id: string;
  scope: BlogScope;
  name: string;
  slug: string;
  description: string | null;
  postCount: number;
}

export interface BlogTagDTO {
  id: string;
  scope: BlogScope;
  name: string;
  slug: string;
  postCount: number;
}

export interface BlogCategoryRefDTO {
  id: string;
  name: string;
  slug: string;
}

export interface BlogTagRefDTO {
  id: string;
  name: string;
  slug: string;
}

/** Lightweight shape for list views (no body). */
export interface BlogPostSummaryDTO {
  id: string;
  scope: BlogScope;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  status: BlogPostStatus;
  publishedAt: string | null;
  updatedAt: string;
  readMinutes: number;
  category: BlogCategoryRefDTO | null;
  tags: BlogTagRefDTO[];
}

/** Full shape for the editor and the public detail page. */
export interface BlogPostDTO extends BlogPostSummaryDTO {
  body: string;
  seoTitle: string | null;
  seoDescription: string | null;
  createdAt: string;
}

export interface BlogPostListResultDTO {
  items: BlogPostSummaryDTO[];
  total: number;
  page: number;
  pageSize: number;
}

/** How a plan relates to the one the agency is on, ordered by monthly price. */
export type BillingPlanRelation = "current" | "upgrade" | "downgrade";

export interface BillingPlanOptionDTO {
  package: PackageDTO;
  /** What this agency pays per month on this plan (offer applied). */
  price: number;
  /** The plan's regular price; differs from price when an offer applies. */
  listPrice: number;
  relation: BillingPlanRelation;
  /** Set when the plan can't be picked right now (e.g. usage exceeds its limits). */
  blockedReason: string | null;
}

/** What the agency's main manager sees on "Plan & Ödeme". */
export interface BillingOverviewDTO {
  subscription: {
    status: SubscriptionStatus;
    trialEndsAt: string | null;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    /** Whole days until the trial / paid period ends; 0 once it has passed. */
    daysRemaining: number | null;
    /** Length of the trial / paid period in days — for progress displays. */
    totalDays: number | null;
    offer: SubscriptionOfferDTO | null;
  } | null;
  currentPackage: PackageDTO | null;
  usage: { tourCount: number; userCount: number; campaignCount: number; blogPostCount: number; storageBytes: number };
  storage: StorageStatusDTO;
  plans: BillingPlanOptionDTO[];
  /** The next tier up from the current plan — the one the UI nudges towards. */
  nextPackage: PackageDTO | null;
  isTopPlan: boolean;
}

/** A discount an admin created: handed out by code, or set privately on one agency. */
export interface PlanOfferDTO {
  id: string;
  code: string | null;
  name: string;
  packageId: string | null;
  packageName: string | null;
  acentaId: string | null;
  agencyName: string | null;
  discountType: OfferDiscountType;
  discountValue: number;
  durationMonths: number | null;
  maxRedemptions: number | null;
  redeemedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  note: string | null;
  createdAt: string;
}

/** What typing a code shows before anything is committed. */
export interface OfferPreviewDTO {
  code: string;
  name: string;
  discountType: OfferDiscountType;
  discountValue: number;
  durationMonths: number | null;
  /** null = any plan. */
  packageId: string | null;
  prices: { packageId: string; packageName: string; listPrice: number; price: number }[];
}

export type DomainStatus = "available" | "taken" | "unknown";

export interface DomainSearchResultDTO {
  domain: string;
  tld: string;
  status: DomainStatus;
}

export interface DomainSearchDTO {
  /** The name that was actually searched, after cleaning up the input. */
  name: string;
  /** True when no name was typed and the agency's own name was used. */
  usedAgencyName: boolean;
  results: DomainSearchResultDTO[];
}

// --- Tour reviews -----------------------------------------------------------

export type TourReviewStatus = "published" | "hidden";

export interface TourRatingSummaryDTO {
  /** One decimal, e.g. 4.7; null while there are no reviews. */
  average: number | null;
  count: number;
  /** How many reviews gave each number of stars. */
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

/** A review as visitors see it: the author is shown as "Ayşe Y.". */
export interface PublicTourReviewDTO {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  authorName: string;
  /** The author had a confirmed/completed booking for this tour. */
  verifiedBooking: boolean;
  agencyReply: string | null;
  agencyRepliedAt: string | null;
  createdAt: string;
}

export interface OwnTourReviewDTO extends Omit<PublicTourReviewDTO, "authorName"> {
  status: TourReviewStatus;
}

export interface TourReviewsPageDTO {
  summary: TourRatingSummaryDTO;
  items: PublicTourReviewDTO[];
  page: number;
  pageSize: number;
  total: number;
}

/** A review in the agency dashboard, with who wrote it and which tour. */
export interface AgencyTourReviewDTO {
  id: string;
  tourId: string;
  tourName: string;
  tourSlug: string;
  customerName: string;
  customerEmail: string | null;
  rating: number;
  title: string | null;
  comment: string | null;
  status: TourReviewStatus;
  verifiedBooking: boolean;
  agencyReply: string | null;
  agencyRepliedAt: string | null;
  createdAt: string;
}
