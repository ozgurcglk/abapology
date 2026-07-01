import { z } from 'zod';

export const enrichmentSchema = z.object({
  explanation: z.string().max(4000),
  impact: z.string().max(4000),
  suggestedFix: z.string().max(4000),
  codeExample: z.string().max(4000).optional()
}).strict();

export type ParsedEnrichment = z.infer<typeof enrichmentSchema>;

export const extraFindingSeveritySchema = z.enum(['critical', 'high', 'medium', 'low', 'info']);

export const extraFindingSchema = z.object({
  file: z.string().max(512).optional(),
  ruleId: z.string().min(1).max(64),
  title: z.string().min(1).max(200),
  severity: extraFindingSeveritySchema,
  line: z.number().int().min(1),
  endLine: z.number().int().min(1).optional(),
  category: z.string().max(64).optional(),
  cwe: z.string().max(32).optional(),
  message: z.string().min(1).max(2000),
  suggestion: z.string().max(2000).optional()
}).strict();

export const extraFindingsSchema = z.object({
  findings: z.array(extraFindingSchema).max(100)
}).strict();

export type ParsedExtraFinding = z.infer<typeof extraFindingSchema>;
