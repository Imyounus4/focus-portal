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
  /** Null for a solo session. */
  room_id: string | null;
  user_id: string;
  duration_minutes: number;
  raw_note: string;
  ai_summary: string | null;
  focus_tag: string | null;
  /** Read it with parseStudyKit(). Null for a plain recap. */
  study_kit: unknown;
  used_own_key: boolean;
  created_at: string;
};

export type CatCoat =
  "ginger" | "midnight" | "latte" | "calico" | "silver" | "snow";

export type CatAccessory =
  "none" | "bell" | "bow" | "scarf" | "glasses" | "crown";

export type Cat = {
  user_id: string;
  coat: CatCoat;
  accessory: CatAccessory;
};

export type DailyTarget = { user_id: string; minutes: number };

/** Set once, through set_my_names. Only their owner can read them. */
export type MemberNames = {
  user_id: string;
  first_name: string;
  last_name: string;
  preferred_name: string;
};

/** `target_date` is YYYY-MM-DD. */
export type Goal = {
  user_id: string;
  title: string;
  target_date: string;
  started_at: string;
};

/** When a flashcard comes back. `due_on` is YYYY-MM-DD. */
export type CardReview = {
  user_id: string;
  recap_id: string;
  card_index: number;
  box: number;
  due_on: string;
};

/** A device that gets daily reminders. */
export type PushSubscriptionRow = {
  endpoint: string;
  user_id: string;
  p256dh: string;
  auth: string;
  created_at: string;
};

export type GroupMode = "together" | "solo";

export type GroupSession = {
  room_id: string;
  id: string;
  mode: GroupMode;
  goal_minutes: number;
  break_minutes: number;
  ended_at: string | null;
  updated_at: string;
};

export type GroupParticipant = {
  room_id: string;
  user_id: string;
  session_id: string;
  base_seconds: number;
  break_seconds: number;
  paused_at: string | null;
  outcome: "active" | "done" | "left" | "removed";
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, "id">;
      rooms: Table<Room, "name" | "invite_code" | "created_by">;
      room_members: Table<RoomMember, "room_id" | "user_id">;
      cats: Table<Cat, "user_id">;
      daily_targets: Table<DailyTarget, "user_id" | "minutes">;
      member_names: Table<MemberNames, keyof MemberNames>;
      goals: Table<Goal, "user_id" | "title" | "target_date">;
      card_reviews: Table<CardReview, keyof CardReview>;
      push_subscriptions: Table<
        PushSubscriptionRow,
        "endpoint" | "user_id" | "p256dh" | "auth"
      >;
      group_sessions: Table<GroupSession, keyof GroupSession>;
      group_participants: Table<GroupParticipant, keyof GroupParticipant>;
      sessions: Table<FocusSession, "room_id" | "user_id">;
      recaps: Table<
        Recap,
        "room_id" | "user_id" | "duration_minutes" | "raw_note"
      >;
    };
    Views: Record<never, never>;
    Functions: {
      join_room: { Args: { code: string }; Returns: string | null };
      set_my_names: {
        Args: { first_name: string; last_name: string; preferred_name: string };
        Returns: "saved" | "taken" | "already_set";
      };
      /** `person` is only for the server. It is the caller by default. */
      cards_due: { Args: { today: string; person?: string }; Returns: number };
      save_push_subscription: {
        Args: {
          device_endpoint: string;
          device_p256dh: string;
          device_auth: string;
        };
        Returns: undefined;
      };
      quizzes_left_today: {
        Args: Record<never, never>;
        Returns: number | null;
      };
      start_group_session: {
        Args: {
          target_room_id: string;
          session_mode: GroupMode;
          goal: number;
          break_allowance: number;
        };
        Returns: undefined;
      };
      end_group_session: {
        Args: { target_room_id: string };
        Returns: undefined;
      };
      join_group_session: {
        Args: { target_room_id: string };
        Returns: undefined;
      };
      leave_group_session: {
        Args: { target_room_id: string };
        Returns: undefined;
      };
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
