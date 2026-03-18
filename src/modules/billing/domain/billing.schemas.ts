import { z } from "zod";

export const billingCheckoutSchema = z.object({
  documentId: z.string().trim().min(1, "Le document est requis."),
  provider: z.enum(["stripe", "paypal"]),
});

export const paypalCaptureSchema = z.object({
  orderId: z.string().trim().min(1, "La commande PayPal est requise."),
});

