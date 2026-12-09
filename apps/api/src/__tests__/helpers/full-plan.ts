import { Package, Subscription } from "../../models";

/**
 * Test suites that exercise blog management or the departure calendar need an
 * agency whose plan includes them — a freshly registered one lands on the
 * entry plan, which deliberately locks both. This puts an agency on a private
 * plan with every feature and no limits, and cleans that plan up afterwards.
 */
let planId: string | null = null;

async function getPlanId(): Promise<string> {
  if (planId) return planId;
  const plan = await Package.create({
    name: `Test Full Plan ${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    monthlyPrice: 555555,
    yearlyPrice: 1,
    features: { reporting: true, blog: true, calendar: true, reviewReplies: true, premiumDesigns: true, advancedReports: true, removeBranding: true },
    isActive: true,
  });
  planId = plan.id;
  return planId;
}

export async function putOnFullPlan(acentaId: string): Promise<void> {
  const packageId = await getPlanId();
  await Subscription.update(
    { packageId, status: "active", currentPeriodStart: new Date(), currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000) },
    { where: { acentaId } }
  );
}

export async function removeFullPlan(): Promise<void> {
  if (!planId) return;
  await Subscription.destroy({ where: { packageId: planId } });
  await Package.destroy({ where: { id: planId } });
  planId = null;
}
