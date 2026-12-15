import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RegistrationDeleteDialog } from "@/components/admin/registration-delete-dialog";

describe("registration delete confirmation", () => {
  it("calls the delete action when the confirmation button is clicked", () => {
    const onConfirm = vi.fn();

    render(
      <RegistrationDeleteDialog
        open
        fullName="Aarav Sharma"
        registrationCode="ITJ-12345678"
        busy={false}
        error=""
        onOpenChange={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Delete permanently" }));

    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
