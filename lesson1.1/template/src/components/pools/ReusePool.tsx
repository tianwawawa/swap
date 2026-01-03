"use client";
import { Button, Result } from "antd";
import type { PoolInfo } from "@/types/poolType";

export default function ReusePool({
  poolInfo,
  makeChoice,
}: {
  poolInfo: PoolInfo;
  makeChoice: (key: string) => void;
}) {
  return (
    <div>
      <Result
        status="success"
        title="池子已存在"
        subTitle={
          <div className="text-center">
            <p>池子地址：{poolInfo.poolAddress}</p>
            <p>费率：{poolInfo?.selectedFee / 10000}%</p>
            <p>池子索引：{poolInfo.poolIndex}</p>
          </div>
        }
        extra={[
          <Button
            type="primary"
            onClick={() => {
              makeChoice("addLiquidity");
            }}
            key="console"
          >
            使用此池子
          </Button>,
          <Button
            key="create"
            onClick={() => {
              makeChoice("addLiquidity");
            }}
          >
            创建新池子
          </Button>,
          <Button
            key="reset"
            onClick={() => {
              makeChoice("Add");
            }}
          >
            重新选择
          </Button>,
        ]}
      />
    </div>
  );
}
