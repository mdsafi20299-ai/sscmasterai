import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type AdminContextType = {
  isSuperAdmin: boolean;
  checking: boolean;
  verified: boolean;
  mainAppMode: boolean;
  setMainAppMode: (v: boolean) => void;
  verifyUsername: (username: string) => Promise<boolean>;
  resetVerification: () => void;
};

const AdminContext = createContext<AdminContextType>({
  isSuperAdmin: false,
  checking: true,
  verified: false,
  mainAppMode: false,
  setMainAppMode: () => {},
  verifyUsername: async () => false,
  resetVerification: () => {},
});

export const useAdmin = () => useContext(AdminContext);

const VERIFY_KEY = "ssc_admin_verified";
const MAIN_KEY = "ssc_admin_main_mode";

export const AdminProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [verified, setVerified] = useState(() => sessionStorage.getItem(VERIFY_KEY) === "1");
  const [mainAppMode, setMainMode] = useState(() => sessionStorage.getItem(MAIN_KEY) === "1");

  useEffect(() => {
    let active = true;
    if (!user) {
      setIsSuperAdmin(false);
      setChecking(false);
      return;
    }
    setChecking(true);
    supabase.rpc("is_super_admin").then(({ data, error }) => {
      if (!active) return;
      setIsSuperAdmin(!error && data === true);
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const verifyUsername = async (username: string) => {
    const { data, error } = await supabase.rpc("verify_admin_username", { _username: username });
    if (error || !data) return false;
    sessionStorage.setItem(VERIFY_KEY, "1");
    setVerified(true);
    return true;
  };

  const resetVerification = () => {
    sessionStorage.removeItem(VERIFY_KEY);
    setVerified(false);
  };

  const setMainAppMode = (v: boolean) => {
    setMainMode(v);
    if (v) sessionStorage.setItem(MAIN_KEY, "1");
    else sessionStorage.removeItem(MAIN_KEY);
  };

  return (
    <AdminContext.Provider value={{ isSuperAdmin, checking, verified, mainAppMode, setMainAppMode, verifyUsername, resetVerification }}>
      {children}
    </AdminContext.Provider>
  );
};
