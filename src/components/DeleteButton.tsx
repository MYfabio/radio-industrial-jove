import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { espaiMessages as m } from "@/lib/i18n/messages/espai";

/** «Esborra» amb confirmació, com a la targeta d'un pòdcast. */
export function DeleteButton({
  onDelete,
}: {
  onDelete: () => Promise<unknown>;
}) {
  const t = useT(m);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const doDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await onDelete();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("deleteFailed"));
      setBusy(false);
    }
  };

  return (
    <>
      {confirm ? (
        <>
          <span className="text-sm text-muted-foreground">
            {t("confirmQuestion")}
          </span>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => void doDelete()}
            disabled={busy}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Trash2 className="size-4" />
            )}{" "}
            {t("confirmDelete")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setConfirm(false)}
            disabled={busy}
          >
            {t("cancel")}
          </Button>
        </>
      ) : (
        <Button
          size="sm"
          variant="destructive"
          onClick={() => setConfirm(true)}
        >
          <Trash2 className="size-4" /> {t("delete")}
        </Button>
      )}
      {error && (
        <span className="text-sm text-destructive-foreground">{error}</span>
      )}
    </>
  );
}
