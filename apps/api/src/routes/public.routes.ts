import { Router } from "express";
import { create, lookup } from "../controllers/public-bookings.controller";
import { listPublic as listPublicDepartures } from "../controllers/tour-departures.controller";
import { getPublicWebsiteConfig } from "../controllers/public-website.controller";
import * as publicBlog from "../controllers/public-blog.controller";
import * as customerAuth from "../controllers/customer-auth.controller";
import * as favorites from "../controllers/favorites.controller";
import * as customerAccount from "../controllers/customer-account.controller";
import * as publicCampaigns from "../controllers/public-campaigns.controller";
import * as publicPackages from "../controllers/public-packages.controller";
import * as analytics from "../controllers/analytics.controller";
import * as publicSupport from "../controllers/public-support.controller";
import * as publicReviews from "../controllers/public-reviews.controller";
import * as publicDemos from "../controllers/public-demos.controller";
import * as publicOffers from "../controllers/public-offers.controller";
import {
  analyticsEventRateLimiter,
  createPublicBookingRateLimiter,
  customerAuthRateLimiter,
  offerCodeRateLimiter,
  publicBookingRateLimiter,
  reviewSubmitRateLimiter,
  supportMessageRateLimiter,
} from "../middleware/rate-limit";
import { requireCustomerAuth } from "../middleware/customer-auth";
import { asyncHandler } from "../utils/async-handler";

const router = Router();

// The sign-up form's "teklif kodu" box: what a code gives, before any account exists.
router.get("/offers/preview", offerCodeRateLimiter, asyncHandler(publicOffers.preview));

// A prospect demo's branding (the storefront builds the rest from the catalog).
router.get("/demos/:slug", asyncHandler(publicDemos.getOne));

// The /destek contact form. Rate-limited per IP; off until SUPPORT_EMAIL is set.
router.get("/support", publicSupport.status);
router.post("/support", supportMessageRateLimiter, asyncHandler(publicSupport.send));

// Customer accounts — scoped per agency: logging in under one agency's
// storefront never grants access to another agency's data, even with the
// same email (see requireCustomerAuth and customer-auth.service.ts).
router.post("/agencies/:agencySlug/auth/register", customerAuthRateLimiter, asyncHandler(customerAuth.register));
router.post("/agencies/:agencySlug/auth/login", customerAuthRateLimiter, asyncHandler(customerAuth.login));
router.post("/agencies/:agencySlug/auth/logout", customerAuth.logout);
router.get("/agencies/:agencySlug/auth/me", requireCustomerAuth, asyncHandler(customerAuth.me));
router.patch("/agencies/:agencySlug/auth/me", requireCustomerAuth, asyncHandler(customerAuth.updateMe));

// A signed-in customer's own bookings and favorited tours.
router.get("/agencies/:agencySlug/account/bookings", requireCustomerAuth, asyncHandler(customerAccount.listBookings));
router.get("/agencies/:agencySlug/favorites", requireCustomerAuth, asyncHandler(favorites.list));
router.post("/agencies/:agencySlug/favorites/:tourId", requireCustomerAuth, asyncHandler(favorites.add));
router.delete("/agencies/:agencySlug/favorites/:tourId", requireCustomerAuth, asyncHandler(favorites.remove));

// Unauthenticated: the agency's published Website Studio theme/section
// configuration — the one thing the storefront's React tree needs to render.
router.get("/agencies/:agencySlug/website", asyncHandler(getPublicWebsiteConfig));

// Unauthenticated: an agency's own public blog. Every route resolves the
// agency from the slug (404 if missing/suspended) and reads only that
// agency's published/due-scheduled posts — see blog-posts.service.ts.
router.get("/agencies/:agencySlug/blog/posts", asyncHandler(publicBlog.listAgencyPosts));
router.get("/agencies/:agencySlug/blog/posts/:postSlug", asyncHandler(publicBlog.getAgencyPost));
router.get("/agencies/:agencySlug/blog/categories", asyncHandler(publicBlog.listAgencyCategories));
router.get("/agencies/:agencySlug/blog/tags", asyncHandler(publicBlog.listAgencyTags));
router.get("/agencies/:agencySlug/blog/sitemap-entries", asyncHandler(publicBlog.agencySitemapEntries));

// Unauthenticated: active subscription packages for TURVENTA's own public
// pricing page — never exposes inactive/retired tiers.
router.get("/packages", asyncHandler(publicPackages.list));

// Unauthenticated: TURVENTA's own corporate blog.
router.get("/blog/posts", asyncHandler(publicBlog.listCorporatePosts));
router.get("/blog/posts/:postSlug", asyncHandler(publicBlog.getCorporatePost));
router.get("/blog/categories", asyncHandler(publicBlog.listCorporateCategories));
router.get("/blog/tags", asyncHandler(publicBlog.listCorporateTags));
router.get("/blog/sitemap-entries", asyncHandler(publicBlog.corporateSitemapEntries));

// Unauthenticated: the tour detail page's available-dates list.
router.get(
  "/agencies/:agencySlug/tours/:tourSlug/departures",
  asyncHandler(listPublicDepartures)
);

// Tour reviews: anyone can read; a signed-in customer of this agency can write
// (one review per customer per tour — writing again edits it).
router.get("/agencies/:agencySlug/tours/:tourSlug/reviews", asyncHandler(publicReviews.list));
router.get("/agencies/:agencySlug/tours/:tourSlug/reviews/mine", requireCustomerAuth, asyncHandler(publicReviews.mine));
router.post(
  "/agencies/:agencySlug/tours/:tourSlug/reviews",
  reviewSubmitRateLimiter,
  requireCustomerAuth,
  asyncHandler(publicReviews.save)
);

// Unauthenticated: active campaigns this agency wants shown publicly —
// never another agency's, see findPublicBySlug scoping in the controller.
router.get("/agencies/:agencySlug/campaigns", asyncHandler(publicCampaigns.listPublic));
router.get("/agencies/:agencySlug/campaigns/banner", asyncHandler(publicCampaigns.listBanner));
router.get("/agencies/:agencySlug/campaigns/tour-discounts", asyncHandler(publicCampaigns.tourDiscounts));
router.post(
  "/agencies/:agencySlug/tours/:tourSlug/discount/preview",
  publicBookingRateLimiter,
  asyncHandler(publicCampaigns.previewDiscount)
);

// Unauthenticated, rate-limited, allowlisted-schema analytics ingestion —
// see analytics.service.ts for exactly what is accepted.
router.post("/agencies/:agencySlug/analytics/events", analyticsEventRateLimiter, asyncHandler(analytics.recordEvent));

// A generous-but-bounded limiter — legitimate visitors may retype a code a
// few times, but this still blocks scripted reference enumeration.
const bookingLookupRateLimiter = createPublicBookingRateLimiter({ limit: 30 });

// Requires a signed-in customer — a booking request can only be submitted
// for the authenticated account, never anonymously. Rate-limited per IP on
// top of the auth requirement to deter scripted abuse.
router.post(
  "/agencies/:agencySlug/tours/:tourSlug/bookings",
  publicBookingRateLimiter,
  requireCustomerAuth,
  asyncHandler(create)
);

// Unauthenticated: "Rezervasyonlarım" — look up a booking's status by the
// reference code shown at creation time.
router.get(
  "/agencies/:agencySlug/bookings/:reference",
  bookingLookupRateLimiter,
  asyncHandler(lookup)
);

export default router;
