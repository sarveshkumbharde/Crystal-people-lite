import { z } from "zod";
import { current } from "../domain/reviews.js";
export const month = z
  .string()
  .regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/)
  .refine((x) => x <= current());
const rating = z.number().int().min(1).max(5);
export const fields = z.strictObject({
  quality: rating,
  attendance: rating,
  teamwork: rating,
  comment: z
    .string()
    .trim()
    .min(1)
    .max(2000)
    .refine((s) => !s.includes("\0")),
});
export const create = fields.extend({ employeeId: z.uuid(), month });
export type Input = z.infer<typeof fields>;
