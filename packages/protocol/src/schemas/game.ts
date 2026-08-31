import { z } from "zod";

export const PlayCardPayloadSchema = z.object({
  cardId: z.string().min(3).max(20),
  selectedTableCardIds: z.array(z.string().min(3).max(20)),
  expectedStateVersion: z.number().int().nonnegative(),
  clientActionId: z.string().min(1).max(100),
});

export type PlayCardPayloadDTO = z.infer<typeof PlayCardPayloadSchema>;
