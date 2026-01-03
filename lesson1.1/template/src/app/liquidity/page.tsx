"use client";

import { Suspense } from "react";
import LiquidityManager from "@/components/pools/LiquidityManager";

export default function Liquidity() {
  return (
    <div className="mx-auto py-8">
      <h1 className="text-2xl font-bold mb-8 text-center">添加流动性</h1>
      <div className="flex justify-center">
        <Suspense fallback={<div className="text-center">Loading...</div>}>
          <LiquidityManager />
        </Suspense>
      </div>
    </div>
  );
}
