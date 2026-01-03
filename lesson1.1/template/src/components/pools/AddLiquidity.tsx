"use client";
import { useState, useEffect } from "react";
import { Button, Input, Form, Radio } from "antd";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import type { FormProps } from "antd";
import { tokenOptions, CONTRACTS } from "@/lib/constants";
import type { PoolInfo } from "@/types/poolType";
type FieldType = { token0: string; token1: string };

export default function AddLiquidity({
  poolInfo,
  token0Data,
  token1Data,
}: {
  poolInfo: PoolInfo;
  token0Data: any;
  token1Data: any;
  makeChoice: (key: string) => void;
}) {
  console.log("pooooooollll", poolInfo, token0Data, token1Data);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const { address, isConnected } = useAccount();
  useEffect(() => {
    form.setFieldsValue({
      selectedFee: poolInfo.selectedFee,
    });
  }, [poolInfo]);
  const onFinish: FormProps<FieldType>["onFinish"] = async (values) => {
    console.log("values", values);
    // setLoading(true);
    //   searchPool(values);
  };

  const onFinishFailed: FormProps<FieldType>["onFinishFailed"] = () => {
    // setStage("input")
  };
  return (
    <div>
      <p>
        已连接: <span>{address}</span>
      </p>
      <div>
        <p>池子地址：{poolInfo.poolAddress || "-"}</p>
        <p>池子状态：{poolInfo.exists ? "存在" : "未创建"}</p>
      </div>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        onFinishFailed={onFinishFailed}
        autoComplete="off"
      >
        <Form.Item label="费率" name="selectedFee">
          <Radio.Group className="w-full" style={{ gap: 0 }} disabled>
            <Radio.Button className="w-[33.333%] text-center" value="500">
              0.05%
            </Radio.Button>
            <Radio.Button className="w-[33.333%] text-center" value="3000">
              0.3%
            </Radio.Button>
            <Radio.Button className="w-[33.333%] text-center" value="10000">
              1%
            </Radio.Button>
          </Radio.Group>
        </Form.Item>
        <Form.Item
          label="初始价格"
          name="initialPrice"
          extra={` 设置 ${token0Data.symbol} 与 ${token1Data.symbol} 的初始价格比率`}
          rules={[{ required: true, message: "请输入" }]}
        >
          1 {token0Data.symbol} =
          <Input style={{ width: 100 }} placeholder="1" size="large" />{" "}
          {token1Data.symbol}
        </Form.Item>
        <Form.Item
          label="代币 0"
          name="token0"
          rules={[{ required: true, message: "请输入" }]}
        >
          <Input suffix={token0Data.symbol} placeholder="1" size="large" />
        </Form.Item>
        <Form.Item
          label="代币 1"
          name="token1"
          rules={[{ required: true, message: "请输入" }]}
        >
          <Input suffix={token1Data.symbol} placeholder="1" size="large" />
        </Form.Item>
        <Form.Item>
          {!isConnected ? (
            <Button disabled className="w-full">
              请先连接钱包
            </Button>
          ) : (
            <Button
              loading={loading}
              type="primary"
              htmlType="submit"
              size="large"
              block
            >
              搜索资金池
            </Button>
          )}
        </Form.Item>
      </Form>
    </div>
  );
}
