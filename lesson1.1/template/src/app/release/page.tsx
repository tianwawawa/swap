"use client";
import { useState } from "react";
import { Form, Input, Button } from "antd";
import {
  useAccount,
  useWalletClient,
  useWaitForTransactionReceipt,
} from "wagmi";
import { RocketOutlined } from "@ant-design/icons";
import type { FormProps } from "antd";
import { useRouter } from "next/navigation";

import {
  RELEASE_CONTRACT_ABI,
  RELEASE_CONTRACT_BYTECODE,
} from "@/lib/release-contract";

type FieldType = {
  name: string;
  symbol: string;
};
export default function ReleasePage() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [hash, setHash] = useState<`0x${string}` | undefined>(undefined);
  const { address, isConnected } = useAccount();
  const router = useRouter();
  // 它把 “用户钱包” 包装成 “可以签名、可以发送交易” 的客户端对象，供你在代码里随时调底层方法。
  const { data: walletClient } = useWalletClient();
  const { isLoading, isSuccess, data } = useWaitForTransactionReceipt({
    hash,
  });
  console.log("data", data);
  const onFinish: FormProps<FieldType>["onFinish"] = async (values) => {
    try {
      setLoading(true);
      const hash = await walletClient?.deployContract({
        abi: RELEASE_CONTRACT_ABI,
        bytecode: RELEASE_CONTRACT_BYTECODE,
        args: [values.name, values.symbol],
        gas: BigInt(3000000), // 手动指定 Gas Limit，避免自动估算过高
      });
      setHash(hash);
    } catch (error) {
      console.error("Failed to add token to wallet:", error);
    } finally {
      setLoading(false);
    }
  };
  const handleAddTokenToWallet = async () => {
    try {
      // DApp 主动提醒用户：“要不要把这只币加到你的钱包里？”——无需用户手动复制地址粘贴添加
      await walletClient?.watchAsset({
        type: "ERC20",
        options: {
          address: data?.contractAddress as `0x${string}`,
          symbol: form.getFieldValue("symbol").slice(0, 11), // 某些钱包限制符号长度
          decimals: 18,
        },
      });
    } catch (error) {
      console.error("Failed to add token to wallet:", error);
      alert("添加到钱包失败。请确保您的钱包支持该功能，或者尝试手动添加。");
    }
  };

  const handleAddLiquidity = () => {
    if (data?.contractAddress) {
      router.push(`/liquidity`);
    }
  };

  return (
    <div className="mx-auto py-8 w-[50%]">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">铸造代币</h1>
        <p className="text-gray-600">
          在 Sepolia 测试网上铸造你自己的 ERC20 代币
        </p>
      </div>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        autoComplete="off"
        disabled={!!data?.contractAddress || !isConnected}
      >
        <Form.Item
          label="代币名称(Name)"
          name="name"
          rules={[{ required: true, message: "请输入" }]}
        >
          <Input placeholder="例如: My Awesome Token" size="large" />
        </Form.Item>
        <Form.Item
          label="代币符号(Symbol)"
          name="symbol"
          rules={[{ required: true, message: "请输入" }]}
        >
          <Input placeholder="例如: MAT" size="large" />
        </Form.Item>
        <Form.Item>
          <Button
            loading={loading || isLoading}
            type="primary"
            htmlType="submit"
            size="large"
            block
          >
            <RocketOutlined />
            部署合约
          </Button>
        </Form.Item>
      </Form>
      {data?.contractAddress && (
        <div className="space-y-4 pt-6 border-t animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center text-green-700 mb-2">
              <span className="font-medium">合约部署成功</span>
            </div>
            <div className="text-sm text-green-600 space-y-3">
              <div className="space-y-1">
                <p>合约地址: {data?.contractAddress}</p>
                <p>已自动为您铸造 100,000 {form.getFieldValue("symbol")}</p>
              </div>
              <Button onClick={handleAddTokenToWallet}>添加到钱包</Button>
            </div>
          </div>

          <Button onClick={handleAddLiquidity} type="primary" size="large">
            <span>去添加流动性</span>
          </Button>
        </div>
      )}
    </div>
  );
}
