/**
 * Botó de la capçalera segons qui ets: el professorat va al seu panell;
 * l'alumnat, al mur de la seva classe (o a unir-s'hi, si encara no en té).
 * Sense sessió no surt: abans portava tothom al panell del mestre, on
 * l'alumnat no pot entrar.
 */
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { GraduationCap, Users } from "lucide-react";
import { JoinClassDialog } from "@/components/JoinClassDialog";
import { useAuth } from "@/lib/auth";
import { fetchMyMembershipsFn } from "@/lib/classes.functions";
import { useT } from "@/lib/i18n";
import { panelLinkMessages as m } from "@/lib/i18n/messages/authButton";

/** Classe activa de l'alumne que ha iniciat sessió (null si no n'és o no en té). */
export function useMyActiveClass() {
  const { user, role } = useAuth();
  const fetchMemberships = useServerFn(fetchMyMembershipsFn);
  const isStudent = !!user && role === "alumne";
  const { data, isSuccess } = useQuery({
    queryKey: ["my-memberships"],
    queryFn: () => fetchMemberships({}),
    enabled: isStudent,
    refetchOnWindowFocus: true,
  });
  const cls = isStudent
    ? (data?.classes.find((c) => c.id === data.activeClassId) ?? null)
    : null;
  return { cls, ready: isStudent && isSuccess };
}

export function PanelLink({ className }: { className?: string }) {
  const t = useT(m);
  const { user, role } = useAuth();
  const { cls, ready } = useMyActiveClass();
  const [joinOpen, setJoinOpen] = useState(false);

  if (!user) return null;
  if (role === "docent" || role === "coordinador") {
    return (
      <Link to="/mestre" className={className}>
        <GraduationCap className="size-3.5" /> {t("teacher")}
      </Link>
    );
  }
  if (!ready) return null;
  if (cls) {
    return (
      <Link
        to="/classe/$code"
        params={{ code: cls.invite_code }}
        title={cls.name}
        className={className}
      >
        <Users className="size-3.5" /> {t("myClass")}
      </Link>
    );
  }
  return (
    <>
      <button onClick={() => setJoinOpen(true)} className={className}>
        <Users className="size-3.5" /> {t("joinClass")}
      </button>
      <JoinClassDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </>
  );
}
