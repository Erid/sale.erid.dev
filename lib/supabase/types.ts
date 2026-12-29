export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          name_en: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          name_en: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          name_en?: string
          slug?: string
        }
        Relationships: []
      }
      checkout_counts: {
        Row: {
          hour: string
          requests: number
          visitor: string
        }
        ComputedFields: never
        Insert: {
          hour: string
          requests: number
          visitor: string
        }
        Update: {
          hour?: string
          requests?: number
          visitor?: string
        }
        Relationships: []
      }
      customer_items: {
        Row: {
          cancelled_at: string | null
          customer_id: string | null
          delivered_at: string | null
          fulfillment_status: string
          id: string
          item_id: string
          notes: string | null
          paid_at: string | null
          payment_status: string
          refunded_at: string | null
          requested_at: string
          sold_at: string | null
          state: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          customer_id?: string | null
          delivered_at?: string | null
          fulfillment_status?: string
          id?: string
          item_id: string
          notes?: string | null
          paid_at?: string | null
          payment_status?: string
          refunded_at?: string | null
          requested_at?: string
          sold_at?: string | null
          state?: string
        }
        Update: {
          cancelled_at?: string | null
          customer_id?: string | null
          delivered_at?: string | null
          fulfillment_status?: string
          id?: string
          item_id?: string
          notes?: string | null
          paid_at?: string | null
          payment_status?: string
          refunded_at?: string | null
          requested_at?: string
          sold_at?: string | null
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_items_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          phone: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      item_images: {
        Row: {
          alt_text: string | null
          created_at: string
          height: number
          id: string
          is_primary: boolean
          item_id: string
          sort_order: number
          storage_path: string
          width: number
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          height: number
          id?: string
          is_primary?: boolean
          item_id: string
          sort_order?: number
          storage_path: string
          width: number
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          height?: number
          id?: string
          is_primary?: boolean
          item_id?: string
          sort_order?: number
          storage_path?: string
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "item_images_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
        ]
      }
      item_tags: {
        Row: {
          item_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          item_id: string
          tag_id: string
        }
        Update: {
          item_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_tags_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      items: {
        Row: {
          availability_status: string
          category_id: string | null
          comparison_price: number | null
          comparison_url: string | null
          condition: string
          created_at: string
          currency: string
          description: string | null
          description_en: string | null
          id: string
          location_area: string | null
          name: string
          name_en: string | null
          price: number
          quantity: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability_status?: string
          category_id?: string | null
          comparison_price?: number | null
          comparison_url?: string | null
          condition?: string
          created_at?: string
          currency?: string
          description?: string | null
          description_en?: string | null
          id?: string
          location_area?: string | null
          name: string
          name_en?: string | null
          price?: number
          quantity?: number
          slug: string
          updated_at?: string
        }
        Update: {
          availability_status?: string
          category_id?: string | null
          comparison_price?: number | null
          comparison_url?: string | null
          condition?: string
          created_at?: string
          currency?: string
          description?: string | null
          description_en?: string | null
          id?: string
          location_area?: string | null
          name?: string
          name_en?: string | null
          price?: number
          quantity?: number
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      list_items: {
        Row: {
          item_id: string
          list_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          item_id: string
          list_id: string
          sort_order?: number
        }
        Update: {
          item_id?: string
          list_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "list_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "lists"
            referencedColumns: ["id"]
          },
        ]
      }
      lists: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_public: boolean
          name: string
          show_sold_items: boolean
          slug: string
          updated_at: string
          whatsapp_phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          name: string
          show_sold_items?: boolean
          slug: string
          updated_at?: string
          whatsapp_phone: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          name?: string
          show_sold_items?: boolean
          slug?: string
          updated_at?: string
          whatsapp_phone?: string
        }
        Relationships: []
      }
      tags: {
        Row: {
          created_at: string
          id: string
          name: string
          name_en: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          name_en: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          name_en?: string
          slug?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      count_checkout: { Args: { p_visitor: string }; Returns: boolean }
      dashboard_totals: {
        Args: Record<PropertyKey, never>
        Returns: {
          available: number
          collected: number
          currency: string
          items: number
          requested: number
          sold: number
          to_collect: number
          to_deliver: number
        }[]
      }
      request_item: {
        Args: {
          p_item_id: string
          p_name: string
          p_notes?: string
          p_phone: string
          p_req_notes?: string
        }
        Returns: string
      }
      save_item: {
        Args: { existing_id?: string; item_data: Json; list_ids: string[]; tag_ids: string[] }
        Returns: string
      }
      save_list: {
        Args: { existing_id?: string; item_ids: string[]; list_data: Json }
        Returns: string
      }
      search_items: {
        Args: { list_slug?: string; query?: string }
        Returns: {
          availability_status: string
          category_id: string | null
          comparison_price: number | null
          comparison_url: string | null
          condition: string
          created_at: string
          currency: string
          description: string | null
          description_en: string | null
          id: string
          location_area: string | null
          name: string
          name_en: string | null
          price: number
          quantity: number
          slug: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "items"
          isOneToOne: false
          isSetofReturn: true
        }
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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
