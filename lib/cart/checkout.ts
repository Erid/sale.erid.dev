import type {
  WhatsAppResponse,
  WhatsAppUnavailableItem,
} from "@/app/api/whatsapp/route";

export type CheckoutResult =
  | { status: "ready"; url: string }
  | {
      status: "review";
      url: string;
      unavailable: WhatsAppUnavailableItem[];
    }
  | { status: "all_unavailable" }
  | { status: "error"; message: string };

export async function requestWhatsAppCheckout({
  listSlug,
  itemIds,
  locale,
}: {
  listSlug: string;
  itemIds: string[];
  locale: string;
}): Promise<CheckoutResult> {
  try {
    const res = await fetch("/api/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listSlug, itemIds, locale }),
    });

    if (res.status === 409) {
      return { status: "all_unavailable" };
    }

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return {
        status: "error",
        message: (data as { error?: string }).error ?? "request_failed",
      };
    }

    const data = (await res.json()) as WhatsAppResponse;

    if (data.unavailable.length > 0) {
      return { status: "review", url: data.url, unavailable: data.unavailable };
    }

    return { status: "ready", url: data.url };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "network_error",
    };
  }
}
