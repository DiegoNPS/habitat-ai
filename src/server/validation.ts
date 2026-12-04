import { z } from "zod";
export const inquiryInput = z
  .object({
    propertyId: z.uuid(),
    kind: z.enum(["visit", "information"]),
    preferredDate: z.iso.date().nullable().default(null),
    message: z.string().trim().max(2000).default(""),
  })
  .strict();
export const inquiryUpdate = z
  .object({ status: z.enum(["new", "contacted", "scheduled", "closed"]) })
  .strict();
export const propertyUpdate = z
  .object({
    id: z.uuid(),
    priceUf: z.number().positive().max(1000000).optional(),
    status: z.enum(["available", "reserved", "sold"]).optional(),
    published: z.boolean().optional(),
  })
  .strict()
  .refine((x) => Object.keys(x).length > 1);
export const favoriteInput = z.object({ propertyId: z.uuid() }).strict();
