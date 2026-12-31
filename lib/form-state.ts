/** Result of a form's server action, as consumed by `useActionState`. */
export type FormState = {
  error?: string;
  notice?: string;
  /** The user hit a free-plan limit. */
  upgradeRequired?: boolean;
};
