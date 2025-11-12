export class User {
  id: number;
  email: string;
  createdAt: string;
  planType: string;
}

export enum PlanType {
  BASIC = 'basic',
  ENTERPRISE = 'enterprise',
}