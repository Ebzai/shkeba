import { z } from "zod";

export const AuthHandshakeSchema = z.object({
  token: z.string().min(1, "Authentication token is required"),
  username: z.string().min(1).max(30).optional(),
});

export type AuthHandshakeDTO = z.infer<typeof AuthHandshakeSchema>;
