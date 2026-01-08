import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { createPublicClient, http, parseAbi } from "viem";
import { sepolia } from "viem/chains";

const client = createPublicClient({
  chain: sepolia,
  transport: http(
    process.env.NEXT_PUBLIC_INFURA_URL || "https://rpc.sepolia.org"
  ),
});
async function findBestPool(tokenIn: string, tokenOut: string) {
  const tIn = tokenIn.toLowerCase();
  const tOut = tokenOut.toLowerCase();

  const { data: pools, error } = await supabase
    .from("pools")
    .select("address, fee, liquidity, token0, token1, sqrt_price_x96") // Fetch all needed fields here
    .or(
      `and(token0.ilike.${tIn},token1.ilike.${tOut}),and(token0.ilike.${tOut},token1.ilike.${tIn})`
    )
    .order("liquidity", { ascending: false })
    .limit(1);

  if (error) {
    console.error("Supabase pool query error:", error);
    return null;
  }

  console.log("pools:::", pools);

  if (!pools || pools.length === 0) {
    return null;
  }

  return pools[0];
}
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tokenIn, tokenOut, amountIn } = body;
    // Fallback to hardcoded address if env var is missing (just for debugging/demo purposes, though env is preferred)
    const swapRouterAddress =
      process.env.NEXT_PUBLIC_SWAP_ROUTER_ADDRESS ||
      "0xD2c220143F5784b3bD84ae12747d97C8A36CeCB2"; // From config.yaml

    if (!tokenIn || !tokenOut || !amountIn || !swapRouterAddress) {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400 }
      );
    }
    const pool = await findBestPool(tokenIn, tokenOut);
    if (!pool) {
      return NextResponse.json({
        error: "No pool found for pair" + tokenIn + "-" + tokenOut,
        msg: "未找到交易对",
      });
    }
    const liquidity = BigInt(pool.liquidity);
    const sqrtPriceX96 = BigInt(pool.sqrt_price_x96 || 0);
    const feePips = BigInt(pool.fee); // e.g. 3000 for 0.3%

    if (liquidity === 0n || sqrtPriceX96 === 0n) {
      return NextResponse.json(
        { error: "Pool has no liquidity", msg: "池子没有足够的流动性" },
        { status: 400 }
      );
    }
    const amountInBigInt = BigInt(amountIn);
    const feeMultiplier = 1000000n - feePips;
    const amountInAfterFee = (amountInBigInt * feeMultiplier) / 1000000n;
    let calcAmountOut = 0n;
    const poolData = pool;
    const isToken0 = tokenIn.toLowerCase() === poolData.token0.toLowerCase();
    const currentSqrtPriceX96 = BigInt(poolData.sqrt_price_x96 || 0);
    const Q96 = 2n ** 96n;
    if (isToken0) {
      // Calculate Virtual Reserves
      // reserveIn 输入资产的储备金（最小单位）
      // reserveOut 输出资产的储备金（最小单位）
      const reserve0 = (liquidity * Q96) / currentSqrtPriceX96;
      const reserve1 = (liquidity * currentSqrtPriceX96) / Q96;
      // amountOut = (有效输入量 × reserveOut) / (reserveIn + 有效输入量)
      // amoutOut = ((0.997 x amountIn) × reserveOut) / (reserveIn + (0.997 x amountIn))
      calcAmountOut =
        (amountInAfterFee * reserve1) / (reserve0 + amountInAfterFee);
    } else {
      const reserve0 = (liquidity * Q96) / currentSqrtPriceX96;
      const reserve1 = (liquidity * currentSqrtPriceX96) / Q96;
      calcAmountOut =
        (amountInAfterFee * reserve0) / (reserve1 + amountInAfterFee);
    }
    return NextResponse.json({
      amountOut: calcAmountOut.toString(),
      poolAddress: pool.address,
      success: true,
      simulated: true, // Mark as simulated locally
    });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", msg: "内部服务器错误" },
      { status: 500 }
    );
  }
}
