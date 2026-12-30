import {
  AVAILABILITY_STATUSES,
  CONDITIONS,
  CURRENCIES,
  CUSTOMER_ITEM_STATES,
  FULFILLMENT_STATUSES,
  PAYMENT_STATUSES,
} from "@/lib/domain"
import type { Database as Generated } from "./types"

type Schema = Generated["public"]
type Tables = Schema["Tables"]
type SearchItems = Schema["Functions"]["search_items"]

/** The generated types, with the columns in FIXED_VALUES narrowed from `string` to their values. */
export type Database = {
  public: Omit<Schema, "Tables" | "Functions"> & {
    Tables: Omit<Tables, keyof FixedValues> & {
      [Table in keyof FixedValues]: NarrowTable<Tables[Table], FixedValues[Table]>
    }
    Functions: Omit<Schema["Functions"], "search_items"> & {
      search_items: Omit<SearchItems, "Returns"> & {
        Returns: Narrow<SearchItems["Returns"][number], FixedValues["items"]>[]
      }
    }
  }
}

/** A whole row of a table, for example `Row<"items">`. */
export type Row<Table extends keyof Tables> = Database["public"]["Tables"][Table]["Row"]

/**
 * The columns that a check constraint limits to a few values, which the generated types leave out.
 * database.test.ts compares them with the constraints.
 */
export const FIXED_VALUES = {
  items: {
    availability_status: AVAILABILITY_STATUSES,
    condition: CONDITIONS,
    currency: CURRENCIES,
  },
  customer_items: {
    state: CUSTOMER_ITEM_STATES,
    payment_status: PAYMENT_STATUSES,
    fulfillment_status: FULFILLMENT_STATUSES,
  },
} satisfies {
  [Table in keyof Tables]?: { [Column in keyof Tables[Table]["Row"]]?: readonly string[] }
}

type FixedValues = typeof FIXED_VALUES

type NarrowTable<Table, Values> = {
  [Part in keyof Table]: Part extends "Row" | "Insert" | "Update"
    ? Narrow<Table[Part], Values>
    : Table[Part]
}

/** Only `string` is replaced, so a column that can be null still can. */
type Narrow<Columns, Values> = {
  [Column in keyof Columns]: Column extends keyof Values
    ? ValueOf<Values[Column]> | Exclude<Columns[Column], string>
    : Columns[Column]
}

type ValueOf<List> = List extends readonly (infer Value)[] ? Value : never
