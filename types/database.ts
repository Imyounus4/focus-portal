export type SessionStatus = "running" | "paused" | "stopped";

type Table<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Profile = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  is_pro: boolean;
  created_at: string;
};

export type Room = {
  id: string;
  name: string;
  invite_code: string;
  created_by: string | null;
  created_at: string;
};

export type RoomMember = {
  room_id: string;
  user_id: string;
  joined_at: string;
};

export type FocusSession = {
  id: string;
  room_id: string;
  user_id: string;
  status: SessionStatus;
  started_at: string | null;
  accumulated_seconds: number;
  updated_at: string;
};

export type Recap = {
  id: string;
  room_id: string;
  user_id: string;
  duration_minutes: number;
  raw_note: string;
  ai_summary: string | null;
  focus_tag: string | null;
  created_at: string;
};

export type PaymentEvent = {
  event_id: string;
  event_type: string;
  payment_id: string | null;
  order_id: string | null;
  user_id: string | null;
  amount: number | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, "id">;
      rooms: Table<Room, "name" | "invite_code" | "created_by">;
      room_members: Table<RoomMember, "room_id" | "user_id">;
      sessions: Table<FocusSession, "room_id" | "user_id">;
      recaps: Table<
        Recap,
        "room_id" | "user_id" | "duration_minutes" | "raw_note"
      >;
      payment_events: Table<PaymentEvent, "event_id" | "event_type">;
    };
    Views: Record<never, never>;
    Functions: {
      join_room: { Args: { code: string }; Returns: string | null };
      recaps_left_today: { Args: Record<never, never>; Returns: number | null };
      leave_room: { Args: { target_room_id: string }; Returns: undefined };
      remove_room_member: {
        Args: { target_room_id: string; target_user_id: string };
        Returns: undefined;
      };
      change_invite_code: {
        Args: { target_room_id: string };
        Returns: undefined;
      };
    };
  };
};
