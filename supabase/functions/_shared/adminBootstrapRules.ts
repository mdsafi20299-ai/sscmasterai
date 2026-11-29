export type AdminBootstrapState = {
  alreadySuperAdmin: boolean;
  emailConfirmed: boolean;
  emailAllowlisted: boolean;
};

export const canBootstrapSuperAdmin = ({
  alreadySuperAdmin,
  emailConfirmed,
  emailAllowlisted,
}: AdminBootstrapState): boolean => emailConfirmed && (alreadySuperAdmin || emailAllowlisted);