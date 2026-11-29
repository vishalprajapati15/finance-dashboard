export interface EntryRow {
  _id: string;
  shopId: string;
  createdBy: { _id: string; name: string; role: string } | string;
  createdByRole: "partner" | "worker";
  serviceId: string;
  serviceName: string;
  serviceTypeSnapshot: "shared" | "non-shared";
  partnerSharePercentageSnapshot: number;
  formName?: string;
  paymentMethod: "cash" | "upi";
  amount: number;
  partnerShare: number;
  ownerShare: number;
  createdAt: string;
}

export interface ServiceRow {
  _id: string;
  shopId: string;
  serviceName: string;
  serviceType: "shared" | "non-shared";
  partnerSharePercentage: number;
  description?: string;
  allowedPaymentMethods: ("cash" | "upi")[];
  isActive: boolean;
  createdAt: string;
}

export interface UserRow {
  _id: string;
  name: string;
  email: string;
  username?: string;
  mobile: string;
  address?: string;
  role: "owner" | "partner" | "worker";
  shopId: string;
  isActive: boolean;
  createdAt: string;
}
