export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_content: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          kind: string
          payload: Json
          published: boolean
          subject: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind?: string
          payload?: Json
          published?: boolean
          subject?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind?: string
          payload?: Json
          published?: boolean
          subject?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_credit_daily_usage: {
        Row: {
          characters_used: number
          updated_at: string
          usage_date: string
          user_id: string
        }
        Insert: {
          characters_used?: number
          updated_at?: string
          usage_date: string
          user_id: string
        }
        Update: {
          characters_used?: number
          updated_at?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_credit_daily_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      chat_credit_transactions: {
        Row: {
          charged_characters: number
          created_at: string
          id: string
          message_characters: number
          premium_at_send: boolean
          request_id: string
          usage_date: string
          user_id: string
        }
        Insert: {
          charged_characters?: number
          created_at?: string
          id?: string
          message_characters: number
          premium_at_send?: boolean
          request_id: string
          usage_date: string
          user_id: string
        }
        Update: {
          charged_characters?: number
          created_at?: string
          id?: string
          message_characters?: number
          premium_at_send?: boolean
          request_id?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_credit_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      coin_transactions: {
        Row: {
          amount: number
          created_at: string
          event_key: string
          id: string
          reason: string
          source_user_id: string | null
          transaction_type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          event_key: string
          id?: string
          reason: string
          source_user_id?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          event_key?: string
          id?: string
          reason?: string
          source_user_id?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      coin_wallets: {
        Row: {
          balance: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          created_by: string | null
          id: string
          title: string
          user_id: string | null
        }
        Insert: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          title: string
          user_id?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          phone: string | null
          preferences: Json
          ssc_batch: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          phone?: string | null
          preferences?: Json
          ssc_batch?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          phone?: string | null
          preferences?: Json
          ssc_batch?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      skill_progress: {
        Row: {
          completed_lesson_ids: string[]
          id: string
          last_lesson_id: string | null
          last_opened_screen: string
          learning_history: Json
          quiz_scores: Json
          saved_lesson_ids: string[]
          skill_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_lesson_ids?: string[]
          id?: string
          last_lesson_id?: string | null
          last_opened_screen?: string
          learning_history?: Json
          quiz_scores?: Json
          saved_lesson_ids?: string[]
          skill_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_lesson_ids?: string[]
          id?: string
          last_lesson_id?: string | null
          last_opened_screen?: string
          learning_history?: Json
          quiz_scores?: Json
          saved_lesson_ids?: string[]
          skill_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      skill_projects: {
        Row: {
          created_at: string
          id: string
          project_data: Json
          skill_id: string
          title: string
          updated_at: string
          user_id: string
          workspace_type: string
        }
        Insert: {
          created_at?: string
          id?: string
          project_data?: Json
          skill_id: string
          title?: string
          updated_at?: string
          user_id: string
          workspace_type: string
        }
        Update: {
          created_at?: string
          id?: string
          project_data?: Json
          skill_id?: string
          title?: string
          updated_at?: string
          user_id?: string
          workspace_type?: string
        }
        Relationships: []
      }
      student_logins: {
        Row: {
          batch: string
          created_at: string
          full_name: string
          user_id: string
        }
        Insert: {
          batch?: string
          created_at?: string
          full_name: string
          user_id: string
        }
        Update: {
          batch?: string
          created_at?: string
          full_name?: string
          user_id?: string
        }
        Relationships: []
      }
      student_reels: {
        Row: {
          caption: string
          created_at: string
          duration_seconds: number | null
          file_path: string
          file_size: number
          id: string
          mime_type: string
          mind_map: Json
          playlist_order: number
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          caption?: string
          created_at?: string
          duration_seconds?: number | null
          file_path: string
          file_size: number
          id?: string
          mime_type: string
          mind_map?: Json
          playlist_order?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          caption?: string
          created_at?: string
          duration_seconds?: number | null
          file_path?: string
          file_size?: number
          id?: string
          mime_type?: string
          mind_map?: Json
          playlist_order?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_coin_progress: {
        Row: {
          carried_seconds: number
          is_running: boolean
          last_heartbeat: string | null
          total_hours_awarded: number
          updated_at: string
          user_id: string
        }
        Insert: {
          carried_seconds?: number
          is_running?: boolean
          last_heartbeat?: string | null
          total_hours_awarded?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          carried_seconds?: number
          is_running?: boolean
          last_heartbeat?: string | null
          total_hours_awarded?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          amount: number
          created_at: string
          expires_at: string
          id: string
          payment_method: string | null
          plan: string
          plan_type: string
          screenshot_url: string | null
          status: string
          transaction_id: string | null
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          expires_at?: string
          id?: string
          payment_method?: string | null
          plan?: string
          plan_type?: string
          screenshot_url?: string | null
          status?: string
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          expires_at?: string
          id?: string
          payment_method?: string | null
          plan?: string
          plan_type?: string
          screenshot_url?: string | null
          status?: string
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          admin_username: string | null
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          admin_username?: string | null
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          admin_username?: string | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_list_coin_wallets: {
        Args: never
        Returns: {
          balance: number
          email: string
          full_name: string
          updated_at: string
          user_id: string
        }[]
      }
      admin_list_pending_subscriptions: {
        Args: never
        Returns: {
          amount: number
          created_at: string
          email: string
          full_name: string
          id: string
          payment_method: string
          plan_type: string
          screenshot_url: string
          transaction_id: string
        }[]
      }
      admin_list_user_profiles: {
        Args: never
        Returns: {
          created_at: string
          email: string
          full_name: string
          id: string
          last_sign_in_at: string
          phone: string
          ssc_batch: string
        }[]
      }
      admin_list_users: {
        Args: never
        Returns: {
          email: string
          id: string
        }[]
      }
      admin_review_subscription: {
        Args: { _decision: string; _subscription_id: string }
        Returns: boolean
      }
      admin_send_coins: {
        Args: {
          _amount: number
          _reason: string
          _request_id: string
          _target_user_id: string
        }
        Returns: Json
      }
      admin_stats: { Args: never; Returns: Json }
      apply_study_coin_progress: { Args: { _user_id: string }; Returns: number }
      claim_daily_coin_reward: { Args: never; Returns: boolean }
      consume_chat_credits: {
        Args: { _characters: number; _request_id: string; _user_id: string }
        Returns: Json
      }
      get_chat_credit_status: { Args: { _user_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: never; Returns: boolean }
      pause_study_coin_timer: { Args: never; Returns: number }
      record_study_coin_heartbeat: { Args: never; Returns: number }
      request_premium_subscription: {
        Args: {
          _payment_method: string
          _plan_type: string
          _screenshot_url?: string
          _transaction_id: string
        }
        Returns: string
      }
      resolve_login_email: {
        Args: { p_batch: string; p_full_name: string }
        Returns: string
      }
      start_study_coin_timer: { Args: never; Returns: boolean }
      verify_admin_username: { Args: { _username: string }; Returns: boolean }
    }
    Enums: {
      app_role: "super_admin" | "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["super_admin", "admin", "moderator", "user"],
    },
  },
} as const
