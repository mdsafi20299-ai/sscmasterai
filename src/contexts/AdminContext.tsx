import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type AdminContextType = {
  isSuperAdmin: boolean;
  checking: boolean;
  verified: boolean;
  mainAppMode: boolean;
  setMainAppMode: (v: boolean) => void;
  completeVerification: () => void;
  resetVerification: () => void;
};

const AdminContext = createContext<AdminContextType>({
  isSuperAdmin: false,
  checking: true,
  verified: false,
  mainAppMode: false,
  setMainAppMode: () => {},
  completeVerification: () => {},
  resetVerification: () => {},
});

export const useAdmin = () => useContext(AdminContext);

export const AdminProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [verified, setVerified] = useState(false);
  const [mainAppMode, setMainMode] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user) {
      setIsSuperAdmin(false);
      setVerified(false);
      setMainMode(false);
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

  const completeVerification = () => {
    if (!isSuperAdmin) return;
    setVerified(true);
  };

  const resetVerification = () => {
    setVerified(false);
  };

  const setMainAppMode = (v: boolean) => {
    setMainMode(v);
  };

  return (
    <AdminContext.Provider value={{ isSuperAdmin, checking, verified, mainAppMode, setMainAppMode, completeVerification, resetVerification }}>
      {children}
    </AdminContext.Provider>
  );
};
