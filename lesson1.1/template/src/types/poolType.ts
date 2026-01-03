export type Token = {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
};

export type PoolInfo = {
  pool: string;
  token0: string;
  token1: string;
  index: number;
  exists?: boolean;
  poolAddress?: string;
  selectedFee?: number;
  poolIndex?: number;
};
