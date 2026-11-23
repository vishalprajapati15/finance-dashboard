import { z } from "zod";

export const serviceSchema = z.object({
  serviceName: z.string().trim().min(2, "Service name is required"),
  serviceType: z.enum(["shared", "non-shared"]),
  partnerSharePercentage: z.coerce.number().min(0).max(100).default(50),
  description: z.string().trim().optional().or(z.literal("")),
  isActive: z.boolean().optional().default(true),
});
export type ServiceFormInput = z.input<typeof serviceSchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;
