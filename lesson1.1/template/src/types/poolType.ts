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

export interface PoolDataType {
  pool: string;
  token0: string;
  token1: string;
  token0Symbol: string;
  token1Symbol: string;
  token0Decimals: number;
  token1Decimals: number;
  fee: number;
  feePercent: string;
  liquidity: string;
  sqrtPriceX96: string;
  tick: number;
  tvl: string;
  tvlUSD: number;
  volume24h: string;
  feesUSD: number;
  pair: string;
  index: number;
  token0Balance: string;
  token1Balance: string;
}
