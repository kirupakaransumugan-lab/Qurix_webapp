// Contact details used across the site. Change them here only.
export const PHONE = "+94 76 761 6811";
export const EMAIL = "qurixbuy@gmail.com";
export const WHATSAPP_URL = "https://wa.me/" + PHONE.replace(/\D/g, "");
// Opens a chat with the message already typed in
export const whatsappLink = (message) => WHATSAPP_URL + "?text=" + encodeURIComponent(message);
