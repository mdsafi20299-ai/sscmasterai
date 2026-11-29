import { LockKeyhole, LogOut, ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const AdminAccessDeniedPage = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const switchAccount = async () => {
    await signOut();
    navigate("/admin/login", { replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
      <section className="w-full max-w-sm text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase text-muted-foreground">SSC Master AI</p>
        <h1 className="mt-2 text-xl font-bold text-foreground">Admin প্রবেশাধিকার নেই</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          এই account-এ Admin অনুমতি নেই। অনুমোদিত account দিয়ে প্রবেশ করো।
        </p>
        <div className="mt-6 grid gap-2">
          <Button type="button" onClick={() => navigate("/")} className="w-full">
            <LockKeyhole className="h-4 w-4" /> Home-এ ফিরে যাও
          </Button>
          <Button type="button" variant="outline" onClick={() => void switchAccount()} className="w-full">
            <LogOut className="h-4 w-4" /> অন্য account দিয়ে ঢুকুন
          </Button>
        </div>
      </section>
    </main>
  );
};

export default AdminAccessDeniedPage;