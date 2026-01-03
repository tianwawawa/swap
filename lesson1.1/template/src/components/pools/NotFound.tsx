"use client";
import { Button, Result } from "antd";
import type { PoolInfo } from "@/types/poolType";

export default function NotFound({
  makeChoice,
}: {
  makeChoice: (key: string) => void;
}) {
  return (
    <Result
      status="warning"
      title="未找到匹配的池子"
      subTitle="将创建新的资金池"
      extra={
        <Button
          type="primary"
          onClick={() => {
            makeChoice("addLiquidity");
          }}
        >
          创建新池子
        </Button>
      }
    />
  );
}
