// The limits are enforced in the database. Keep these in step with
// supabase/migrations/20261231020000_pro_plan.sql.
export const FREE_ROOM_LIMIT = 1;
export const FREE_DAILY_RECAPS = 5;

/** In paise. Only the server's copy decides what is charged. */
export const PRO_PRICE_PAISE = 19_900;
export const PRO_PRICE_LABEL = `₹${PRO_PRICE_PAISE / 100}`;
export const PRO_CURRENCY = "INR";

/** The error code for hitting a free limit, in the API and the database. */
export const UPGRADE_REQUIRED = "upgrade_required";
