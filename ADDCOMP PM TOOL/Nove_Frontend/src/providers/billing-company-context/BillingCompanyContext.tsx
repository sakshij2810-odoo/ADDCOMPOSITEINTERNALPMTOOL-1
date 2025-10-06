import React, { createContext, useContext, ReactNode } from 'react';
import { useAuthContext } from 'src/auth/hooks';

interface BillingCompany {
  customer_uuid: string;
  company_name?: string;
}

interface BillingCompanyContextType {
  comapny: BillingCompany;
}

const BillingCompanyContext = createContext<BillingCompanyContextType | undefined>(undefined);

export function BillingCompanyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuthContext();
  
  const billingCompany: BillingCompanyContextType = {
    comapny: {
      customer_uuid: user?.user_uuid || '',
      company_name: user?.branch_name || '',
    },
  };

  return (
    <BillingCompanyContext.Provider value={billingCompany}>
      {children}
    </BillingCompanyContext.Provider>
  );
}

export function useBillingCompanyContext() {
  const context = useContext(BillingCompanyContext);
  if (context === undefined) {
    throw new Error('useBillingCompanyContext must be used within a BillingCompanyProvider');
  }
  return context;
}
