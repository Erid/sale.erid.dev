/** A link that opens a WhatsApp chat with this number, with a draft to send if there is a text. */
export function whatsappUrl(phone: string, text?: string): string {
  const url = `https://wa.me/${phone.replace(/\D/g, "")}`
  return text ? `${url}?text=${encodeURIComponent(text)}` : url
}
