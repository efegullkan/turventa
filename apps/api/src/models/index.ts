import { sequelize } from "../config/database";
import { Agency } from "./agency.model";
import { User } from "./user.model";
import { Tour } from "./tour.model";
import { TourCategory } from "./tour-category.model";
import { TourDeparture } from "./tour-departure.model";
import { Customer } from "./customer.model";
import { CustomerActivity } from "./customer-activity.model";
import { CustomerTask } from "./customer-task.model";
import { FavoriteTour } from "./favorite-tour.model";
import { Booking } from "./booking.model";
import { BookingStatusHistory } from "./booking-status-history.model";
import { BookingPayment } from "./booking-payment.model";
import { SuperAdmin } from "./super-admin.model";
import { Package } from "./package.model";
import { Subscription } from "./subscription.model";
import { PlanOffer } from "./plan-offer.model";
import { DemoSite } from "./demo-site.model";
import { AuditLog } from "./audit-log.model";
import { AuthToken } from "./auth-token.model";
import { TourReview } from "./tour-review.model";
import { Notification } from "./notification.model";
import { WebsiteSettings } from "./website-settings.model";
import { WebsiteSection } from "./website-section.model";
import { WebsiteNavItem } from "./website-nav-item.model";
import { WebsitePageMeta } from "./website-page-meta.model";
import { Asset } from "./asset.model";
import { BlogCategory } from "./blog-category.model";
import { BlogTag } from "./blog-tag.model";
import { BlogPost } from "./blog-post.model";
import { BlogPostTag } from "./blog-post-tag.model";
import { Campaign } from "./campaign.model";
import { CampaignTour } from "./campaign-tour.model";
import { DiscountCode } from "./discount-code.model";
import { DiscountUsage } from "./discount-usage.model";
import { AnalyticsEvent } from "./analytics-event.model";

Agency.hasMany(User, { foreignKey: "acentaId", as: "users" });
User.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(Tour, { foreignKey: "acentaId", as: "tours" });
Tour.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(TourCategory, { foreignKey: "acentaId", as: "tourCategories" });
TourCategory.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });
TourCategory.hasMany(Tour, { foreignKey: "categoryId", as: "tours" });
Tour.belongsTo(TourCategory, { foreignKey: "categoryId", as: "category" });

Agency.hasMany(Customer, { foreignKey: "acentaId", as: "customers" });
Customer.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(Booking, { foreignKey: "acentaId", as: "bookings" });
Booking.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Tour.hasMany(Booking, { foreignKey: "tourId", as: "bookings" });
Tour.hasMany(TourReview, { foreignKey: "tourId", as: "reviews" });
TourReview.belongsTo(Tour, { foreignKey: "tourId", as: "tour" });
Customer.hasMany(TourReview, { foreignKey: "customerId", as: "reviews" });
TourReview.belongsTo(Customer, { foreignKey: "customerId", as: "customer" });
Booking.belongsTo(Tour, { foreignKey: "tourId", as: "tour" });

Tour.hasMany(TourDeparture, { foreignKey: "tourId", as: "departures" });
TourDeparture.belongsTo(Tour, { foreignKey: "tourId", as: "tour" });

TourDeparture.hasMany(Booking, { foreignKey: "departureId", as: "bookings" });
Booking.belongsTo(TourDeparture, { foreignKey: "departureId", as: "departure" });

Customer.hasMany(Booking, { foreignKey: "customerId", as: "bookings" });
Booking.belongsTo(Customer, { foreignKey: "customerId", as: "customer" });

Agency.hasMany(FavoriteTour, { foreignKey: "acentaId", as: "favoriteTours" });
FavoriteTour.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });
Customer.hasMany(FavoriteTour, { foreignKey: "customerId", as: "favoriteTours" });
FavoriteTour.belongsTo(Customer, { foreignKey: "customerId", as: "customer" });
Tour.hasMany(FavoriteTour, { foreignKey: "tourId", as: "favoritedBy" });
FavoriteTour.belongsTo(Tour, { foreignKey: "tourId", as: "tour" });

Booking.hasMany(BookingStatusHistory, { foreignKey: "bookingId", as: "statusHistory" });
BookingStatusHistory.belongsTo(Booking, { foreignKey: "bookingId", as: "booking" });
BookingStatusHistory.belongsTo(User, { foreignKey: "changedByUserId", as: "changedBy" });

Booking.hasMany(BookingPayment, { foreignKey: "bookingId", as: "payments" });
BookingPayment.belongsTo(Booking, { foreignKey: "bookingId", as: "booking" });
BookingPayment.belongsTo(User, { foreignKey: "createdByUserId", as: "createdBy" });

Agency.hasOne(Subscription, { foreignKey: "acentaId", as: "subscription" });
Subscription.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Package.hasMany(Subscription, { foreignKey: "packageId", as: "subscriptions" });
Subscription.belongsTo(Package, { foreignKey: "packageId", as: "package" });
PlanOffer.belongsTo(Package, { foreignKey: "packageId", as: "package" });
PlanOffer.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasOne(WebsiteSettings, { foreignKey: "acentaId", as: "websiteSettings" });
WebsiteSettings.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(WebsiteSection, { foreignKey: "acentaId", as: "websiteSections" });
WebsiteSection.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(WebsiteNavItem, { foreignKey: "acentaId", as: "websiteNavItems" });
WebsiteNavItem.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(WebsitePageMeta, { foreignKey: "acentaId", as: "websitePageMeta" });
WebsitePageMeta.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(Asset, { foreignKey: "acentaId", as: "assets" });
Asset.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(Notification, { foreignKey: "acentaId", as: "notifications" });
Notification.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(CustomerActivity, { foreignKey: "acentaId", as: "customerActivities" });
CustomerActivity.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });
Customer.hasMany(CustomerActivity, { foreignKey: "customerId", as: "activities" });
CustomerActivity.belongsTo(Customer, { foreignKey: "customerId", as: "customer" });
CustomerActivity.belongsTo(User, { foreignKey: "createdByUserId", as: "createdBy" });

Agency.hasMany(CustomerTask, { foreignKey: "acentaId", as: "customerTasks" });
CustomerTask.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });
Customer.hasMany(CustomerTask, { foreignKey: "customerId", as: "tasks" });
CustomerTask.belongsTo(Customer, { foreignKey: "customerId", as: "customer" });
CustomerTask.belongsTo(User, { foreignKey: "createdByUserId", as: "createdBy" });

// Blog: scope + acentaId (nullable for platform/corporate posts) is the
// real ownership boundary enforced in the service layer — this association
// only applies to agency-scoped rows (acentaId not null) and exists purely
// for convenience eager-loading, never for authorization.
Agency.hasMany(BlogPost, { foreignKey: "acentaId", as: "blogPosts" });
BlogPost.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(BlogCategory, { foreignKey: "acentaId", as: "blogCategories" });
BlogCategory.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Agency.hasMany(BlogTag, { foreignKey: "acentaId", as: "blogTags" });
BlogTag.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

BlogCategory.hasMany(BlogPost, { foreignKey: "categoryId", as: "posts" });
BlogPost.belongsTo(BlogCategory, { foreignKey: "categoryId", as: "category" });

BlogPost.belongsToMany(BlogTag, { through: BlogPostTag, foreignKey: "blogPostId", otherKey: "blogTagId", as: "tags" });
BlogTag.belongsToMany(BlogPost, { through: BlogPostTag, foreignKey: "blogTagId", otherKey: "blogPostId", as: "posts" });

Agency.hasMany(Campaign, { foreignKey: "acentaId", as: "campaigns" });
Campaign.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

Campaign.hasMany(CampaignTour, { foreignKey: "campaignId", as: "campaignTours" });
CampaignTour.belongsTo(Campaign, { foreignKey: "campaignId", as: "campaign" });
Tour.hasMany(CampaignTour, { foreignKey: "tourId", as: "campaignTours" });
CampaignTour.belongsTo(Tour, { foreignKey: "tourId", as: "tour" });

Campaign.hasMany(DiscountCode, { foreignKey: "campaignId", as: "codes" });
DiscountCode.belongsTo(Campaign, { foreignKey: "campaignId", as: "campaign" });

Campaign.hasMany(DiscountUsage, { foreignKey: "campaignId", as: "usages" });
DiscountUsage.belongsTo(Campaign, { foreignKey: "campaignId", as: "campaign" });
DiscountCode.hasMany(DiscountUsage, { foreignKey: "discountCodeId", as: "usages" });
DiscountUsage.belongsTo(DiscountCode, { foreignKey: "discountCodeId", as: "discountCode" });
Booking.hasOne(DiscountUsage, { foreignKey: "bookingId", as: "discountUsage" });
DiscountUsage.belongsTo(Booking, { foreignKey: "bookingId", as: "booking" });
Customer.hasMany(DiscountUsage, { foreignKey: "customerId", as: "discountUsages" });
DiscountUsage.belongsTo(Customer, { foreignKey: "customerId", as: "customer" });

Booking.belongsTo(Campaign, { foreignKey: "campaignId", as: "campaign" });
Booking.belongsTo(DiscountCode, { foreignKey: "discountCodeId", as: "discountCode" });

Agency.hasMany(AnalyticsEvent, { foreignKey: "acentaId", as: "analyticsEvents" });
AnalyticsEvent.belongsTo(Agency, { foreignKey: "acentaId", as: "agency" });

export {
  sequelize,
  Agency,
  User,
  Tour,
  TourCategory,
  TourDeparture,
  Customer,
  CustomerActivity,
  CustomerTask,
  FavoriteTour,
  Booking,
  BookingStatusHistory,
  BookingPayment,
  SuperAdmin,
  Package,
  Subscription,
  PlanOffer,
  DemoSite,
  AuditLog,
  AuthToken,
  TourReview,
  Notification,
  WebsiteSettings,
  WebsiteSection,
  WebsiteNavItem,
  WebsitePageMeta,
  Asset,
  BlogCategory,
  BlogTag,
  BlogPost,
  BlogPostTag,
  Campaign,
  CampaignTour,
  DiscountCode,
  DiscountUsage,
  AnalyticsEvent,
};
