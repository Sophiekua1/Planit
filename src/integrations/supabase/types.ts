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
      activity: {
        Row: {
          created_at: string
          detail: string
          id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          created_at?: string
          detail?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cleanup_notices: {
        Row: {
          created_at: string
          id: string
          planner_name: string
          removed: number
          seen: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          planner_name?: string
          removed?: number
          seen?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          planner_name?: string
          removed?: number
          seen?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cleanup_notices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_addressee_id_fkey"
            columns: ["addressee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      jira_connections: {
        Row: {
          expires_at: string
          tokens_ciphertext: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          tokens_ciphertext: string
          updated_at?: string
          user_id: string
        }
        Update: {
          expires_at?: string
          tokens_ciphertext?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jira_connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      jira_oauth_states: {
        Row: {
          expires_at: string
          state_hash: string
          target_origin: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          state_hash: string
          target_origin: string
          user_id: string
        }
        Update: {
          expires_at?: string
          state_hash?: string
          target_origin?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jira_oauth_states_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      planner_members: {
        Row: {
          added_at: string
          planner_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          planner_id: string
          user_id: string
        }
        Update: {
          added_at?: string
          planner_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "planner_members_planner_id_fkey"
            columns: ["planner_id"]
            isOneToOne: false
            referencedRelation: "planners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planner_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      planners: {
        Row: {
          category: string
          created_at: string
          emoji: string
          id: string
          mode: string
          name: string
          owner_id: string
          plant_type: number
          subcategory: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          emoji?: string
          id?: string
          mode?: string
          name: string
          owner_id: string
          plant_type?: number
          subcategory?: string
        }
        Update: {
          category?: string
          created_at?: string
          emoji?: string
          id?: string
          mode?: string
          name?: string
          owner_id?: string
          plant_type?: number
          subcategory?: string
        }
        Relationships: [
          {
            foreignKeyName: "planners_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plants_grown: {
        Row: {
          grown_at: string
          id: string
          planner_name: string
          plant_type: number
          stage: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          grown_at?: string
          id?: string
          planner_name?: string
          plant_type: number
          stage: number
          user_id: string
        }
        Update: {
          grown_at?: string
          id?: string
          planner_name?: string
          plant_type?: number
          stage?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plants_grown_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar: string
          best_points: number
          best_tasks: number
          coins: number
          created_at: string
          display_name: string
          id: string
          points: number
          public_leaderboard: boolean
          tasks_completed: number
          username: string
          week_points: number
        }
        ComputedFields: never
        Insert: {
          avatar?: string
          best_points?: number
          best_tasks?: number
          coins?: number
          created_at?: string
          display_name?: string
          id: string
          points?: number
          public_leaderboard?: boolean
          tasks_completed?: number
          username: string
          week_points?: number
        }
        Update: {
          avatar?: string
          best_points?: number
          best_tasks?: number
          coins?: number
          created_at?: string
          display_name?: string
          id?: string
          points?: number
          public_leaderboard?: boolean
          tasks_completed?: number
          username?: string
          week_points?: number
        }
        Relationships: []
      }
      store_items: {
        Row: {
          emoji: string
          id: string
          kind: string
          name: string
          price: number
          rarity: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          emoji: string
          id: string
          kind: string
          name: string
          price: number
          rarity?: string
          sort?: number
        }
        Update: {
          emoji?: string
          id?: string
          kind?: string
          name?: string
          price?: number
          rarity?: string
          sort?: number
        }
        Relationships: []
      }
      suggestion_votes: {
        Row: {
          suggestion_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          suggestion_id: string
          user_id?: string
        }
        Update: {
          suggestion_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suggestion_votes_suggestion_id_fkey"
            columns: ["suggestion_id"]
            isOneToOne: false
            referencedRelation: "suggestions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suggestion_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suggestions: {
        Row: {
          body: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suggestions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee_id: string | null
          category: string
          completed: boolean
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          due_date: string | null
          id: string
          jira_issue_id: string | null
          jira_key: string | null
          jira_site_id: string | null
          jira_url: string | null
          notes: string
          parent_id: string | null
          planner_id: string
          priority: string
          remind_at: string | null
          size: string
          start_date: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          category?: string
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          due_date?: string | null
          id?: string
          jira_issue_id?: string | null
          jira_key?: string | null
          jira_site_id?: string | null
          jira_url?: string | null
          notes?: string
          parent_id?: string | null
          planner_id: string
          priority?: string
          remind_at?: string | null
          size?: string
          start_date?: string | null
          status?: string
          title: string
        }
        Update: {
          assignee_id?: string | null
          category?: string
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          due_date?: string | null
          id?: string
          jira_issue_id?: string | null
          jira_key?: string | null
          jira_site_id?: string | null
          jira_url?: string | null
          notes?: string
          parent_id?: string | null
          planner_id?: string
          priority?: string
          remind_at?: string | null
          size?: string
          start_date?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_planner_id_fkey"
            columns: ["planner_id"]
            isOneToOne: false
            referencedRelation: "planners"
            referencedColumns: ["id"]
          },
        ]
      }
      user_items: {
        Row: {
          bought_at: string
          color: string
          equipped: boolean
          item_id: string
          nickname: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bought_at?: string
          color?: string
          equipped?: boolean
          item_id: string
          nickname?: string
          user_id: string
        }
        Update: {
          bought_at?: string
          color?: string
          equipped?: boolean
          item_id?: string
          nickname?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "store_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      are_friends: { Args: { _a: string; _b: string }; Returns: boolean }
      award_weekly_top3: { Args: Record<PropertyKey, never>; Returns: number }
      buy_item: { Args: { _item: string }; Returns: number }
      can_see_profile: {
        Args: { _target: string; _viewer: string }
        Returns: boolean
      }
      cleanup_old_tasks: { Args: Record<PropertyKey, never>; Returns: number }
      complete_planner: { Args: { _planner: string }; Returns: number }
      find_profile: {
        Args: { _username: string }
        Returns: {
          avatar: string
          display_name: string
          id: string
          username: string
        }[]
      }
      is_planner_member: {
        Args: { _planner: string; _user: string }
        Returns: boolean
      }
      is_planner_owner: {
        Args: { _planner: string; _user: string }
        Returns: boolean
      }
      leaderboard: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar: string
          display_name: string
          id: string
          is_friend: boolean
          points: number
          username: string
          week_points: number
        }[]
      }
      set_equipped: {
        Args: { _item: string; _on: boolean }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
