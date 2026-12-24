export type ExperiencePhase =
  | 'WELCOME'
  | 'REGISTERED'
  | 'CAROUSEL_IDLE'
  | 'CLAIM_PENDING'
  | 'SPINNING'
  | 'SANTA_APPROACHING'
  | 'GIFT_SELECTED'
  | 'SANTA_DELIVERING'
  | 'SANTA_DEPARTING'
  | 'GIFT_UNWRAPPING'
  | 'GIFT_REVEALED'
  | 'RETURNING_VISITOR';

export interface ActiveInvitation {
  inviteId: string;
  senderName: string;
  recipientName: string | null;
  personalMessage: string | null;
  expiresAt?: string;
}
