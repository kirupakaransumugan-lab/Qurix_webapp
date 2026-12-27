// Contact details used across the site. Change them here only.
export const PHONE = "+94 76 761 6811";
export const EMAIL = "qurixbuy@gmail.com";
// The registered business, as named in the Privacy Policy and Terms
export const BUSINESS = "Qurix Engineering Works";
export const ADDRESS = { en: "Thellippalai, Jaffna, Sri Lanka", ta: "தெல்லிப்பழை, யாழ்ப்பாணம், இலங்கை" };
export const WHATSAPP_URL = "https://wa.me/" + PHONE.replace(/\D/g, "");
// Opens a chat with the message already typed in
export const whatsappLink = (message) => WHATSAPP_URL + "?text=" + encodeURIComponent(message);
