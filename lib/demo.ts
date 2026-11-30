/**
 * Public demo mode. A second deployment of the same code, pointed at the Dev
 * Supabase project, sets DEMO_MODE=true. Visitors sign in with one tap as the
 * demo account (a one-time sign-in link is minted and redeemed on the server,
 * so no password is involved), risky account actions are blocked, and the
 * sample data is restored every night.
 *
 * Never set DEMO_MODE on the production deployment.
 */
export const isDemo = process.env.DEMO_MODE === "true";

export const DEMO_BLOCKED_MESSAGE = "That's turned off in the demo.";
