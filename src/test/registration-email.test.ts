import { describe, expect, it, vi } from "vitest";

import { sendRegistrationStatusEmail } from "@/lib/registration-email";

describe("Resend registration status emails", () => {
  const registration = {
    full_name: 'Aarav <script>alert("x")</script>',
    email: "aarav@example.com",
    registration_code: "ITJ-12345678",
    event: "hackathon",
  };
  const sender = "IT JATRAA <registrations@example.com>";

  it("sends a correctly shaped status email using the configured sender", async () => {
    const send = vi.fn<typeof fetch>(async () => new Response(null, { status: 200 }));

    const result = await sendRegistrationStatusEmail(
      registration,
      "approved",
      { apiKey: "re_test_key", from: sender },
      send,
    );

    expect(result).toEqual({ emailSent: true });
    expect(send).toHaveBeenCalledOnce();
    const [url, options] = send.mock.calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect(options?.method).toBe("POST");
    expect(options?.headers).toMatchObject({
      Authorization: "Bearer re_test_key",
      "Content-Type": "application/json",
    });
    const body = JSON.parse(String(options?.body)) as {
      from: string;
      to: string[];
      subject: string;
      html: string;
    };
    expect(body.from).toBe(sender);
    expect(body.to).toEqual(["aarav@example.com"]);
    expect(body.subject).toBe("IT JATRAA registration Approved: ITJ-12345678");
    expect(body.html).toContain("&lt;script&gt;");
    expect(body.html).not.toContain("<script>");
  });

  it("reports missing credentials without calling Resend", async () => {
    const send = vi.fn<typeof fetch>();
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await sendRegistrationStatusEmail(
      registration,
      "pending",
      { apiKey: undefined, from: undefined },
      send,
    );

    expect(result).toEqual({
      emailSent: false,
      emailError: "Status saved, but notification email could not be sent. Check server logs.",
    });
    expect(send).not.toHaveBeenCalled();
    expect(logError).toHaveBeenCalledWith("Registration status email is not configured", {
      apiKeyConfigured: false,
      fromConfigured: false,
    });
    logError.mockRestore();
  });

  it("logs provider/network failures without returning their details", async () => {
    const failure = new Error("sensitive provider detail");
    const send = vi.fn<typeof fetch>(async () => {
      throw failure;
    });
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await sendRegistrationStatusEmail(
      registration,
      "rejected",
      { apiKey: "re_test_key", from: sender },
      send,
    );

    expect(result).toEqual({
      emailSent: false,
      emailError: "Status saved, but notification email could not be sent. Check server logs.",
    });
    expect(logError).toHaveBeenCalledWith("Registration status email request failed", {
      error: failure,
    });
    logError.mockRestore();
  });
});
