"use server";

export type ContactState =
  | { status: "idle" }
  | { status: "sent"; name: string }
  | { status: "invalid" | "error"; message: string };

const invalid = (message: string): ContactState => ({ status: "invalid", message });
const SEND_FAILED: ContactState = {
  status: "error",
  message: "No pudimos enviar tu mensaje. Inténtalo de nuevo más tarde.",
};

export async function sendContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const field = (key: string) => String(formData.get(key) ?? "").trim();
  const name = field("name");
  const email = field("email");
  const msg = field("msg");

  // Honeypot: un humano no ve este campo. Se responde éxito sin enviar.
  if (field("website")) return { status: "sent", name: name.slice(0, 60) };

  if (!name || !email || !msg) return invalid("Completa todos los campos.");
  if (name.length > 60 || /[\r\n]/.test(name)) return invalid("El nombre admite hasta 60 caracteres en una línea.");
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return invalid("Escribe un correo válido.");
  if (msg.length > 2000) return invalid("El mensaje admite hasta 2000 caracteres.");

  const { RESEND_API_KEY: key, CONTACT_TO_EMAIL: to } = process.env;
  if (!key || !to) {
    console.error("Contacto: falta RESEND_API_KEY o CONTACT_TO_EMAIL");
    return SEND_FAILED;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Arcade Vault <onboarding@resend.dev>",
        to,
        reply_to: email,
        subject: `[Arcade Vault] Mensaje de ${name}`,
        text: `Nombre: ${name}\nCorreo: ${email}\n\n${msg}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("Contacto: Resend respondió", res.status, await res.text());
      return SEND_FAILED;
    }
  } catch (error) {
    console.error("Contacto: fallo de red con Resend", error);
    return SEND_FAILED;
  }

  return { status: "sent", name };
}
