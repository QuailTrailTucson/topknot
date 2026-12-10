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
      access_logs: {
        Row: {
          changed_by: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["access_status"] | null
          id: string
          note: string | null
          shop_id: string
          to_status: Database["public"]["Enums"]["access_status"] | null
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["access_status"] | null
          id?: string
          note?: string | null
          shop_id: string
          to_status?: Database["public"]["Enums"]["access_status"] | null
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["access_status"] | null
          id?: string
          note?: string | null
          shop_id?: string
          to_status?: Database["public"]["Enums"]["access_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "access_logs_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          admin_email: string
          billing_portal_link: string | null
          id: boolean
          lite_pay_link: string | null
          lite_price: number
          pro_pay_link: string | null
          pro_price: number
          quickbooks_on: boolean
          site_url: string
          stripe_on: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_email?: string
          billing_portal_link?: string | null
          id?: boolean
          lite_pay_link?: string | null
          lite_price?: number
          pro_pay_link?: string | null
          pro_price?: number
          quickbooks_on?: boolean
          site_url?: string
          stripe_on?: boolean
          updated_at?: string
        }
        Update: {
          admin_email?: string
          billing_portal_link?: string | null
          id?: boolean
          lite_pay_link?: string | null
          lite_price?: number
          pro_pay_link?: string | null
          pro_price?: number
          quickbooks_on?: boolean
          site_url?: string
          stripe_on?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          created_at: string
          created_by: string | null
          email: string | null
          equipment: string | null
          gate: string | null
          id: string
          lead_source: Database["public"]["Enums"]["lead_source"] | null
          name: string
          pack: Database["public"]["Enums"]["pack"] | null
          pets: string | null
          phone: string | null
          property: string | null
          quickbooks_customer_id: string | null
          shop_id: string
          stripe_customer_id: string | null
          stripe_payment_method_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          equipment?: string | null
          gate?: string | null
          id?: string
          lead_source?: Database["public"]["Enums"]["lead_source"] | null
          name: string
          pack?: Database["public"]["Enums"]["pack"] | null
          pets?: string | null
          phone?: string | null
          property?: string | null
          quickbooks_customer_id?: string | null
          shop_id: string
          stripe_customer_id?: string | null
          stripe_payment_method_id?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          equipment?: string | null
          gate?: string | null
          id?: string
          lead_source?: Database["public"]["Enums"]["lead_source"] | null
          name?: string
          pack?: Database["public"]["Enums"]["pack"] | null
          pets?: string | null
          phone?: string | null
          property?: string | null
          quickbooks_customer_id?: string | null
          shop_id?: string
          stripe_customer_id?: string | null
          stripe_payment_method_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_leads: {
        Row: {
          created_at: string
          email: string
          feedback_asked_at: string | null
          id: string
          language: Database["public"]["Enums"]["app_language"]
          pack: Database["public"]["Enums"]["pack"]
          shop_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          feedback_asked_at?: string | null
          id?: string
          language?: Database["public"]["Enums"]["app_language"]
          pack: Database["public"]["Enums"]["pack"]
          shop_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          feedback_asked_at?: string | null
          id?: string
          language?: Database["public"]["Enums"]["app_language"]
          pack?: Database["public"]["Enums"]["pack"]
          shop_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "demo_leads_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      device_tokens: {
        Row: {
          created_at: string
          id: string
          platform: string | null
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          platform?: string | null
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string | null
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      email_outbox: {
        Row: {
          body: string
          created_at: string
          error: string | null
          id: string
          reply_to: string | null
          sent_at: string | null
          shop_id: string | null
          subject: string
          to_email: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          error?: string | null
          id?: string
          reply_to?: string | null
          sent_at?: string | null
          shop_id?: string | null
          subject: string
          to_email: string
        }
        Update: {
          body?: string
          created_at?: string
          error?: string | null
          id?: string
          reply_to?: string | null
          sent_at?: string | null
          shop_id?: string | null
          subject?: string
          to_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_outbox_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      estimates: {
        Row: {
          best_description: string | null
          best_price: number | null
          better_description: string | null
          better_price: number | null
          created_at: string
          customer_id: string | null
          followup_count: number
          followup_method: Database["public"]["Enums"]["followup_method"] | null
          followup_note: string | null
          good_description: string | null
          good_price: number | null
          id: string
          job_id: string | null
          name: string
          pack: Database["public"]["Enums"]["pack"] | null
          review_token: string
          shop_id: string
          sold_option: Database["public"]["Enums"]["estimate_option"] | null
          sold_value: number | null
          status: Database["public"]["Enums"]["estimate_status"]
          technician_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          best_description?: string | null
          best_price?: number | null
          better_description?: string | null
          better_price?: number | null
          created_at?: string
          customer_id?: string | null
          followup_count?: number
          followup_method?:
            | Database["public"]["Enums"]["followup_method"]
            | null
          followup_note?: string | null
          good_description?: string | null
          good_price?: number | null
          id?: string
          job_id?: string | null
          name: string
          pack?: Database["public"]["Enums"]["pack"] | null
          review_token?: string
          shop_id: string
          sold_option?: Database["public"]["Enums"]["estimate_option"] | null
          sold_value?: number | null
          status?: Database["public"]["Enums"]["estimate_status"]
          technician_id?: string | null
          updated_at?: string
        }
        Update: {
          best_description?: string | null
          best_price?: number | null
          better_description?: string | null
          better_price?: number | null
          created_at?: string
          customer_id?: string | null
          followup_count?: number
          followup_method?:
            | Database["public"]["Enums"]["followup_method"]
            | null
          followup_note?: string | null
          good_description?: string | null
          good_price?: number | null
          id?: string
          job_id?: string | null
          name?: string
          pack?: Database["public"]["Enums"]["pack"] | null
          review_token?: string
          shop_id?: string
          sold_option?: Database["public"]["Enums"]["estimate_option"] | null
          sold_value?: number | null
          status?: Database["public"]["Enums"]["estimate_status"]
          technician_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "estimates_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          code: string
          created_at: string
          customer_id: string | null
          due_date: string | null
          id: string
          job_id: string | null
          name: string
          pack: Database["public"]["Enums"]["pack"] | null
          paid: boolean
          paid_at: string | null
          paid_by: Database["public"]["Enums"]["payment_method"] | null
          pay_token: string
          payment_note: string | null
          payment_synced_to_qb: boolean
          quickbooks_invoice_id: string | null
          shop_id: string
          stripe_payment_intent: string | null
          stripe_session_id: string | null
          subtotal: number
          tax: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          customer_id?: string | null
          due_date?: string | null
          id?: string
          job_id?: string | null
          name: string
          pack?: Database["public"]["Enums"]["pack"] | null
          paid?: boolean
          paid_at?: string | null
          paid_by?: Database["public"]["Enums"]["payment_method"] | null
          pay_token?: string
          payment_note?: string | null
          payment_synced_to_qb?: boolean
          quickbooks_invoice_id?: string | null
          shop_id: string
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          subtotal?: number
          tax?: number
          total?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          customer_id?: string | null
          due_date?: string | null
          id?: string
          job_id?: string | null
          name?: string
          pack?: Database["public"]["Enums"]["pack"] | null
          paid?: boolean
          paid_at?: string | null
          paid_by?: Database["public"]["Enums"]["payment_method"] | null
          pay_token?: string
          payment_note?: string | null
          payment_synced_to_qb?: boolean
          quickbooks_invoice_id?: string | null
          shop_id?: string
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          subtotal?: number
          tax?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      job_types: {
        Row: {
          created_at: string
          id: string
          name: string
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          shop_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_types_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          customer_id: string | null
          duration_hours: number | null
          id: string
          job_type_id: string | null
          name: string
          pack: Database["public"]["Enums"]["pack"] | null
          plan_id: string | null
          shop_id: string
          start_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          sub_cost: number | null
          sub_paid: boolean
          sub_paid_at: string | null
          subcontractor_id: string | null
          technician_id: string | null
          total: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          duration_hours?: number | null
          id?: string
          job_type_id?: string | null
          name: string
          pack?: Database["public"]["Enums"]["pack"] | null
          plan_id?: string | null
          shop_id: string
          start_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          sub_cost?: number | null
          sub_paid?: boolean
          sub_paid_at?: string | null
          subcontractor_id?: string | null
          technician_id?: string | null
          total?: number | null
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          duration_hours?: number | null
          id?: string
          job_type_id?: string | null
          name?: string
          pack?: Database["public"]["Enums"]["pack"] | null
          plan_id?: string | null
          shop_id?: string
          start_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          sub_cost?: number | null
          sub_paid?: boolean
          sub_paid_at?: string | null
          subcontractor_id?: string | null
          technician_id?: string | null
          total?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_job_type_id_fkey"
            columns: ["job_type_id"]
            isOneToOne: false
            referencedRelation: "job_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "recurring_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_subcontractor_id_fkey"
            columns: ["subcontractor_id"]
            isOneToOne: false
            referencedRelation: "subcontractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
        ]
      }
      line_items: {
        Row: {
          created_at: string
          description: string
          draft_owner: string | null
          id: string
          invoice_id: string | null
          price: number
          quantity: number
          shop_id: string
          total: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          draft_owner?: string | null
          id?: string
          invoice_id?: string | null
          price?: number
          quantity?: number
          shop_id: string
          total?: never
        }
        Update: {
          created_at?: string
          description?: string
          draft_owner?: string | null
          id?: string
          invoice_id?: string | null
          price?: number
          quantity?: number
          shop_id?: string
          total?: never
        }
        Relationships: [
          {
            foreignKeyName: "line_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "line_items_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_plans: {
        Row: {
          created_at: string
          id: string
          name: string
          pack: Database["public"]["Enums"]["pack"] | null
          perks: string | null
          price: number | null
          shop_id: string
          updated_at: string
          visits: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          pack?: Database["public"]["Enums"]["pack"] | null
          perks?: string | null
          price?: number | null
          shop_id: string
          updated_at?: string
          visits?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          pack?: Database["public"]["Enums"]["pack"] | null
          perks?: string | null
          price?: number | null
          shop_id?: string
          updated_at?: string
          visits?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "membership_plans_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          pack: Database["public"]["Enums"]["pack"] | null
          plan_id: string | null
          renews_on: string | null
          shop_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          pack?: Database["public"]["Enums"]["pack"] | null
          plan_id?: string | null
          renews_on?: string | null
          shop_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          pack?: Database["public"]["Enums"]["pack"] | null
          plan_id?: string | null
          renews_on?: string | null
          shop_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          created_at: string
          customer_id: string | null
          error: string | null
          id: string
          sent: boolean
          sent_by_device: boolean
          shop_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          customer_id?: string | null
          error?: string | null
          id?: string
          sent?: boolean
          sent_by_device?: boolean
          shop_id: string
        }
        Update: {
          body?: string
          created_at?: string
          customer_id?: string | null
          error?: string | null
          id?: string
          sent?: boolean
          sent_by_device?: boolean
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      pricebook_items: {
        Row: {
          category: string | null
          code: string | null
          cost: number | null
          created_at: string
          id: string
          item_type: Database["public"]["Enums"]["item_type"] | null
          name: string
          pack: Database["public"]["Enums"]["pack"] | null
          price: number | null
          shop_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          code?: string | null
          cost?: number | null
          created_at?: string
          id?: string
          item_type?: Database["public"]["Enums"]["item_type"] | null
          name: string
          pack?: Database["public"]["Enums"]["pack"] | null
          price?: number | null
          shop_id: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          code?: string | null
          cost?: number | null
          created_at?: string
          id?: string
          item_type?: Database["public"]["Enums"]["item_type"] | null
          name?: string
          pack?: Database["public"]["Enums"]["pack"] | null
          price?: number | null
          shop_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pricebook_items_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          is_admin: boolean
          language: Database["public"]["Enums"]["app_language"]
          name: string | null
          removed: boolean
          role: Database["public"]["Enums"]["user_role"]
          shop_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          is_admin?: boolean
          language?: Database["public"]["Enums"]["app_language"]
          name?: string | null
          removed?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          shop_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_admin?: boolean
          language?: Database["public"]["Enums"]["app_language"]
          name?: string | null
          removed?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          shop_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_plans: {
        Row: {
          autopay: boolean
          created_at: string
          customer_id: string
          id: string
          interval_days: number
          name: string
          next_due: string
          pack: Database["public"]["Enums"]["pack"] | null
          paused: boolean
          price: number
          shop_id: string
          start_hour: number
          technician_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autopay?: boolean
          created_at?: string
          customer_id: string
          id?: string
          interval_days: number
          name: string
          next_due: string
          pack?: Database["public"]["Enums"]["pack"] | null
          paused?: boolean
          price?: number
          shop_id: string
          start_hour?: number
          technician_id?: string | null
          updated_at?: string
        }
        Update: {
          autopay?: boolean
          created_at?: string
          customer_id?: string
          id?: string
          interval_days?: number
          name?: string
          next_due?: string
          pack?: Database["public"]["Enums"]["pack"] | null
          paused?: boolean
          price?: number
          shop_id?: string
          start_hour?: number
          technician_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_plans_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_plans_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_plans_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
        ]
      }
      seasons: {
        Row: {
          created_at: string
          customer_id: string | null
          id: string
          install_on: string | null
          offer_sent: boolean
          pack: Database["public"]["Enums"]["pack"] | null
          rebooked: boolean
          roofline: string | null
          shop_id: string
          storage: string | null
          takedown_on: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          id?: string
          install_on?: string | null
          offer_sent?: boolean
          pack?: Database["public"]["Enums"]["pack"] | null
          rebooked?: boolean
          roofline?: string | null
          shop_id: string
          storage?: string | null
          takedown_on?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          id?: string
          install_on?: string | null
          offer_sent?: boolean
          pack?: Database["public"]["Enums"]["pack"] | null
          rebooked?: boolean
          roofline?: string | null
          shop_id?: string
          storage?: string | null
          takedown_on?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seasons_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seasons_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      service_records: {
        Row: {
          addons: string | null
          checklist: string | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          details: NonNullable<Json>
          id: string
          job_id: string | null
          notes: string | null
          pack: Database["public"]["Enums"]["pack"] | null
          plan_id: string | null
          rescheduled_to: string | null
          shop_id: string
          skip_note: string | null
          skip_reason: string | null
          skipped: boolean
          supplies: string | null
          technician_id: string | null
          updated_at: string
          work: string | null
        }
        ComputedFields: never
        Insert: {
          addons?: string | null
          checklist?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          details?: NonNullable<Json>
          id?: string
          job_id?: string | null
          notes?: string | null
          pack?: Database["public"]["Enums"]["pack"] | null
          plan_id?: string | null
          rescheduled_to?: string | null
          shop_id: string
          skip_note?: string | null
          skip_reason?: string | null
          skipped?: boolean
          supplies?: string | null
          technician_id?: string | null
          updated_at?: string
          work?: string | null
        }
        Update: {
          addons?: string | null
          checklist?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          details?: NonNullable<Json>
          id?: string
          job_id?: string | null
          notes?: string | null
          pack?: Database["public"]["Enums"]["pack"] | null
          plan_id?: string | null
          rescheduled_to?: string | null
          shop_id?: string
          skip_note?: string | null
          skip_reason?: string | null
          skipped?: boolean
          supplies?: string | null
          technician_id?: string | null
          updated_at?: string
          work?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_records_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_records_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_records_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "recurring_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_records_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_records_skip_reason_fkey"
            columns: ["skip_reason"]
            isOneToOne: false
            referencedRelation: "skip_reasons"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "service_records_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "technicians"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          access_changed_by: string | null
          access_status: Database["public"]["Enums"]["access_status"]
          billing_email: string | null
          billing_set_up: boolean
          cancel_comments: string | null
          cancel_notice_email: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          cancelled: boolean
          cash_app: string | null
          contact_method: Database["public"]["Enums"]["contact_method"] | null
          created_at: string
          customer_email: string | null
          customer_phone: string | null
          default_job_hours: number | null
          default_payment: Database["public"]["Enums"]["default_payment"] | null
          default_start_hour: number | null
          default_tax_rate: number | null
          demo_expires_at: string | null
          disabled_features: Database["public"]["Enums"]["shop_feature"][]
          ends_at: string | null
          exported: boolean
          id: string
          invoice_due_days: number | null
          is_demo: boolean
          lock_at: string | null
          logo_path: string | null
          name: string
          next_charge_at: string | null
          online_payments_on: boolean
          other_pay_link: string | null
          owner_id: string | null
          pack: Database["public"]["Enums"]["pack"]
          pending_plan: Database["public"]["Enums"]["tier"] | null
          plan_price: number | null
          retention_answer: string | null
          short_name: string | null
          stripe_session: string | null
          suspended_reason: string | null
          switching_to: string | null
          tier: Database["public"]["Enums"]["tier"]
          time_zone: string
          trial_ends_at: string | null
          updated_at: string
          venmo: string | null
          zelle: string | null
        }
        ComputedFields: never
        Insert: {
          access_changed_by?: string | null
          access_status?: Database["public"]["Enums"]["access_status"]
          billing_email?: string | null
          billing_set_up?: boolean
          cancel_comments?: string | null
          cancel_notice_email?: string | null
          cancel_reason?: Database["public"]["Enums"]["cancel_reason"] | null
          cancelled?: boolean
          cash_app?: string | null
          contact_method?: Database["public"]["Enums"]["contact_method"] | null
          created_at?: string
          customer_email?: string | null
          customer_phone?: string | null
          default_job_hours?: number | null
          default_payment?:
            | Database["public"]["Enums"]["default_payment"]
            | null
          default_start_hour?: number | null
          default_tax_rate?: number | null
          demo_expires_at?: string | null
          disabled_features?: Database["public"]["Enums"]["shop_feature"][]
          ends_at?: string | null
          exported?: boolean
          id?: string
          invoice_due_days?: number | null
          is_demo?: boolean
          lock_at?: string | null
          logo_path?: string | null
          name: string
          next_charge_at?: string | null
          online_payments_on?: boolean
          other_pay_link?: string | null
          owner_id?: string | null
          pack?: Database["public"]["Enums"]["pack"]
          pending_plan?: Database["public"]["Enums"]["tier"] | null
          plan_price?: number | null
          retention_answer?: string | null
          short_name?: string | null
          stripe_session?: string | null
          suspended_reason?: string | null
          switching_to?: string | null
          tier?: Database["public"]["Enums"]["tier"]
          time_zone?: string
          trial_ends_at?: string | null
          updated_at?: string
          venmo?: string | null
          zelle?: string | null
        }
        Update: {
          access_changed_by?: string | null
          access_status?: Database["public"]["Enums"]["access_status"]
          billing_email?: string | null
          billing_set_up?: boolean
          cancel_comments?: string | null
          cancel_notice_email?: string | null
          cancel_reason?: Database["public"]["Enums"]["cancel_reason"] | null
          cancelled?: boolean
          cash_app?: string | null
          contact_method?: Database["public"]["Enums"]["contact_method"] | null
          created_at?: string
          customer_email?: string | null
          customer_phone?: string | null
          default_job_hours?: number | null
          default_payment?:
            | Database["public"]["Enums"]["default_payment"]
            | null
          default_start_hour?: number | null
          default_tax_rate?: number | null
          demo_expires_at?: string | null
          disabled_features?: Database["public"]["Enums"]["shop_feature"][]
          ends_at?: string | null
          exported?: boolean
          id?: string
          invoice_due_days?: number | null
          is_demo?: boolean
          lock_at?: string | null
          logo_path?: string | null
          name?: string
          next_charge_at?: string | null
          online_payments_on?: boolean
          other_pay_link?: string | null
          owner_id?: string | null
          pack?: Database["public"]["Enums"]["pack"]
          pending_plan?: Database["public"]["Enums"]["tier"] | null
          plan_price?: number | null
          retention_answer?: string | null
          short_name?: string | null
          stripe_session?: string | null
          suspended_reason?: string | null
          switching_to?: string | null
          tier?: Database["public"]["Enums"]["tier"]
          time_zone?: string
          trial_ends_at?: string | null
          updated_at?: string
          venmo?: string | null
          zelle?: string | null
        }
        Relationships: []
      }
      skip_reasons: {
        Row: {
          key: string
          pack: Database["public"]["Enums"]["pack"] | null
          sort: number
        }
        ComputedFields: never
        Insert: {
          key: string
          pack?: Database["public"]["Enums"]["pack"] | null
          sort?: number
        }
        Update: {
          key?: string
          pack?: Database["public"]["Enums"]["pack"] | null
          sort?: number
        }
        Relationships: []
      }
      subcontractors: {
        Row: {
          active: boolean
          created_at: string
          email: string | null
          id: string
          insurance_expires: string | null
          license: string | null
          name: string
          phone: string | null
          rate_note: string | null
          shop_id: string
          trade: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email?: string | null
          id?: string
          insurance_expires?: string | null
          license?: string | null
          name: string
          phone?: string | null
          rate_note?: string | null
          shop_id: string
          trade?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string | null
          id?: string
          insurance_expires?: string | null
          license?: string | null
          name?: string
          phone?: string | null
          rate_note?: string | null
          shop_id?: string
          trade?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subcontractors_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          body: string
          created_at: string
          from_admin: boolean
          id: string
          is_demo: boolean
          read_at: string | null
          shop_id: string | null
          shop_label: string | null
          user_id: string
          user_label: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          from_admin?: boolean
          id?: string
          is_demo?: boolean
          read_at?: string | null
          shop_id?: string | null
          shop_label?: string | null
          user_id: string
          user_label?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          from_admin?: boolean
          id?: string
          is_demo?: boolean
          read_at?: string | null
          shop_id?: string | null
          shop_label?: string | null
          user_id?: string
          user_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      technicians: {
        Row: {
          active: boolean
          created_at: string
          id: string
          license: string | null
          name: string
          shop_id: string
          trade: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          license?: string | null
          name: string
          shop_id: string
          trade?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          license?: string | null
          name?: string
          shop_id?: string
          trade?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "technicians_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      active_user_count: { Args: { p_shop: string }; Returns: number }
      add_teammate: {
        Args: {
          p_email: string
          p_name: string
          p_role: Database["public"]["Enums"]["user_role"]
        }
        Returns: Json
      }
      admin_mark_feedback_asked: {
        Args: { p_asked?: boolean; p_lead: string }
        Returns: undefined
      }
      admin_mark_read: { Args: { p_user: string }; Returns: undefined }
      admin_message_demo_users: { Args: { p_body: string }; Returns: number }
      admin_send_message: {
        Args: { p_body: string; p_user: string }
        Returns: undefined
      }
      admin_set_access_status: {
        Args: {
          p_note?: string
          p_shop: string
          p_status: Database["public"]["Enums"]["access_status"]
        }
        Returns: undefined
      }
      admin_set_tier: {
        Args: { p_shop: string; p_tier: Database["public"]["Enums"]["tier"] }
        Returns: undefined
      }
      admin_shops: {
        Args: Record<PropertyKey, never>
        Returns: {
          access_status: Database["public"]["Enums"]["access_status"]
          active_users: number
          billing_email: string
          created_at: string
          ends_at: string
          id: string
          is_demo: boolean
          name: string
          pack: Database["public"]["Enums"]["pack"]
          plan_price: number
          tier: Database["public"]["Enums"]["tier"]
          trial_ends_at: string
        }[]
      }
      admin_update_settings: {
        Args: {
          p_billing_portal_link: string
          p_lite_pay_link: string
          p_lite_price: number
          p_pro_pay_link: string
          p_pro_price: number
          p_quickbooks_on: boolean
          p_stripe_on: boolean
        }
        Returns: undefined
      }
      admin_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          access_status: Database["public"]["Enums"]["access_status"]
          created_at: string
          email: string
          is_admin: boolean
          is_demo: boolean
          last_message_at: string
          last_sign_in_at: string
          name: string
          pack: Database["public"]["Enums"]["pack"]
          removed: boolean
          role: Database["public"]["Enums"]["user_role"]
          shop_id: string
          shop_name: string
          tier: Database["public"]["Enums"]["tier"]
          unread: number
          user_id: string
        }[]
      }
      advance_job: { Args: { p_job: string }; Returns: Json }
      book_job_from_estimate: {
        Args: {
          p_duration?: number
          p_estimate: string
          p_job_type?: string
          p_start: string
          p_technician?: string
        }
        Returns: string
      }
      cancel_my_shop: {
        Args: {
          p_comments: string
          p_reason: Database["public"]["Enums"]["cancel_reason"]
          p_retention: string
          p_switching_to: string
        }
        Returns: string
      }
      change_my_pack: {
        Args: { p_pack: Database["public"]["Enums"]["pack"] }
        Returns: undefined
      }
      choose_estimate_option: {
        Args: {
          p_option: Database["public"]["Enums"]["estimate_option"]
          p_token: string
        }
        Returns: Json
      }
      complete_recurring_visit: { Args: { p_record: string }; Returns: Json }
      create_invoice: {
        Args: { p_customer: string; p_lines: Json; p_name: string }
        Returns: string
      }
      create_my_shop: { Args: { p_shop_name: string }; Returns: string }
      demo_set_tier: {
        Args: { p_tier: Database["public"]["Enums"]["tier"] }
        Returns: undefined
      }
      estimate_text: { Args: { p_estimate: string }; Returns: string }
      finish_billing_setup: {
        Args: {
          p_invoice_email: string
          p_plan: Database["public"]["Enums"]["tier"]
        }
        Returns: undefined
      }
      get_booking_shop: { Args: { p_shop: string }; Returns: Json }
      get_estimate_for_review: { Args: { p_token: string }; Returns: Json }
      get_invoice_for_payment: { Args: { p_token: string }; Returns: Json }
      invoice_text: {
        Args: { p_invoice: string; p_reminder?: boolean }
        Returns: string
      }
      mark_estimate: {
        Args: {
          p_estimate: string
          p_option?: Database["public"]["Enums"]["estimate_option"]
          p_status: Database["public"]["Enums"]["estimate_status"]
        }
        Returns: undefined
      }
      mark_exported: { Args: Record<PropertyKey, never>; Returns: undefined }
      mark_support_read: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      open_demo: {
        Args: { p_pack: Database["public"]["Enums"]["pack"] }
        Returns: Json
      }
      random_code: { Args: { len: number }; Returns: string }
      random_token: { Args: Record<PropertyKey, never>; Returns: string }
      record_demo_lead: {
        Args: {
          p_email: string
          p_lang?: Database["public"]["Enums"]["app_language"]
        }
        Returns: undefined
      }
      record_payment: {
        Args: {
          p_invoice: string
          p_method: Database["public"]["Enums"]["payment_method"]
          p_note?: string
        }
        Returns: undefined
      }
      remove_teammate: { Args: { p_user: string }; Returns: undefined }
      send_feedback: {
        Args: { p_message: string; p_type: string }
        Returns: undefined
      }
      send_support_message: { Args: { p_body: string }; Returns: undefined }
      set_online_payments: { Args: { p_on: boolean }; Returns: undefined }
      skip_stop: {
        Args: {
          p_note: string
          p_plan: string
          p_reason: string
          p_reschedule_to: string
        }
        Returns: Json
      }
      submit_booking: {
        Args: {
          p_address: string
          p_details: string
          p_email: string
          p_name: string
          p_phone: string
          p_shop: string
          p_start: string
        }
        Returns: Json
      }
      undo_cancel: { Args: Record<PropertyKey, never>; Returns: undefined }
    }
    Enums: {
      access_status:
        | "trial"
        | "active"
        | "past_due"
        | "canceled"
        | "ended"
        | "suspended"
      app_language: "en" | "es"
      cancel_reason:
        | "too_expensive"
        | "too_hard"
        | "missing_feature"
        | "switching_crm"
        | "slow_season"
        | "closing"
        | "other"
      contact_method: "device_app" | "internal_provider"
      default_payment: "paid_now" | "text_pay_link"
      estimate_option: "good" | "better" | "best"
      estimate_status: "open" | "sold" | "lost"
      followup_method: "call" | "text" | "email"
      item_type: "fee" | "task" | "material"
      job_status:
        | "scheduled"
        | "dispatched"
        | "en_route"
        | "working"
        | "completed"
      lead_source:
        | "repeat"
        | "facebook"
        | "referral"
        | "yard_sign"
        | "google_ads"
        | "google_lsa"
        | "online_booking"
      pack:
        | "pest_control"
        | "pool_service"
        | "house_cleaning"
        | "lawn_care"
        | "pressure_washing"
        | "hvac_plumbing_electrical"
        | "holiday_lighting"
        | "handyman"
        | "garage_doors"
        | "pet_waste_removal"
        | "junk_removal"
        | "chimney_dryer_vent"
        | "roofing"
      payment_method:
        | "cash"
        | "check"
        | "card_reader"
        | "app"
        | "bank_transfer"
        | "online"
        | "other"
      shop_feature:
        | "dispatch"
        | "estimates"
        | "pricebook"
        | "memberships"
        | "reports"
        | "tech_app"
        | "routes"
        | "records"
        | "booking"
        | "seasons"
        | "subs"
      tier: "lite" | "pro"
      user_role: "owner" | "office" | "tech"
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
      access_status: [
        "trial",
        "active",
        "past_due",
        "canceled",
        "ended",
        "suspended",
      ],
      app_language: ["en", "es"],
      cancel_reason: [
        "too_expensive",
        "too_hard",
        "missing_feature",
        "switching_crm",
        "slow_season",
        "closing",
        "other",
      ],
      contact_method: ["device_app", "internal_provider"],
      default_payment: ["paid_now", "text_pay_link"],
      estimate_option: ["good", "better", "best"],
      estimate_status: ["open", "sold", "lost"],
      followup_method: ["call", "text", "email"],
      item_type: ["fee", "task", "material"],
      job_status: [
        "scheduled",
        "dispatched",
        "en_route",
        "working",
        "completed",
      ],
      lead_source: [
        "repeat",
        "facebook",
        "referral",
        "yard_sign",
        "google_ads",
        "google_lsa",
        "online_booking",
      ],
      pack: [
        "pest_control",
        "pool_service",
        "house_cleaning",
        "lawn_care",
        "pressure_washing",
        "hvac_plumbing_electrical",
        "holiday_lighting",
        "handyman",
        "garage_doors",
        "pet_waste_removal",
        "junk_removal",
        "chimney_dryer_vent",
        "roofing",
      ],
      payment_method: [
        "cash",
        "check",
        "card_reader",
        "app",
        "bank_transfer",
        "online",
        "other",
      ],
      shop_feature: [
        "dispatch",
        "estimates",
        "pricebook",
        "memberships",
        "reports",
        "tech_app",
        "routes",
        "records",
        "booking",
        "seasons",
        "subs",
      ],
      tier: ["lite", "pro"],
      user_role: ["owner", "office", "tech"],
    },
  },
} as const
