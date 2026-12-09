/** Length of the free trial on the cheapest plan. Lives here, not in either app, so the
 * API that grants it and every screen and legal text that mentions it can never
 * disagree. (Prices, limits and features are not constants at all: they are read from
 * the packages a platform admin manages.) */
export const TRIAL_DAYS = 14;
