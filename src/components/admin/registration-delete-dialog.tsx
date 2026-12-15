import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type RegistrationDeleteDialogProps = {
  open: boolean;
  fullName: string | undefined;
  registrationCode: string | undefined;
  busy: boolean;
  error: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export function RegistrationDeleteDialog({
  open,
  fullName,
  registrationCode,
  busy,
  error,
  onOpenChange,
  onConfirm,
}: RegistrationDeleteDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this registration permanently?</AlertDialogTitle>
          <AlertDialogDescription>
            {fullName} · {registrationCode}. This removes the registration and releases its
            email/event and payment-reference claims. This cannot be undone.
          </AlertDialogDescription>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Keep registration</AlertDialogCancel>
          <Button type="button" disabled={busy} variant="destructive" onClick={onConfirm}>
            {busy ? "Deleting..." : "Delete permanently"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
