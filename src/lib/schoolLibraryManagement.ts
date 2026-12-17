import { z } from "zod";
export function isHttpsSchoolSource(value: string) {
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; }
  catch { return false; }
}
const https = z.string().url().refine(isHttpsSchoolSource, "HTTPS উৎস দাও");
export const schoolBookDraftSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,119}$/), title: z.string().trim().min(1).max(200),
  classes: z.array(z.number().int().min(1).max(10)).min(1), educationType: z.enum(["school", "madrasa"]),
  edition: z.number().int().min(2000).max(2100), source: https, readUrl: z.union([https, z.literal("")]),
  published: z.boolean(), verified: z.boolean(),
}).refine((value) => !value.published || value.verified, "প্রকাশের আগে সরকারি বই যাচাই করো");
export const schoolSectionDraftSchema = z.object({
  title: z.string().trim().min(1).max(300), type: z.enum(["chapter", "topic"]), source: https,
  parent: z.string(), page: z.number().int().min(1).max(5000).nullable(), order: z.number().int().min(0),
  published: z.boolean(), verified: z.boolean(),
}).refine((value) => value.type !== "topic" || Boolean(value.parent), "টপিকের মূল অধ্যায় নির্বাচন করো")
  .refine((value) => !value.published || (value.verified && value.page !== null), "প্রকাশের আগে PDF ও আসল পৃষ্ঠা যাচাই করো");
