// Contract constants
export const MIN_DEADLINE_BLOCKS = 144; // ~1 day
export const MAX_DEADLINE_BLOCKS = 52560; // ~365 days
export const PLATFORM_FEE = 50; // 0.5% (50/10000)
export const FEE_DENOMINATOR = 10000;

// Core commitment interface matching the contract
export interface Commitment {
  'commitment-id': number;
  user: string;
  goal: string;
  'stake-amount': number; // in STX
  deadline: number;
  created: number;
  'completed-at': number | null;
  'forfeited-at': number | null;
  status: 'active' | 'completed' | 'forfeited';
}

// User stats matching the contract
export interface UserStats {
  'active-count': number;
  'completed-count': number;
  'forfeited-count': number;
  'total-staked': number; // in STX
  'total-lost': number; // in STX
}

// Extended commitment status info
export interface CommitmentStatus {
  'commitment-id': number;
  user: string;
  goal: string;
  'stake-amount': number; // in STX
  deadline: number;
  'blocks-remaining': number;
  'is-overdue': boolean;
  status: string;
  'can-complete': boolean;
  'can-forfeit': boolean;
}

// Contract error codes
export enum ContractError {
  ERR_INVALID_AMOUNT = 100,
  ERR_COMMITMENT_NOT_FOUND = 101,
  ERR_UNAUTHORIZED = 102,
  ERR_ALREADY_COMPLETED = 103,
  ERR_ALREADY_FORFEITED = 104,
  ERR_DEADLINE_NOT_PASSED = 105,
  ERR_DEADLINE_PASSED = 106,
  ERR_INVALID_DEADLINE = 107,
  ERR_INVALID_GOAL = 108,
}