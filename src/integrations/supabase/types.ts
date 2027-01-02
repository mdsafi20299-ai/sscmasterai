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
      admin_audit_logs: {
        Row: {
          action: string
          actor_user_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          reason: string | null
          resource_id: string | null
          resource_type: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          reason?: string | null
          resource_id?: string | null
          resource_type: string
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          reason?: string | null
          resource_id?: string | null
          resource_type?: string
          target_user_id?: string | null
        }
        Relationships: []
      }
      ai_answer_collection_events: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          id: string
          item_id: string | null
          kind: string
          question_type: string | null
          subject: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          id?: string
          item_id?: string | null
          kind: string
          question_type?: string | null
          subject?: string | null
          title: string
          user_id: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          id?: string
          item_id?: string | null
          kind?: string
          question_type?: string | null
          subject?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_answer_collection_items: {
        Row: {
          content: string
          content_key: string
          created_at: string
          id: string
          kind: string
          question: string | null
          question_type: string | null
          source: string | null
          subject: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          content_key: string
          created_at?: string
          id?: string
          kind: string
          question?: string | null
          question_type?: string | null
          source?: string | null
          subject?: string | null
          title: string
          user_id: string
        }
        Update: {
          content?: string
          content_key?: string
          created_at?: string
          id?: string
          kind?: string
          question?: string | null
          question_type?: string | null
          source?: string | null
          subject?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_credit_daily_usage: {
        Row: {
          credits_used: number
          messages_used: number
          updated_at: string
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          credits_used?: number
          messages_used?: number
          updated_at?: string
          usage_date: string
          user_id: string
        }
        Update: {
          credits_used?: number
          messages_used?: number
          updated_at?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_credit_transactions: {
        Row: {
          charged_credits: number
          created_at: string
          funding_source: string
          id: string
          premium_at_send: boolean
          refunded_at: string | null
          request_id: string
          transaction_type: string
          usage_date: string
          user_id: string
          voice_session_id: string | null
        }
        ComputedFields: never
        Insert: {
          charged_credits?: number
          created_at?: string
          funding_source?: string
          id?: string
          premium_at_send?: boolean
          refunded_at?: string | null
          request_id: string
          transaction_type: string
          usage_date: string
          user_id: string
          voice_session_id?: string | null
        }
        Update: {
          charged_credits?: number
          created_at?: string
          funding_source?: string
          id?: string
          premium_at_send?: boolean
          refunded_at?: string | null
          request_id?: string
          transaction_type?: string
          usage_date?: string
          user_id?: string
          voice_session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_credit_transactions_voice_session_id_fkey"
            columns: ["voice_session_id"]
            isOneToOne: false
            referencedRelation: "ai_voice_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_generated_images: {
        Row: {
          created_at: string
          id: string
          prompt: string
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          prompt: string
          storage_path: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          prompt?: string
          storage_path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_generated_images_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "ai_image_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_image_requests: {
        Row: {
          created_at: string
          id: string
          image_hash: string | null
          prompt: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          image_hash?: string | null
          prompt: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_hash?: string | null
          prompt?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_model_execution_logs: {
        Row: {
          created_at: string
          error_code: string | null
          id: string
          latency_ms: number | null
          model_id: string
          model_slot_id: string
          request_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_code?: string | null
          id?: string
          latency_ms?: number | null
          model_id: string
          model_slot_id: string
          request_id: string
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          error_code?: string | null
          id?: string
          latency_ms?: number | null
          model_id?: string
          model_slot_id?: string
          request_id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_model_slots: {
        Row: {
          display_name: string
          id: string
          is_enabled: boolean
          model_id: string
          provider: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          id: string
          is_enabled?: boolean
          model_id: string
          provider: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          display_name?: string
          id?: string
          is_enabled?: boolean
          model_id?: string
          provider?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      ai_update_requests: {
        Row: {
          additional_instructions: string
          applied_at: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string
          current_configuration: string
          description: string
          expected_result: string
          id: string
          personal_setting_key: string | null
          personal_setting_value: string | null
          requested_changes: string
          review_note: string | null
          scope: string
          status: string
          target_feature: string
          update_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          additional_instructions?: string
          applied_at?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          current_configuration?: string
          description: string
          expected_result: string
          id?: string
          personal_setting_key?: string | null
          personal_setting_value?: string | null
          requested_changes: string
          review_note?: string | null
          scope: string
          status?: string
          target_feature: string
          update_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          additional_instructions?: string
          applied_at?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          current_configuration?: string
          description?: string
          expected_result?: string
          id?: string
          personal_setting_key?: string | null
          personal_setting_value?: string | null
          requested_changes?: string
          review_note?: string | null
          scope?: string
          status?: string
          target_feature?: string
          update_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_voice_sessions: {
        Row: {
          charged_credits: number
          created_at: string
          ended_at: string | null
          id: string
          premium_at_start: boolean
          started_at: string
          status: string
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          charged_credits?: number
          created_at?: string
          ended_at?: string | null
          id: string
          premium_at_start?: boolean
          started_at?: string
          status?: string
          usage_date: string
          user_id: string
        }
        Update: {
          charged_credits?: number
          created_at?: string
          ended_at?: string | null
          id?: string
          premium_at_start?: boolean
          started_at?: string
          status?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_voice_usage_settings: {
        Row: {
          chat_credits_per_message: number
          id: boolean
          message_billing_enabled: boolean
          updated_at: string
          updated_by: string | null
          voice_billing_enabled: boolean
          voice_credits_per_message: number
          voice_credits_per_session: number
        }
        ComputedFields: never
        Insert: {
          chat_credits_per_message?: number
          id?: boolean
          message_billing_enabled?: boolean
          updated_at?: string
          updated_by?: string | null
          voice_billing_enabled?: boolean
          voice_credits_per_message?: number
          voice_credits_per_session?: number
        }
        Update: {
          chat_credits_per_message?: number
          id?: boolean
          message_billing_enabled?: boolean
          updated_at?: string
          updated_by?: string | null
          voice_billing_enabled?: boolean
          voice_credits_per_message?: number
          voice_credits_per_session?: number
        }
        Relationships: []
      }
      app_banner_events: {
        Row: {
          banner_id: string
          created_at: string
          event_date: string
          event_type: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banner_id: string
          created_at?: string
          event_date?: string
          event_type: string
          id?: string
          user_id: string
        }
        Update: {
          banner_id?: string
          created_at?: string
          event_date?: string
          event_type?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_banner_events_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "app_banners"
            referencedColumns: ["id"]
          },
        ]
      }
      app_banners: {
        Row: {
          clicks: number
          created_at: string
          created_by: string | null
          cta_text: string | null
          description: string
          display_order: number
          expires_at: string | null
          id: string
          image_path: string | null
          impressions: number
          is_active: boolean
          starts_at: string
          target_url: string | null
          title: string
          updated_at: string
          video_path: string | null
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          created_at?: string
          created_by?: string | null
          cta_text?: string | null
          description?: string
          display_order?: number
          expires_at?: string | null
          id?: string
          image_path?: string | null
          impressions?: number
          is_active?: boolean
          starts_at?: string
          target_url?: string | null
          title: string
          updated_at?: string
          video_path?: string | null
        }
        Update: {
          clicks?: number
          created_at?: string
          created_by?: string | null
          cta_text?: string | null
          description?: string
          display_order?: number
          expires_at?: string | null
          id?: string
          image_path?: string | null
          impressions?: number
          is_active?: boolean
          starts_at?: string
          target_url?: string | null
          title?: string
          updated_at?: string
          video_path?: string | null
        }
        Relationships: []
      }
      app_content: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          kind: string
          payload: NonNullable<Json>
          published: boolean
          school_book_id: string | null
          school_section_id: string | null
          student_classes: number[]
          subject: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          published?: boolean
          school_book_id?: string | null
          school_section_id?: string | null
          student_classes?: number[]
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
          payload?: NonNullable<Json>
          published?: boolean
          school_book_id?: string | null
          school_section_id?: string | null
          student_classes?: number[]
          subject?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_content_school_book_id_fkey"
            columns: ["school_book_id"]
            isOneToOne: false
            referencedRelation: "school_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_content_school_section_id_fkey"
            columns: ["school_section_id"]
            isOneToOne: false
            referencedRelation: "school_book_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      book_chapter_notes: {
        Row: {
          created_at: string
          model: string
          note: string
          section_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          model: string
          note: string
          section_id: string
        }
        Update: {
          created_at?: string
          model?: string
          note?: string
          section_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_chapter_notes_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: true
            referencedRelation: "school_book_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      certificate_attempt_keys: {
        Row: {
          attempt_id: string
          created_at: string
          questions: NonNullable<Json>
          submitted_answers: Json | null
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          created_at?: string
          questions: NonNullable<Json>
          submitted_answers?: Json | null
        }
        Update: {
          attempt_id?: string
          created_at?: string
          questions?: NonNullable<Json>
          submitted_answers?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "certificate_attempt_keys_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: true
            referencedRelation: "certificate_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      certificate_attempts: {
        Row: {
          certificate_type: string
          correct_count: number | null
          created_at: string
          expires_at: string
          grade: string | null
          id: string
          passed: boolean | null
          started_at: string
          status: string
          subject: string
          submitted_at: string | null
          total_questions: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          certificate_type: string
          correct_count?: number | null
          created_at?: string
          expires_at: string
          grade?: string | null
          id?: string
          passed?: boolean | null
          started_at?: string
          status?: string
          subject: string
          submitted_at?: string | null
          total_questions?: number
          user_id: string
        }
        Update: {
          certificate_type?: string
          correct_count?: number | null
          created_at?: string
          expires_at?: string
          grade?: string | null
          id?: string
          passed?: boolean | null
          started_at?: string
          status?: string
          subject?: string
          submitted_at?: string | null
          total_questions?: number
          user_id?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
      chat_message_daily_usage: {
        Row: {
          credits_used: number
          messages_used: number
          updated_at: string
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          credits_used?: number
          messages_used?: number
          updated_at?: string
          usage_date: string
          user_id: string
        }
        Update: {
          credits_used?: number
          messages_used?: number
          updated_at?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_message_transactions: {
        Row: {
          charged_credits: number
          created_at: string
          id: string
          premium_at_send: boolean
          request_id: string
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          charged_credits?: number
          created_at?: string
          id?: string
          premium_at_send?: boolean
          request_id: string
          usage_date: string
          user_id: string
        }
        Update: {
          charged_credits?: number
          created_at?: string
          id?: string
          premium_at_send?: boolean
          request_id?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          attachments: NonNullable<Json>
          content: string
          created_at: string
          id: string
          outcome_status: string
          role: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          content?: string
          created_at?: string
          id?: string
          outcome_status?: string
          role: string
          thread_id: string
          user_id: string
        }
        Update: {
          attachments?: NonNullable<Json>
          content?: string
          created_at?: string
          id?: string
          outcome_status?: string
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_threads: {
        Row: {
          archived: boolean
          created_at: string
          deleted_at: string | null
          favorite: boolean
          id: string
          pinned: boolean
          saved: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          deleted_at?: string | null
          favorite?: boolean
          id?: string
          pinned?: boolean
          saved?: boolean
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          deleted_at?: string | null
          favorite?: boolean
          id?: string
          pinned?: boolean
          saved?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      coin_credit_purchases: {
        Row: {
          coins_spent: number
          created_at: string
          credits: number
          id: string
          request_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coins_spent: number
          created_at?: string
          credits: number
          id?: string
          request_id: string
          user_id: string
        }
        Update: {
          coins_spent?: number
          created_at?: string
          credits?: number
          id?: string
          request_id?: string
          user_id?: string
        }
        Relationships: []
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
        ComputedFields: never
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
        ComputedFields: never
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
      credit_coin_package_prices: {
        Row: {
          coins: number
          credits: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          coins: number
          credits: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          coins?: number
          credits?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      credit_coin_price_change_requests: {
        Row: {
          credits: number
          id: string
          old_coins: number
          proposed_coins: number
          requested_at: string
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          credits: number
          id?: string
          old_coins: number
          proposed_coins: number
          requested_at?: string
          requested_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          credits?: number
          id?: string
          old_coins?: number
          proposed_coins?: number
          requested_at?: string
          requested_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: []
      }
      credit_payment_requests: {
        Row: {
          amount: number
          created_at: string
          credits: number
          id: string
          payment_method: string
          request_id: string
          reviewed_at: string | null
          status: string
          transaction_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          credits: number
          id?: string
          payment_method: string
          request_id: string
          reviewed_at?: string | null
          status?: string
          transaction_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          credits?: number
          id?: string
          payment_method?: string
          request_id?: string
          reviewed_at?: string | null
          status?: string
          transaction_id?: string
          user_id?: string
        }
        Relationships: []
      }
      education_learning_progress: {
        Row: {
          bookmarked: boolean
          completed_at: string | null
          created_at: string
          id: string
          last_opened_at: string
          lesson_id: string
          quiz_score: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bookmarked?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          last_opened_at?: string
          lesson_id: string
          quiz_score?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          bookmarked?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          last_opened_at?: string
          lesson_id?: string
          quiz_score?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      exam_attempts: {
        Row: {
          chapter: string | null
          client_attempt_id: string
          correct: number
          created_at: string
          duration_sec: number
          id: string
          percent: number
          question_type: string
          questions: NonNullable<Json>
          skipped: number
          subject: string
          taken_at: string
          total: number
          user_id: string
          wrong: number
        }
        ComputedFields: never
        Insert: {
          chapter?: string | null
          client_attempt_id: string
          correct?: number
          created_at?: string
          duration_sec?: number
          id?: string
          percent?: number
          question_type?: string
          questions?: NonNullable<Json>
          skipped?: number
          subject: string
          taken_at?: string
          total?: number
          user_id?: string
          wrong?: number
        }
        Update: {
          chapter?: string | null
          client_attempt_id?: string
          correct?: number
          created_at?: string
          duration_sec?: number
          id?: string
          percent?: number
          question_type?: string
          questions?: NonNullable<Json>
          skipped?: number
          subject?: string
          taken_at?: string
          total?: number
          user_id?: string
          wrong?: number
        }
        Relationships: []
      }
      founder_profile: {
        Row: {
          content: NonNullable<Json>
          id: string
          published: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          id?: string
          published?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: NonNullable<Json>
          id?: string
          published?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      free_premium_trials: {
        Row: {
          created_at: string
          expires_at: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          started_at: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      learning_activity: {
        Row: {
          last_visited_at: string
          screen_id: string
          user_id: string
          visits: number
        }
        ComputedFields: never
        Insert: {
          last_visited_at?: string
          screen_id: string
          user_id: string
          visits?: number
        }
        Update: {
          last_visited_at?: string
          screen_id?: string
          user_id?: string
          visits?: number
        }
        Relationships: []
      }
      master_coin_redemptions: {
        Row: {
          catalog_item_id: string
          coin_cost: number
          created_at: string
          id: string
          request_id: string
          review_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          title_snapshot: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          catalog_item_id: string
          coin_cost: number
          created_at?: string
          id?: string
          request_id: string
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title_snapshot: string
          user_id: string
        }
        Update: {
          catalog_item_id?: string
          coin_cost?: number
          created_at?: string
          id?: string
          request_id?: string
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title_snapshot?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "master_coin_redemptions_catalog_item_id_fkey"
            columns: ["catalog_item_id"]
            isOneToOne: false
            referencedRelation: "master_coin_reward_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "master_coin_redemptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      master_coin_reward_catalog: {
        Row: {
          coin_cost: number | null
          created_at: string
          created_by: string | null
          description: string
          enabled: boolean
          id: string
          reward_type: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coin_cost?: number | null
          created_at?: string
          created_by?: string | null
          description?: string
          enabled?: boolean
          id?: string
          reward_type: string
          title: string
          updated_at?: string
        }
        Update: {
          coin_cost?: number | null
          created_at?: string
          created_by?: string | null
          description?: string
          enabled?: boolean
          id?: string
          reward_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      master_coin_reward_claims: {
        Row: {
          activity_key: string
          category_snapshot: string
          coin_amount_snapshot: number
          created_at: string
          id: string
          reference_id: string
          review_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
          xp_amount_snapshot: number
        }
        ComputedFields: never
        Insert: {
          activity_key: string
          category_snapshot: string
          coin_amount_snapshot: number
          created_at?: string
          id?: string
          reference_id: string
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
          xp_amount_snapshot?: number
        }
        Update: {
          activity_key?: string
          category_snapshot?: string
          coin_amount_snapshot?: number
          created_at?: string
          id?: string
          reference_id?: string
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
          xp_amount_snapshot?: number
        }
        Relationships: [
          {
            foreignKeyName: "master_coin_reward_claims_activity_key_fkey"
            columns: ["activity_key"]
            isOneToOne: false
            referencedRelation: "master_coin_reward_rules"
            referencedColumns: ["activity_key"]
          },
          {
            foreignKeyName: "master_coin_reward_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      master_coin_reward_rules: {
        Row: {
          activity_key: string
          category: string
          coin_amount: number | null
          enabled: boolean
          title: string
          updated_at: string
          updated_by: string | null
          xp_amount: number
        }
        ComputedFields: never
        Insert: {
          activity_key: string
          category: string
          coin_amount?: number | null
          enabled?: boolean
          title: string
          updated_at?: string
          updated_by?: string | null
          xp_amount?: number
        }
        Update: {
          activity_key?: string
          category?: string
          coin_amount?: number | null
          enabled?: boolean
          title?: string
          updated_at?: string
          updated_by?: string | null
          xp_amount?: number
        }
        Relationships: []
      }
      music_albums: {
        Row: {
          cover_url: string | null
          created_at: string
          id: string
          name: string
          singer_id: string
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          id: string
          name: string
          singer_id: string
          source_url?: string | null
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          id?: string
          name?: string
          singer_id?: string
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "music_albums_singer_id_fkey"
            columns: ["singer_id"]
            isOneToOne: false
            referencedRelation: "music_singers"
            referencedColumns: ["id"]
          },
        ]
      }
      music_catalog_entries: {
        Row: {
          album: string | null
          artist: string
          country: string
          cover_url: string | null
          created_at: string
          duration_seconds: number | null
          external_url: string
          genre: string | null
          id: string
          is_active: boolean
          language: string
          popularity: number
          sort_order: number
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          album?: string | null
          artist: string
          country: string
          cover_url?: string | null
          created_at?: string
          duration_seconds?: number | null
          external_url: string
          genre?: string | null
          id?: string
          is_active?: boolean
          language: string
          popularity?: number
          sort_order?: number
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          album?: string | null
          artist?: string
          country?: string
          cover_url?: string | null
          created_at?: string
          duration_seconds?: number | null
          external_url?: string
          genre?: string | null
          id?: string
          is_active?: boolean
          language?: string
          popularity?: number
          sort_order?: number
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      music_favorites: {
        Row: {
          created_at: string
          song_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          song_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          song_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_favorites_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "music_songs"
            referencedColumns: ["id"]
          },
        ]
      }
      music_listening_history: {
        Row: {
          id: string
          played_at: string
          song_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          played_at?: string
          song_id: string
          user_id: string
        }
        Update: {
          id?: string
          played_at?: string
          song_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_listening_history_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "music_songs"
            referencedColumns: ["id"]
          },
        ]
      }
      music_playlist_songs: {
        Row: {
          playlist_id: string
          position: number
          song_id: string
        }
        ComputedFields: never
        Insert: {
          playlist_id: string
          position?: number
          song_id: string
        }
        Update: {
          playlist_id?: string
          position?: number
          song_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_playlist_songs_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "music_playlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "music_playlist_songs_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "music_songs"
            referencedColumns: ["id"]
          },
        ]
      }
      music_playlists: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      music_singers: {
        Row: {
          channel_url: string
          id: string
          is_featured: boolean
          name: string
          region: string
        }
        ComputedFields: never
        Insert: {
          channel_url: string
          id: string
          is_featured?: boolean
          name: string
          region?: string
        }
        Update: {
          channel_url?: string
          id?: string
          is_featured?: boolean
          name?: string
          region?: string
        }
        Relationships: []
      }
      music_songs: {
        Row: {
          album_id: string | null
          category: string
          created_at: string
          duration_seconds: number | null
          genre: string | null
          id: string
          is_active: boolean
          is_featured: boolean
          language: string
          singer_id: string
          source_url: string
          title: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          album_id?: string | null
          category?: string
          created_at?: string
          duration_seconds?: number | null
          genre?: string | null
          id: string
          is_active?: boolean
          is_featured?: boolean
          language?: string
          singer_id: string
          source_url: string
          title: string
          video_id: string
        }
        Update: {
          album_id?: string | null
          category?: string
          created_at?: string
          duration_seconds?: number | null
          genre?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          language?: string
          singer_id?: string
          source_url?: string
          title?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_songs_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "music_albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "music_songs_singer_id_fkey"
            columns: ["singer_id"]
            isOneToOne: false
            referencedRelation: "music_singers"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
      pdf_documents: {
        Row: {
          authorization_confirmed: boolean
          board: string | null
          created_at: string
          created_by: string
          education_type: string
          file_name: string
          file_size: number
          id: string
          kind: string
          mime_type: string
          provider: string | null
          published: boolean
          source_url: string
          storage_path: string
          student_class: number
          subject: string
          title: string
          updated_at: string
          verified: boolean
          year: number | null
        }
        ComputedFields: never
        Insert: {
          authorization_confirmed?: boolean
          board?: string | null
          created_at?: string
          created_by: string
          education_type: string
          file_name: string
          file_size: number
          id?: string
          kind: string
          mime_type?: string
          provider?: string | null
          published?: boolean
          source_url: string
          storage_path: string
          student_class: number
          subject: string
          title: string
          updated_at?: string
          verified?: boolean
          year?: number | null
        }
        Update: {
          authorization_confirmed?: boolean
          board?: string | null
          created_at?: string
          created_by?: string
          education_type?: string
          file_name?: string
          file_size?: number
          id?: string
          kind?: string
          mime_type?: string
          provider?: string | null
          published?: boolean
          source_url?: string
          storage_path?: string
          student_class?: number
          subject?: string
          title?: string
          updated_at?: string
          verified?: boolean
          year?: number | null
        }
        Relationships: []
      }
      premium_coin_trials: {
        Row: {
          coins_spent: number
          created_at: string
          duration_minutes: number
          expires_at: string
          id: string
          request_id: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coins_spent: number
          created_at?: string
          duration_minutes: number
          expires_at: string
          id?: string
          request_id: string
          started_at?: string
          user_id: string
        }
        Update: {
          coins_spent?: number
          created_at?: string
          duration_minutes?: number
          expires_at?: string
          id?: string
          request_id?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age: number | null
          avatar_url: string | null
          created_at: string
          district: string | null
          division: string | null
          education_type: string | null
          full_name: string | null
          phone: string | null
          preferences: NonNullable<Json>
          public_nickname: string | null
          public_student_id: string | null
          ranking_details_public: boolean
          ranking_public: boolean
          ssc_batch: string | null
          student_class: number | null
          student_group: string | null
          student_roll: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          avatar_url?: string | null
          created_at?: string
          district?: string | null
          division?: string | null
          education_type?: string | null
          full_name?: string | null
          phone?: string | null
          preferences?: NonNullable<Json>
          public_nickname?: string | null
          public_student_id?: string | null
          ranking_details_public?: boolean
          ranking_public?: boolean
          ssc_batch?: string | null
          student_class?: number | null
          student_group?: string | null
          student_roll?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          age?: number | null
          avatar_url?: string | null
          created_at?: string
          district?: string | null
          division?: string | null
          education_type?: string | null
          full_name?: string | null
          phone?: string | null
          preferences?: NonNullable<Json>
          public_nickname?: string | null
          public_student_id?: string | null
          ranking_details_public?: boolean
          ranking_public?: boolean
          ssc_batch?: string | null
          student_class?: number | null
          student_group?: string | null
          student_roll?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      purchased_credit_wallets: {
        Row: {
          balance: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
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
      question_generation_history: {
        Row: {
          chapter: string | null
          created_at: string
          difficulty: string
          fingerprint: string
          generation_id: string
          id: string
          question_text: string
          question_type: string
          source_method: string
          subject: string
          topic: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chapter?: string | null
          created_at?: string
          difficulty: string
          fingerprint: string
          generation_id: string
          id?: string
          question_text: string
          question_type: string
          source_method?: string
          subject: string
          topic?: string | null
          user_id: string
        }
        Update: {
          chapter?: string | null
          created_at?: string
          difficulty?: string
          fingerprint?: string
          generation_id?: string
          id?: string
          question_text?: string
          question_type?: string
          source_method?: string
          subject?: string
          topic?: string | null
          user_id?: string
        }
        Relationships: []
      }
      reels_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      reels_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          user_id: string
          video_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reels_comments_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "reels_videos"
            referencedColumns: ["id"]
          },
        ]
      }
      reels_conversations: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          participant_a: string
          participant_b: string
          request_status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          participant_a: string
          participant_b: string
          request_status?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          participant_a?: string
          participant_b?: string
          request_status?: string
        }
        Relationships: []
      }
      reels_followers: {
        Row: {
          created_at: string
          followed_id: string
          follower_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          followed_id: string
          follower_id: string
          id?: string
        }
        Update: {
          created_at?: string
          followed_id?: string
          follower_id?: string
          id?: string
        }
        Relationships: []
      }
      reels_likes: {
        Row: {
          created_at: string
          id: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reels_likes_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "reels_videos"
            referencedColumns: ["id"]
          },
        ]
      }
      reels_messages: {
        Row: {
          attachment_path: string | null
          attachment_type: string | null
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_path?: string | null
          attachment_type?: string | null
          body?: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          attachment_path?: string | null
          attachment_type?: string | null
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reels_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "reels_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      reels_notifications: {
        Row: {
          actor_id: string
          created_at: string
          entity_id: string | null
          id: string
          kind: string
          read_at: string | null
          recipient_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          entity_id?: string | null
          id?: string
          kind: string
          read_at?: string | null
          recipient_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          entity_id?: string | null
          id?: string
          kind?: string
          read_at?: string | null
          recipient_id?: string
        }
        Relationships: []
      }
      reels_profiles: {
        Row: {
          avatar_path: string | null
          bio: string
          created_at: string
          full_name: string
          handle: string
          ssc_batch: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          bio?: string
          created_at?: string
          full_name: string
          handle: string
          ssc_batch?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_path?: string | null
          bio?: string
          created_at?: string
          full_name?: string
          handle?: string
          ssc_batch?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reels_reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_id: string
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          reporter_id: string
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      reels_saved_videos: {
        Row: {
          created_at: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reels_saved_videos_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "reels_videos"
            referencedColumns: ["id"]
          },
        ]
      }
      reels_stories: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          media_type: string
          privacy: string
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          media_type: string
          privacy?: string
          storage_path: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          privacy?: string
          storage_path?: string
          user_id?: string
        }
        Relationships: []
      }
      reels_story_reactions: {
        Row: {
          created_at: string
          id: string
          reaction: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reaction: string
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reaction?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reels_story_reactions_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "reels_stories"
            referencedColumns: ["id"]
          },
        ]
      }
      reels_story_views: {
        Row: {
          story_id: string
          viewed_at: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          story_id: string
          viewed_at?: string
          viewer_id: string
        }
        Update: {
          story_id?: string
          viewed_at?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reels_story_views_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "reels_stories"
            referencedColumns: ["id"]
          },
        ]
      }
      reels_video_views: {
        Row: {
          created_at: string
          video_id: string
          viewed_on: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          video_id: string
          viewed_on?: string
          viewer_id: string
        }
        Update: {
          created_at?: string
          video_id?: string
          viewed_on?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reels_video_views_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "reels_videos"
            referencedColumns: ["id"]
          },
        ]
      }
      reels_videos: {
        Row: {
          caption: string
          created_at: string
          hashtags: string[]
          id: string
          media_type: string
          music_song_id: string | null
          privacy: string
          status: string
          storage_path: string
          thumbnail_path: string | null
          updated_at: string
          user_id: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          hashtags?: string[]
          id?: string
          media_type?: string
          music_song_id?: string | null
          privacy?: string
          status?: string
          storage_path: string
          thumbnail_path?: string | null
          updated_at?: string
          user_id: string
          view_count?: number
        }
        Update: {
          caption?: string
          created_at?: string
          hashtags?: string[]
          id?: string
          media_type?: string
          music_song_id?: string | null
          privacy?: string
          status?: string
          storage_path?: string
          thumbnail_path?: string | null
          updated_at?: string
          user_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "reels_videos_music_song_id_fkey"
            columns: ["music_song_id"]
            isOneToOne: false
            referencedRelation: "music_songs"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_words: {
        Row: {
          created_at: string
          id: string
          meaning: string
          pinned: boolean
          user_id: string
          word: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          meaning?: string
          pinned?: boolean
          user_id?: string
          word: string
        }
        Update: {
          created_at?: string
          id?: string
          meaning?: string
          pinned?: boolean
          user_id?: string
          word?: string
        }
        Relationships: []
      }
      school_book_sections: {
        Row: {
          book_id: string
          id: string
          lesson_text: string | null
          page_start: number | null
          parent_id: string | null
          published: boolean
          section_type: string
          sort_order: number
          source_url: string
          title: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          book_id: string
          id?: string
          lesson_text?: string | null
          page_start?: number | null
          parent_id?: string | null
          published?: boolean
          section_type: string
          sort_order?: number
          source_url: string
          title: string
          verified?: boolean
        }
        Update: {
          book_id?: string
          id?: string
          lesson_text?: string | null
          page_start?: number | null
          parent_id?: string | null
          published?: boolean
          section_type?: string
          sort_order?: number
          source_url?: string
          title?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "school_book_sections_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "school_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "school_book_sections_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "school_book_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      school_books: {
        Row: {
          classes: number[]
          edition: number
          education_type: string
          id: string
          medium: string
          published: boolean
          read_url: string | null
          sort_order: number
          source_url: string
          title: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          classes: number[]
          edition?: number
          education_type?: string
          id: string
          medium?: string
          published?: boolean
          read_url?: string | null
          sort_order?: number
          source_url: string
          title: string
          verified_at?: string | null
        }
        Update: {
          classes?: number[]
          edition?: number
          education_type?: string
          id?: string
          medium?: string
          published?: boolean
          read_url?: string | null
          sort_order?: number
          source_url?: string
          title?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      skill_catalog: {
        Row: {
          category: string
          category_key: string
          created_at: string
          created_by: string | null
          description: string
          icon: string
          learning_level: string
          lessons: NonNullable<Json>
          name: string
          practice_tasks: NonNullable<Json>
          published: boolean
          skill_id: string
          updated_at: string
          workspace_kind: string
          workspace_label: string
          workspace_profile: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          category: string
          category_key: string
          created_at?: string
          created_by?: string | null
          description?: string
          icon?: string
          learning_level?: string
          lessons?: NonNullable<Json>
          name: string
          practice_tasks?: NonNullable<Json>
          published?: boolean
          skill_id: string
          updated_at?: string
          workspace_kind?: string
          workspace_label?: string
          workspace_profile?: NonNullable<Json>
        }
        Update: {
          category?: string
          category_key?: string
          created_at?: string
          created_by?: string | null
          description?: string
          icon?: string
          learning_level?: string
          lessons?: NonNullable<Json>
          name?: string
          practice_tasks?: NonNullable<Json>
          published?: boolean
          skill_id?: string
          updated_at?: string
          workspace_kind?: string
          workspace_label?: string
          workspace_profile?: NonNullable<Json>
        }
        Relationships: []
      }
      skill_practice_attempts: {
        Row: {
          ai_feedback: string | null
          ai_score: number | null
          attachments: NonNullable<Json>
          created_at: string
          difficulty: string
          id: string
          practice_mode: string
          skill_id: string
          status: string
          submission_text: string
          task_id: string
          task_text: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_feedback?: string | null
          ai_score?: number | null
          attachments?: NonNullable<Json>
          created_at?: string
          difficulty?: string
          id?: string
          practice_mode: string
          skill_id: string
          status?: string
          submission_text?: string
          task_id: string
          task_text?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_feedback?: string | null
          ai_score?: number | null
          attachments?: NonNullable<Json>
          created_at?: string
          difficulty?: string
          id?: string
          practice_mode?: string
          skill_id?: string
          status?: string
          submission_text?: string
          task_id?: string
          task_text?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_practice_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      skill_progress: {
        Row: {
          completed_lesson_ids: string[]
          id: string
          last_lesson_id: string | null
          last_opened_screen: string
          learning_history: NonNullable<Json>
          learning_seconds: number
          quiz_scores: NonNullable<Json>
          saved_lesson_ids: string[]
          skill_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_lesson_ids?: string[]
          id?: string
          last_lesson_id?: string | null
          last_opened_screen?: string
          learning_history?: NonNullable<Json>
          learning_seconds?: number
          quiz_scores?: NonNullable<Json>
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
          learning_history?: NonNullable<Json>
          learning_seconds?: number
          quiz_scores?: NonNullable<Json>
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
          project_data: NonNullable<Json>
          skill_id: string
          title: string
          updated_at: string
          user_id: string
          workspace_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          project_data?: NonNullable<Json>
          skill_id: string
          title?: string
          updated_at?: string
          user_id: string
          workspace_type: string
        }
        Update: {
          created_at?: string
          id?: string
          project_data?: NonNullable<Json>
          skill_id?: string
          title?: string
          updated_at?: string
          user_id?: string
          workspace_type?: string
        }
        Relationships: []
      }
      student_certificates: {
        Row: {
          age: string | null
          attempt_id: string
          certificate_code: string
          certificate_type: string
          district: string | null
          exam_date: string
          extra_info: string | null
          full_name: string
          grade: string
          id: string
          issued_at: string
          marks: number
          registration_no: string | null
          school: string | null
          ssc_batch: string | null
          status: string
          student_class: string | null
          student_roll: string | null
          subject: string
          total_marks: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age?: string | null
          attempt_id: string
          certificate_code?: string
          certificate_type: string
          district?: string | null
          exam_date: string
          extra_info?: string | null
          full_name: string
          grade: string
          id?: string
          issued_at?: string
          marks: number
          registration_no?: string | null
          school?: string | null
          ssc_batch?: string | null
          status?: string
          student_class?: string | null
          student_roll?: string | null
          subject: string
          total_marks?: number
          user_id: string
        }
        Update: {
          age?: string | null
          attempt_id?: string
          certificate_code?: string
          certificate_type?: string
          district?: string | null
          exam_date?: string
          extra_info?: string | null
          full_name?: string
          grade?: string
          id?: string
          issued_at?: string
          marks?: number
          registration_no?: string | null
          school?: string | null
          ssc_batch?: string | null
          status?: string
          student_class?: string | null
          student_roll?: string | null
          subject?: string
          total_marks?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_certificates_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: true
            referencedRelation: "certificate_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      student_logins: {
        Row: {
          batch: string
          created_at: string
          full_name: string
          user_id: string
        }
        ComputedFields: never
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
          mind_map: NonNullable<Json>
          playlist_order: number
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          duration_seconds?: number | null
          file_path: string
          file_size: number
          id?: string
          mime_type: string
          mind_map?: NonNullable<Json>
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
          mind_map?: NonNullable<Json>
          playlist_order?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      student_xp_events: {
        Row: {
          category: string
          created_at: string
          event_key: string
          id: string
          points: number
          source_id: string
          source_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          event_key: string
          id?: string
          points: number
          source_id: string
          source_type: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          event_key?: string
          id?: string
          points?: number
          source_id?: string
          source_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_xp_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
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
        ComputedFields: never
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
        ComputedFields: never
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
      super_admin_email_allowlist: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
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
        ComputedFields: never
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
      word_lookup_cache: {
        Row: {
          created_at: string
          result: NonNullable<Json>
          word: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          result: NonNullable<Json>
          word: string
        }
        Update: {
          created_at?: string
          result?: NonNullable<Json>
          word?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_adjust_student_xp: {
        Args: {
          _category: string
          _points: number
          _reason: string
          _target_user_id: string
        }
        Returns: Json
      }
      admin_archive_school_item: {
        Args: { _book_id: string; _section_id?: string }
        Returns: undefined
      }
      admin_assign_school_content: {
        Args: { _book_id: string; _content_id: string; _section_id?: string }
        Returns: string
      }
      admin_create_education_lesson: {
        Args: {
          _description: string
          _payload: Json
          _published: boolean
          _subject: string
          _title: string
        }
        Returns: string
      }
      admin_create_pdf_document: {
        Args: {
          _authorization_confirmed: boolean
          _board: string
          _education_type: string
          _file_name: string
          _file_size: number
          _kind: string
          _provider: string
          _published: boolean
          _source_url: string
          _storage_path: string
          _student_class: number
          _subject: string
          _title: string
          _verified: boolean
          _year: number
        }
        Returns: string
      }
      admin_delete_banner: { Args: { _id: string }; Returns: boolean }
      admin_delete_education_lesson: { Args: { _id: string }; Returns: boolean }
      admin_delete_skill_catalog: {
        Args: { _skill_id: string }
        Returns: boolean
      }
      admin_get_ai_credit_settings: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_get_ai_voice_usage_cost: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      admin_get_coin_reward_claim_evidence: {
        Args: { _claim_id: string }
        Returns: Json
      }
      admin_get_user_details: { Args: { _user_id: string }; Returns: Json }
      admin_list_ai_update_requests: {
        Args: { _limit?: number; _offset?: number }
        Returns: {
          additional_instructions: string
          approved_at: string
          created_at: string
          current_configuration: string
          description: string
          expected_result: string
          id: string
          personal_setting_key: string
          personal_setting_value: string
          requested_changes: string
          review_note: string
          scope: string
          status: string
          target_feature: string
          update_name: string
        }[]
      }
      admin_list_audit_logs: {
        Args: { _limit: number; _offset: number }
        Returns: {
          action: string
          actor_user_id: string
          created_at: string
          details: Json
          id: string
          reason: string
          resource_id: string
          resource_type: string
          target_user_id: string
        }[]
      }
      admin_list_coin_wallets: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance: number
          email: string
          full_name: string
          updated_at: string
          user_id: string
        }[]
      }
      admin_list_credit_payments: {
        Args: Record<PropertyKey, never>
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
      admin_list_education_lessons: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          description: string
          id: string
          payload: Json
          published: boolean
          subject: string
          title: string
          updated_at: string
        }[]
      }
      admin_list_pending_subscriptions: {
        Args: Record<PropertyKey, never>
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
      admin_list_skill_catalog: {
        Args: Record<PropertyKey, never>
        Returns: {
          category: string
          category_key: string
          created_at: string
          description: string
          icon: string
          learning_level: string
          lessons: Json
          name: string
          practice_tasks: Json
          published: boolean
          skill_id: string
          updated_at: string
          workspace_kind: string
          workspace_label: string
          workspace_profile: Json
        }[]
      }
      admin_list_skill_progress: {
        Args: { _limit?: number; _offset?: number; _query?: string }
        Returns: {
          active_projects: number
          completed_lesson_ids: string[]
          full_name: string
          learning_seconds: number
          skill_id: string
          skill_name: string
          ssc_batch: string
          submitted_practices: number
          updated_at: string
          user_id: string
        }[]
      }
      admin_list_user_profiles: {
        Args: Record<PropertyKey, never>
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
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          id: string
        }[]
      }
      admin_publish_content: {
        Args: {
          _description: string
          _kind: string
          _payload: Json
          _subject: string
          _title: string
        }
        Returns: string
      }
      admin_review_ai_update_request: {
        Args: { _decision: string; _request_id: string; _review_note?: string }
        Returns: Json
      }
      admin_review_credit_coin_price_change: {
        Args: { _decision: string; _request_id: string }
        Returns: Json
      }
      admin_review_credit_payment: {
        Args: { _decision: string; _payment_id: string }
        Returns: boolean
      }
      admin_review_master_coin_redemption: {
        Args: { _decision: string; _reason: string; _redemption_id: string }
        Returns: Json
      }
      admin_review_master_coin_reward_claim: {
        Args: { _claim_id: string; _decision: string; _reason: string }
        Returns: Json
      }
      admin_review_subscription: {
        Args: { _decision: string; _subscription_id: string }
        Returns: boolean
      }
      admin_save_founder_profile: {
        Args: { _content: Json; _published: boolean }
        Returns: undefined
      }
      admin_save_school_section: {
        Args: {
          _book_id: string
          _order?: number
          _parent?: string
          _published?: boolean
          _source: string
          _text?: string
          _title: string
          _type: string
          _verified?: boolean
        }
        Returns: string
      }
      admin_search_user_profiles: {
        Args: { _limit: number; _offset: number; _query: string }
        Returns: {
          coin_balance: number
          created_at: string
          email: string
          full_name: string
          id: string
          is_suspended: boolean
          last_sign_in_at: string
          phone: string
          premium_status: string
          ssc_batch: string
          total_count: number
        }[]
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
      admin_set_ai_credit_settings: {
        Args: {
          _chat_credits_per_message: number
          _message_billing_enabled: boolean
          _voice_billing_enabled: boolean
          _voice_credits_per_session: number
        }
        Returns: Json
      }
      admin_set_ai_model_slot: {
        Args: { _display_name: string; _id: string; _is_enabled: boolean }
        Returns: boolean
      }
      admin_set_ai_voice_usage_cost: {
        Args: { _credits: number }
        Returns: number
      }
      admin_set_certificate_status: {
        Args: { _certificate_id: string; _status: string }
        Returns: undefined
      }
      admin_set_credit_coin_price: {
        Args: { _coins: number; _credits: number }
        Returns: Json
      }
      admin_set_pdf_document_status: {
        Args: { _id: string; _published: boolean; _verified: boolean }
        Returns: undefined
      }
      admin_set_student_scope: {
        Args: {
          _education_type: string
          _reason: string
          _student_class: number
          _user_id: string
        }
        Returns: undefined
      }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_upsert_banner: {
        Args: {
          _cta_text: string
          _description: string
          _display_order: number
          _expires_at: string
          _id: string
          _image_path: string
          _is_active: boolean
          _starts_at: string
          _target_url: string
          _title: string
          _video_path: string
        }
        Returns: string
      }
      admin_upsert_education_lesson: {
        Args: {
          _description: string
          _id: string
          _payload: Json
          _published: boolean
          _subject: string
          _title: string
        }
        Returns: string
      }
      admin_upsert_master_coin_catalog: {
        Args: {
          _coin_cost: number
          _description: string
          _enabled: boolean
          _id: string
          _reward_type: string
          _title: string
        }
        Returns: string
      }
      admin_upsert_master_coin_reward_rule: {
        Args: {
          _activity_key: string
          _coin_amount: number
          _enabled: boolean
          _title: string
          _xp_amount: number
        }
        Returns: boolean
      }
      admin_upsert_school_book: {
        Args: {
          _classes: number[]
          _edition: number
          _education_type: string
          _id: string
          _published?: boolean
          _read_url?: string
          _source: string
          _title: string
          _verified?: boolean
        }
        Returns: string
      }
      admin_upsert_school_section: {
        Args: {
          _book_id: string
          _id?: string
          _order?: number
          _page?: number
          _parent?: string
          _published?: boolean
          _source: string
          _text?: string
          _title: string
          _type: string
          _verified?: boolean
        }
        Returns: string
      }
      admin_upsert_skill_catalog: {
        Args: {
          _category: string
          _category_key: string
          _description: string
          _icon: string
          _learning_level: string
          _lessons: Json
          _name: string
          _practice_tasks: Json
          _published: boolean
          _skill_id: string
          _workspace_kind: string
          _workspace_label: string
          _workspace_profile: Json
        }
        Returns: string
      }
      apply_personal_ai_update: {
        Args: { _request_id: string; _user_id: string }
        Returns: Json
      }
      apply_study_coin_progress: { Args: { _user_id: string }; Returns: number }
      bootstrap_allowlisted_super_admin: {
        Args: { _user_id: string }
        Returns: boolean
      }
      can_read_pdf_document: { Args: { _path: string }; Returns: boolean }
      can_read_social_media: { Args: { _path: string }; Returns: boolean }
      claim_daily_coin_reward: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      claim_master_coin_reward: {
        Args: { _activity_key: string; _reference_id: string }
        Returns: Json
      }
      consume_ai_message_credit:
        | { Args: { _request_id: string; _user_id: string }; Returns: Json }
        | {
            Args: { _is_voice: boolean; _request_id: string; _user_id: string }
            Returns: Json
          }
        | {
            Args: {
              _is_voice: boolean
              _request_id: string
              _user_id: string
              _voice_session_id: string
            }
            Returns: Json
          }
      consume_chat_credits: {
        Args: { _characters: number; _request_id: string; _user_id: string }
        Returns: Json
      }
      end_ai_voice_session: {
        Args: { _session_id: string; _user_id: string }
        Returns: Json
      }
      get_ai_message_credit_status: {
        Args: { _user_id: string }
        Returns: Json
      }
      get_chat_credit_status: { Args: { _user_id: string }; Returns: Json }
      get_my_master_coin_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_school_content: {
        Args: { _book_id?: string; _kind?: string }
        Returns: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          kind: string
          payload: NonNullable<Json>
          published: boolean
          school_book_id: string | null
          school_section_id: string | null
          student_classes: number[]
          subject: string | null
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "app_content"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_student_ranking: {
        Args: {
          _category?: string
          _district?: string
          _division?: string
          _limit?: number
          _offset?: number
          _period?: string
          _scope?: string
        }
        Returns: Json
      }
      get_student_ranking_filtered: {
        Args: {
          _batch?: string
          _category?: string
          _district?: string
          _division?: string
          _limit?: number
          _offset?: number
          _period?: string
          _scope?: string
        }
        Returns: Json
      }
      get_unpublished_skill_catalog_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_lifetime_free_account: { Args: { _user_id: string }; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      pause_study_coin_timer: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      record_app_banner_event: {
        Args: { _banner_id: string; _event_type: string }
        Returns: boolean
      }
      record_screen_visit: { Args: { _screen: string }; Returns: undefined }
      record_study_coin_heartbeat: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      redeem_coin_credits: {
        Args: { _credits: number; _request_id: string }
        Returns: Json
      }
      redeem_coin_premium_trial: {
        Args: { _coins: number; _request_id: string }
        Returns: Json
      }
      redeem_master_coin_reward: {
        Args: { _item_id: string; _request_id: string }
        Returns: Json
      }
      refund_failed_ai_message_credit: {
        Args: { _request_id: string; _user_id: string }
        Returns: Json
      }
      request_credit_payment: {
        Args: {
          _credits: number
          _payment_method: string
          _request_id: string
          _transaction_id: string
        }
        Returns: Json
      }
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
      start_ai_voice_session: {
        Args: { _session_id: string; _user_id: string }
        Returns: Json
      }
      start_free_premium_trial: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      start_study_coin_timer: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      submit_ai_update_request: {
        Args: {
          _additional_instructions: string
          _current_configuration: string
          _description: string
          _expected_result: string
          _personal_setting_key: string
          _personal_setting_value: string
          _requested_changes: string
          _scope: string
          _target_feature: string
          _update_name: string
          _user_id: string
        }
        Returns: string
      }
      verify_admin_username: { Args: { _username: string }; Returns: boolean }
      verify_certificate: {
        Args: { _code: string }
        Returns: {
          certificate_code: string
          certificate_type: string
          exam_date: string
          full_name: string
          grade: string
          issued_at: string
          marks: number
          status: string
          subject: string
          total_marks: number
        }[]
      }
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
