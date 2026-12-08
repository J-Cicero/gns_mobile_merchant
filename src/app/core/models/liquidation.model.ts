export interface LiquidationRequest {
  boutiqueTrackingId: string;
  amountToLiquidate: number; // BigDecimal from backend -> number
  transactionTrackingIds?: string[];
}

export interface LiquidationResponse {
  trackingId: string;
  boutiqueTrackingId: string;
  boutiqueName: string;
  merchantName?: string;
  accountNumber?: string;
  amountToLiquidate: number; // BigDecimal from backend -> number
  createdAt: string; // LocalDateTime from backend -> string
  validatedAt?: string; // LocalDateTime from backend -> string
  status: 'EN_ATTENTE' | 'PAYE' | 'VALIDEE' | 'REJETEE';
  transferReference?: string;
  bankTrackingId?: string;
  bankName?: string;
}
