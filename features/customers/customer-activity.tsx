import { useTranslations } from "next-intl"
import { activityGroup, type ActivityGroup } from "./activity-group"
import { ActivityRecord } from "./activity-record"
import type { CustomerRecord } from "./queries"

const GROUPS: ActivityGroup[] = ["active", "completed", "refunded", "cancelled"]

/** A customer's items by what is left to do. Only the active group shows when it is empty. */
export function CustomerActivity({ records }: { records: CustomerRecord[] }) {
  const t = useTranslations("admin.customerDetail")

  return (
    <div className="space-y-8">
      {GROUPS.map((group) => {
        const groupRecords = records.filter((record) => activityGroup(record) === group)
        if (groupRecords.length === 0 && group !== "active") return null

        return (
          <section key={group}>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              {t(group)}
              {groupRecords.length > 0 && (
                <span className="ml-2 text-foreground">({groupRecords.length})</span>
              )}
            </h2>
            {groupRecords.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("noActive")}</p>
            ) : (
              <div className="space-y-3">
                {groupRecords.map((record) => (
                  <ActivityRecord key={record.id} record={record} />
                ))}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
