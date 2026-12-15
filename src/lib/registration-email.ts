import type { RegistrationStatus } from "@/lib/registration-schema";

type RegistrationEmailData = {
  full_name: string;
  email: string;
  registration_code: string;
  event: string;
};

type EmailEnvironment = {
  apiKey: string | undefined;
  from: string | undefined;
};

const deliveryFailureMessage =
  "Status saved, but notification email could not be sent. Check server logs.";

export async function sendRegistrationStatusEmail(
  registration: RegistrationEmailData,
  status: RegistrationStatus,
  { apiKey, from }: EmailEnvironment,
  send: typeof fetch = fetch,
) {
  if (!apiKey || !from) {
    console.error("Registration status email is not configured", {
      apiKeyConfigured: Boolean(apiKey),
      fromConfigured: Boolean(from),
    });
    return {
      emailSent: false,
      emailError: deliveryFailureMessage,
    };
  }

  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
  const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entities[character]!;
    });
  let response: Response;
  try {
    response = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [registration.email],
        subject: `IT JATRAA registration ${statusLabel}: ${registration.registration_code}`,
        html: `<p>Hello ${escapeHtml(registration.full_name)},</p><p>Your <strong>${escapeHtml(registration.event)}</strong> registration (${escapeHtml(registration.registration_code)}) is now <strong>${escapeHtml(statusLabel)}</strong>.</p><p>IT Jatraa Organizing Team</p>`,
      }),
    });
  } catch (error) {
    console.error("Registration status email request failed", { error });
    return {
      emailSent: false,
      emailError: deliveryFailureMessage,
    };
  }
  if (!response.ok) {
    const details = (await response.text()).slice(0, 300);
    console.error("Resend rejected registration status email", {
      status: response.status,
      details,
    });
    return {
      emailSent: false,
      emailError: deliveryFailureMessage,
    };
  }
  return { emailSent: true };
}
