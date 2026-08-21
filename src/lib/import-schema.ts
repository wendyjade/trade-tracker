import { z } from "zod";

export const columnMappingSchema = z.object({
  symbol: z.string().min(1),
  side: z.string().min(1),
  quantity: z.string().min(1),
  price: z.string().min(1),
  executedAt: z.string().min(1),
  fee: z.string().optional(),
  currency: z.string().optional(),
  brokerExecutionId: z.string().optional()
});

export const importFormSchema = z.object({
  accountName: z.string().min(1, "Account name is required"),
  brokerName: z.string().min(1, "Broker name is required"),
  baseCurrency: z.string().min(1, "Base currency is required"),
  timezone: z.string().min(1, "Timezone is required")
});

export const importRequestSchema = z.object({
  form: importFormSchema,
  fileName: z.string().min(1),
  headers: z.array(z.string()),
  mapping: columnMappingSchema,
  rows: z.array(z.record(z.string(), z.string()))
});

export type ColumnMapping = z.infer<typeof columnMappingSchema>;
export type ImportFormValues = z.infer<typeof importFormSchema>;
export type ImportRequest = z.infer<typeof importRequestSchema>;

export type ParsedExecutionPreview = {
  symbol: string;
  side: string;
  quantity: string;
  price: string;
  executedAt: string;
  fee?: string;
  currency?: string;
  brokerExecutionId?: string;
};
