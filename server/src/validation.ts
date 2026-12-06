import { z } from 'zod';

/**
 * Server-side validation. The client shows the same messages, but the server never trusts the client.
 * Messages are written in plain words: what is wrong and how to fix it.
 */

export const CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Gujranwala',
  'Hyderabad',
  'Bahawalpur',
  'Other city in Pakistan',
] as const;

const money = (label: string, max: number) =>
  z
    .number({ error: `${label} must be a number in PKR, for example 150000.` })
    .int(`${label} must be a whole number of rupees, without paisa.`)
    .min(0, `${label} cannot be negative.`)
    .max(max, `${label} looks too large. Check the number of zeros.`);

const ideaFields = {
  idea: z
    .string()
    .trim()
    .min(15, 'Describe your idea in at least 15 characters, for example "A tiffin service for students".')
    .max(600, 'Keep your idea under 600 characters. You can add detail later.'),
  customers: z
    .string()
    .trim()
    .min(5, 'Tell us who your customers are, for example "university students".')
    .max(300, 'Keep this under 300 characters.'),
  city: z.enum(CITIES, { error: 'Choose the city where you will start.' }),
  area: z.string().trim().max(80, 'Keep the area under 80 characters.').optional().default(''),
  budget: money('Starting budget', 1_000_000_000).nullable().optional(),
  price: money('Price', 10_000_000).nullable().optional(),
  priceUnit: z.string().trim().max(40, 'Keep the unit short, for example "per lunch box".').optional().default(''),
};

/** A complete idea, required before AI consent. */
export const ideaSchema = z.object(ideaFields);

/** A draft may be incomplete, but whatever is there must be valid in shape. */
export const draftSchema = z.object({
  idea: z.string().trim().max(600, 'Keep your idea under 600 characters. You can add detail later.').optional().default(''),
  customers: z.string().trim().max(300, 'Keep this under 300 characters.').optional().default(''),
  city: z.union([z.enum(CITIES), z.literal('')]).optional().default(''),
  area: ideaFields.area,
  budget: ideaFields.budget,
  price: ideaFields.price,
  priceUnit: ideaFields.priceUnit,
});

export const renameSchema = z.object({
  title: z.string().trim().min(3, 'Plan names need at least 3 characters.').max(70, 'Keep the plan name under 70 characters.'),
});

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name (at least 2 letters).').max(60, 'Keep your name under 60 characters.'),
  email: z.email('Enter an email like name@example.com.').trim().toLowerCase().max(120),
  password: z
    .string()
    .min(8, 'Use at least 8 characters for your password.')
    .max(72, 'Keep your password under 72 characters.')
    .regex(/[A-Za-z]/, 'Add at least one letter to your password.')
    .regex(/[0-9]/, 'Add at least one number to your password.'),
});

export const loginSchema = z.object({
  email: z.email('Enter an email like name@example.com.').trim().toLowerCase(),
  password: z.string().min(1, 'Enter your password.'),
  mergeGuestPlans: z.boolean().optional().default(true),
});

export const noteSchema = z.object({
  note: z.string().trim().max(400, 'Keep the note under 400 characters.').optional().default(''),
});

export const revisionSchema = z.object({
  note: z.string().trim().min(5, 'Tell the agent what to change, in at least 5 characters.').max(400, 'Keep the note under 400 characters.'),
});

const costLine = z.object({
  label: z.string().trim().min(1, 'Each cost needs a name.').max(60),
  amount: money('Each cost', 100_000_000),
});

export const assumptionsSchema = z.object({
  pricePerUnit: money('Price', 10_000_000).refine((n) => n > 0, 'Price must be more than 0.'),
  unitLabel: z.string().trim().min(1).max(40),
  unitsPerWeek: z
    .number({ error: 'Orders per week must be a number.' })
    .min(0, 'Orders per week cannot be negative.')
    .max(1_000_000, 'Orders per week looks too large.'),
  monthlyGrowthPct: z
    .number({ error: 'Monthly growth must be a number.' })
    .min(-50, 'Monthly growth cannot be lower than -50%.')
    .max(100, 'Monthly growth above 100% is not realistic. Use 0 to 30.'),
  variableCostPerUnit: money('Ingredient or material cost', 10_000_000),
  deliveryCostPerUnit: money('Delivery cost', 1_000_000),
  fixedMonthly: z.array(costLine).max(12),
  startupCosts: z.array(costLine).max(12),
  startingBudget: money('Starting budget', 1_000_000_000),
});

export const saveAssumptionsSchema = z.object({
  assumptions: assumptionsSchema,
  resolveDisagreement: z
    .object({
      id: z.string(),
      choice: z.enum(['business', 'finance', 'founder']),
    })
    .optional(),
});

export const sectionEditSchema = z.object({
  text: z.string().trim().min(1, 'A section cannot be empty. Use Restore to bring back the original text.').max(6000),
});

export const settingsSchema = z.object({
  consentEveryPlan: z.boolean(),
  reducedMotion: z.boolean(),
  notifications: z.boolean(),
  onboardingDone: z.boolean().optional(),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name (at least 2 letters).').max(60),
});

/** Turn a ZodError into { field: message } for the UI to place under each field. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
