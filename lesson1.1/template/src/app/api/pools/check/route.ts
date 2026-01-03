import { NextResponse } from "next/server";
/**
wagmi 是“React 专用 Hooks 包”，viem 是“底层通用以太坊客户端库” ——
不管用不用 wagmi，最终都得靠 viem 去真正读链、发交易；
你现在这段代码只是 “纯读取链上数据”，不依赖 React，自然直接调 viem 就行，
少走一层 wagmi 抽象，反而更快、更轻
 */
import { createPublicClient, http } from "viem";
import { sepolia } from "viem/chains";
import { CONTRACTS } from "@/lib/constants";
import { POOL_MANAGER_ABI } from "@/lib/contracts";
// 拿到一个能跟 Sepolia 测试网对话的以太坊节点连接
const client = createPublicClient({
  chain: sepolia,
  transport: http(
    "https://sepolia.infura.io/v3/d8ed0bd1de8242d998a1405b6932ab33"
  ),
});

function sortTokens(token0: string, token1: string) {
  return BigInt(token0) < BigInt(token1)
    ? { token0, token1 }
    : { token0, token1 };
}
type PoolInfo = {
  pool: string;
  token0: string;
  token1: string;
  index: number;
};
export async function POST(request: Request) {
  try {
    const { token0address, token1address, selectedFee } = await request.json();
    const { token0, token1 } = sortTokens(token0address, token1address);
    // 获取所有池子
    const allPools = await client.readContract({
      address: CONTRACTS.POOL_MANAGER as `0x${string}`,
      abi: POOL_MANAGER_ABI,
      functionName: "getAllPools",
    });
    const pools = allPools as unknown as PoolInfo[];
    const matchingPool = pools.find((p) => {
      return (
        p.token0.toLowerCase() === token0.toLowerCase() &&
        p.token1.toLowerCase() === token1.toLowerCase()
      );
    });
    if (matchingPool) {
      return NextResponse.json({
        success: true,
        exists: true,
        poolAddress: matchingPool.pool,
        poolIndex: matchingPool.index,
      });
    } else {
      return NextResponse.json({
        success: true,
        exists: false,
      });
    }
  } catch (error: any) {
    console.error("检查池子API错误:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
