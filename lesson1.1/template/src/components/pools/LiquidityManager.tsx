"use client";
import { useState, useEffect } from "react";
import { useReadContracts } from "wagmi";
import ChoosePair from "./ChoosePair";
import ReusePool from "./ReusePool";
import AddLiquidity from "./AddLiquidity";
import NotFound from "./NotFound";
import type { PoolInfo, Token } from "@/types/poolType";
import { ERC20_ABI, contractConfig } from "@/lib/contracts";
import { TOKENS } from "@/lib/constants";
export default function LiquidityManager() {
  const [pool, setPool] = useState<PoolInfo>();
  // 代币信息（从链上获取或已知代币）
  const [token0, setToken0] = useState<Token | null>(null);
  const [token1, setToken1] = useState<Token | null>(null);
  const [step, setStep] = useState<
    "Reuse" | "NotFound" | "addLiquidity" | "choosPair" | "useThePool" | any
  >("choosPair");
  //搜索资金池
  const searchPool = async ({
    token0address,
    token1address,
    selectedFee,
  }: {
    token0address: string;
    token1address: string;
    selectedFee?: number;
  }) => {
    try {
      const response = await fetch("/api/pools/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token0address,
          token1address,
          selectedFee,
        }),
      }).then((res) => res.json());
      console.log("response", response, token0address, token1address);
      // if (response.exists) {
      //   setStep("Reuse");
      // } else {
      //   setStep("NotFound");
      // }
      //读取两种代币信息
      setPool({
        ...response,
        selectedFee,
        token0: token0address,
        token1: token1address,
      });
      return {
        ...response,
        selectedFee,
        token0: token0address,
        token1: token1address,
      };
    } catch (error) {
      console.error("搜索池子失败:", error);
    }
  };
  const { data: token0Data } = useReadContracts({
    contracts: [
      {
        address: pool?.token0 as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "name",
      },
      {
        address: pool?.token0 as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "symbol",
      },
      {
        address: pool?.token0 as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "decimals",
      },
    ],
  });

  const { data: token1Data } = useReadContracts({
    contracts: [
      {
        address: pool?.token1 as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "name",
      },
      {
        address: pool?.token1 as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "symbol",
      },
      {
        address: pool?.token1 as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "decimals",
      },
    ],
  });
  useEffect(() => {
    if (token0Data) {
      const [symbol, name, decimals] = token0Data;
      if (
        symbol?.status === "success" &&
        name?.status === "success" &&
        decimals?.status === "success"
      ) {
        setToken0({
          address: pool?.token0 as `0x${string}`,
          symbol: String(symbol.result || ""),
          name: String(name.result || ""),
          decimals: Number(decimals.result || 18),
        });
      } else {
        const known = Object.values(TOKENS).find(
          (t) => t.address.toLowerCase() === pool?.token0.toLowerCase()
        );
        if (known) setToken0(known);
      }
    }
  }, [token0Data]);
  useEffect(() => {
    if (token1Data) {
      const [symbol, name, decimals] = token1Data;
      if (
        symbol?.status === "success" &&
        name?.status === "success" &&
        decimals?.status === "success"
      ) {
        setToken1({
          address: pool?.token1 as `0x${string}`,
          symbol: String(symbol.result || ""),
          name: String(name.result || ""),
          decimals: Number(decimals.result || 18),
        });
      } else {
        const known = Object.values(TOKENS).find(
          (t) => t.address.toLowerCase() === pool?.token1.toLowerCase()
        );
        if (known) setToken1(known);
      }
    }
  }, [token1Data]);
  const makeChoice = (key: string) => {
    setStep(key);
  };
  return (
    <div className="w-[50%] max-x-md mx-auto">
      <div className="bg-card border border-border rounded-xl shadow-lg p-4">
        <div className="flex flex-col items-center mb-6">
          <h2 className="text-xl font-semibold text-card-foreground">
            添加流动性
          </h2>
          {step === "Reuse" && pool && (
            <ReusePool poolInfo={pool} makeChoice={makeChoice} />
          )}
          {step === "NotFound" && <NotFound makeChoice={makeChoice} />}
          {step === "choosPair" && (
            <ChoosePair searchPool={searchPool} makeChoice={makeChoice} />
          )}
          {step === "addLiquidity" && (
            <AddLiquidity
              poolInfo={pool}
              token0Data={token0}
              token1Data={token1}
              makeChoice={makeChoice}
              searchPool={searchPool}
            />
          )}
        </div>
      </div>
    </div>
  );
}
