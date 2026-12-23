import type { Tables } from './database';

export type SwapRequest = Tables<'swap_requests'>;
export type SwapStatus = SwapRequest['status'];
