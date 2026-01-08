import { useState, useCallback } from "react";
import { parseUnits, formatUnits } from "viem";
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
  useReadContract,
} from "wagmi";
import { TOKENS } from "@/lib/constants";
import { contractConfig, ERC20_ABI } from "@/lib/contracts";

export interface SwapParams {
  tokenIn: string;
  tokenOut: string;
  amountIn: string;
  slippage: string;
}

export function useSwap() {
  const { address } = useAccount();
  const { writeContract, data: hash, isPending } = useWriteContract();
  // 等待交易确认
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({
      hash,
    });

  // 预估价格
  const getQuote = useCallback(async (params: SwapParams) => {
    if (!params.amountIn || parseFloat(params.amountIn) === 0) {
      return null;
    }
    try {
      let tokenInDecimals = 18;
      const tokenInObj = Object.values(TOKENS).find(
        (t) => t.address.toLowerCase() === params.tokenIn.toLowerCase()
      );
      if (tokenInObj) tokenInDecimals = tokenInObj.decimals;
      if (!tokenInObj) {
        console.warn(
          `Token ${params.tokenIn} not found in local config, assuming 18 decimals`
        );
      }
      const amountInWei = parseUnits(params.amountIn, tokenInDecimals);
      const result = await fetch("/api/quote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tokenIn: params.tokenIn,
          tokenOut: params.tokenOut,
          amountIn: amountInWei.toString(),
          indexPath: [0], // 简化：使用第一个池子的索引
          sqrtPriceLimitX96: "0",
        }),
      }).then((res) => res.json());
      console.log("amountInWei", amountInWei);
      if (result.error) {
        // 抛出包含错误消息的错误，优先使用 msg 字段
        const errorMessage = result.msg || result.error || "获取报价失败";
        throw new Error(errorMessage);
      }
      let tokenOutDecimals = 18;
      const tokenOutObj = Object.values(TOKENS).find(
        (t) => t.address.toLowerCase() === params.tokenOut.toLowerCase()
      );
      if (tokenOutObj) tokenOutDecimals = tokenOutObj.decimals;

      const amountOut = BigInt(result.amountOut);
      const priceImpact = result.priceImpact || "0.5"; // 默认价格影响

      return {
        amountOut: formatUnits(amountOut, tokenOutDecimals),
        priceImpact,
        simulated: result.simulated || false,
      };
    } catch (error) {
      console.error("Quote failed:", error);
      // 不再回退到模拟数据，直接抛出错误
      throw error;
    }
  }, []);
  // 检查代币授权金额
  const useTokenAllowance = (tokenAddress: string) => {
    return useReadContract({
      address: tokenAddress as `0x${string}`,
      abi: ERC20_ABI,
      functionName: "allowance",
      args: address ? [address, contractConfig.swapRouter.address] : undefined,
      query: {
        enabled: Boolean(address && tokenAddress),
      },
    });
  };

  const approveToken = useCallback(
    async (tokenAddress: string, amount: string) => {
      if (!address) {
        return;
      }
      const token = Object.values(TOKENS).find(
        (t) => t.address === tokenAddress
      );
      if (!token) throw new Error("Token not found");

      const amountWei = parseUnits(amount, token.decimals);
      writeContract({
        address: tokenAddress as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [contractConfig.swapRouter.address, amountWei],
      });
    },
    [address, writeContract]
  );
  const executeSwap = useCallback(
    async (params: SwapParams) => {
      if (!address) {
        throw new Error("Wallet not connected");
      }
      // 投入的代币信息
      const tokenIn = Object.values(TOKENS).find(
        (t) => t.address === params.tokenIn
      );
      // 输出的代币信息
      const tokenOut = Object.values(TOKENS).find(
        (t) => t.address === params.tokenOut
      );
      if (!tokenIn || !tokenOut) {
        throw new Error("Token not found");
      }
      // 输入代币的数量
      const amountInWei = parseUnits(params.amountIn, tokenIn.decimals);
      // 根据输入代币获取输出代币的报价
      const quote = await getQuote(params);
      if (!quote) {
        throw new Error("Quote not found");
      }
      //输出代币的数量
      const amountOutWei = parseUnits(quote.amountOut, tokenOut.decimals);
      // 输出代币的最小数量
      const slippageValue = parseFloat(params.slippage); // 将 "0.001" 转为 0.001
      const multiplier = 10000 - slippageValue * 10000; // 0.001*10000 = 10
      /**
       * // 示例：浮点数精度问题
        0.001 * 10000 = 10.000000000000002  // 不是精确的10
        0.005 * 10000 = 50.00000000000001   // 不是精确的50

        // 使用 Math.floor() 确保是整数
        Math.floor(10.000000000000002) = 10
        Math.floor(50.00000000000001) = 50

        BigInt() 只能接受整数，不能接受小数
       */
      const minAmountOut =
        (amountOutWei * BigInt(Math.floor(multiplier))) / BigInt(10000);
      //是否是原生ETH交易
      const isNativeTokenIn = "isNative" in tokenIn && tokenIn.isNative;

      const actualTokenIn = isNativeTokenIn
        ? tokenIn.wrappedAddress
        : params.tokenIn;
      const actualTokenOut =
        tokenOut.address === TOKENS.ETH.address &&
        "wrappedAddress" in TOKENS.ETH
          ? (TOKENS.ETH.wrappedAddress as string)
          : params.tokenOut;

      const swapParams = {
        tokenIn: actualTokenIn as `0x${string}`,
        tokenOut: actualTokenOut as `0x${string}`,
        indexPath: [0], // 简化：使用第一个池子的索引
        recipient: address,
        deadline: BigInt(Math.floor(Date.now() / 1000) + 1200), // 20分钟后过期
        amountIn: amountInWei,
        amountOutMinimum: minAmountOut,
        sqrtPriceLimitX96: BigInt(0),
      };

      // 如果是ETH交易，增加value参数
      const value = isNativeTokenIn ? amountInWei : BigInt(0);
      writeContract({
        ...contractConfig.swapRouter,
        functionName: "exactInput",
        args: [swapParams],
        value,
      });
    },
    [address, getQuote, writeContract, approveToken]
  );
  return {
    isPending,
    isConfirming,
    isConfirmed,
    getQuote,
    useTokenAllowance,
    approveToken,
    executeSwap,
    hash,
  };
}
