import { z } from "zod";
import { PATTERN_IDS, THEME_IDS } from "./themes";

export const DISH_CATEGORIES = [
  "main",
  "starter",
  "sweet",
  "drink",
  "other",
] as const;

export type DishCategory = (typeof DISH_CATEGORIES)[number];

export const DISH_CATEGORY_LABELS: Record<DishCategory, string> = {
  main: "Main",
  starter: "Starter",
  sweet: "Sweet",
  drink: "Drink",
  other: "Other",
};

export const createPartySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Party name must be at least 2 characters")
    .max(80, "Party name must be under 80 characters"),
  startsAt: z
    .string()
    .min(1, "Pick a date and time")
    .refine((val) => !Number.isNaN(Date.parse(val)), "Invalid date and time"),
  venue: z
    .string()
    .trim()
    .min(3, "Venue must be at least 3 characters")
    .max(200, "Venue must be under 200 characters"),
  note: z
    .string()
    .trim()
    .max(300, "Note must be under 300 characters"),
  themeId: z.enum(THEME_IDS),
  patternId: z.enum(PATTERN_IDS),
});

export type CreatePartyInput = z.infer<typeof createPartySchema>;

export const updatePartySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Party name must be at least 2 characters")
      .max(80, "Party name must be under 80 characters")
      .optional(),
    startsAt: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), "Invalid date and time")
      .optional(),
    venue: z
      .string()
      .trim()
      .min(3, "Venue must be at least 3 characters")
      .max(200, "Venue must be under 200 characters")
      .optional(),
    note: z.string().trim().max(300, "Note must be under 300 characters").optional(),
    themeId: z.enum(THEME_IDS).optional(),
    patternId: z.enum(PATTERN_IDS).optional(),
    joiningOpen: z.boolean().optional(),
    regenerateInvite: z.boolean().optional(),
    callOff: z.literal(true).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, "No changes provided");

export type UpdatePartyInput = z.infer<typeof updatePartySchema>;

export const joinRequestSchema = z.object({
  consent: z.literal(true, {
    message: "Please agree to share your details with this party",
  }),
  dishName: z
    .string()
    .trim()
    .min(2, "Dish name must be at least 2 characters")
    .max(80, "Dish name must be under 80 characters"),
  dishCategory: z.enum(DISH_CATEGORIES),
  dishNote: z
    .string()
    .trim()
    .max(200, "Dish note must be under 200 characters"),
});

export type JoinRequestInput = z.infer<typeof joinRequestSchema>;

export const memberActionSchema = z.object({
  status: z.enum(["approved", "rejected", "removed"]),
});

export type MemberActionInput = z.infer<typeof memberActionSchema>;

export const updateDishSchema = z.object({
  dishName: z
    .string()
    .trim()
    .min(2, "Dish name must be at least 2 characters")
    .max(80, "Dish name must be under 80 characters"),
  dishCategory: z.enum(DISH_CATEGORIES),
  dishNote: z
    .string()
    .trim()
    .max(200, "Dish note must be under 200 characters"),
});

export type UpdateDishInput = z.infer<typeof updateDishSchema>;

export const checkInSchema = z
  .object({
    passToken: z.string().trim().min(1).max(128).optional(),
    memberId: z.string().trim().min(1).max(64).optional(),
  })
  .refine(
    (data) => Boolean(data.passToken || data.memberId),
    "Provide a passToken or memberId"
  );

export type CheckInInput = z.infer<typeof checkInSchema>;

export const checkOutSchema = z.object({
  memberId: z.string().trim().min(1, "Provide a memberId").max(64),
});

export type CheckOutInput = z.infer<typeof checkOutSchema>;

export const stickerSchema = z.object({
  emoji: z.string().trim().min(1).max(8),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
});

export const updateCardSchema = z.object({
  cardTitle: z
    .string()
    .trim()
    .max(40, "Title must be under 40 characters"),
  stickers: z
    .array(stickerSchema)
    .max(5, "You can add up to 5 stickers"),
});

export type UpdateCardInput = z.infer<typeof updateCardSchema>;

export const createPhotoSchema = z.object({
  url: z.string().url("Invalid photo URL"),
  width: z.number().int().min(1).max(4000),
  height: z.number().int().min(1).max(4000),
});

export type CreatePhotoInput = z.infer<typeof createPhotoSchema>;
