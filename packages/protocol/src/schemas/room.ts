import { z } from "zod";

export const CreateRoomPayloadSchema = z.object({
  username: z.string().min(1).max(30).optional(),
  avatarUrl: z.string().optional(),
  gameMode: z.enum(["1v1", "2v2"]).optional().default("2v2"),
});

export type CreateRoomPayloadDTO = z.infer<typeof CreateRoomPayloadSchema>;

export const JoinRoomPayloadSchema = z.object({
  roomCode: z
    .string()
    .min(3, "Room code is too short")
    .max(12, "Room code is too long")
    .trim()
    .transform((code) => code.toUpperCase()),
  username: z.string().min(1).max(30).optional(),
  avatarUrl: z.string().optional(),
});

export type JoinRoomPayloadDTO = z.infer<typeof JoinRoomPayloadSchema>;

export const LeaveRoomPayloadSchema = z.object({
  roomId: z.string().min(1).optional(),
});

export type LeaveRoomPayloadDTO = z.infer<typeof LeaveRoomPayloadSchema>;

export const StartMatchPayloadSchema = z.object({
  roomId: z.string().min(1).optional(),
});

export type StartMatchPayloadDTO = z.infer<typeof StartMatchPayloadSchema>;
