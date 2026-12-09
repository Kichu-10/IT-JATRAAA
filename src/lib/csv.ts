import type { AdminRegistration } from "@/lib/registrations.functions";

function csvCell(value: unknown) {
  const text = Array.isArray(value) ? value.join("; ") : String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

export function registrationsToCsv(registrations: AdminRegistration[]) {
  const headers = [
    "Registration ID", "Created at", "Status", "Event", "Full name", "Email", "Phone",
    "School / College", "Grade / Level", "Address", "Participation", "Team name", "Team size",
    "Leader name", "Leader email", "Leader phone", "Team members", "Experience", "Motivation",
  ];
  const rows = registrations.map((registration) => [
    registration.registration_code, registration.created_at, registration.status, registration.event,
    registration.full_name, registration.email, registration.phone, registration.school, registration.grade,
    registration.address, registration.participation_type, registration.team_name, registration.team_size,
    registration.team_leader_name, registration.team_leader_email, registration.team_leader_phone,
    registration.team_members, registration.experience, registration.motivation,
  ]);
  return `\uFEFF${[headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
}

export function downloadCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
