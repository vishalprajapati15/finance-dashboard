import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Full name is required"),
  mobile: z.string().trim().min(10, "Enter a valid mobile number").max(15),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  address: z.string().trim().optional().or(z.literal("")),
  role: z.enum(["partner", "worker"]),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).optional(),
  email: z.string().trim().email().optional(),
  address: z.string().trim().optional().or(z.literal("")),
  role: z.enum(["partner", "worker"]).optional(),
  isActive: z.boolean().optional(),
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const resetPasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters"),
});
