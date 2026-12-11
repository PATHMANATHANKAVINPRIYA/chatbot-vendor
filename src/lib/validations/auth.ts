import { z } from "zod";

export const vendorLoginSchema = z.object({
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z.string().min(1, "Password is required.").min(6, "Password must be at least 6 characters."),
});

export type VendorLoginInput = z.infer<typeof vendorLoginSchema>;
