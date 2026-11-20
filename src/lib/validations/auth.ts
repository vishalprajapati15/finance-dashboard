import { z } from "zod";

export const loginSchema = z.object({
  mobile: z.string().trim().min(10, "Enter a valid mobile number").max(15),
  password: z.string().min(1, "Password is required"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerOwnerSchema = z.object({
  name: z.string().trim().min(2, "Full name is required"),
  email: z.string().trim().email("Enter a valid email"),
  shopName: z.string().trim().min(2, "Shop name is required"),
  mobile: z.string().trim().min(10, "Enter a valid mobile number").max(15),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
export type RegisterOwnerInput = z.infer<typeof registerOwnerSchema>;
