"use client";
import { useState, useEffect } from "react";
import { Button, Input, Form, Radio, message } from "antd";
import {
  useAccount,
  useBalance,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { CONTRACTS } from "@/lib/constants";
import { parseUnits, formatUnits } from "viem";
import type { FormProps } from "antd";
import type { PoolInfo } from "@/types/poolType";
import {
  shortenAddress,
} from "@/lib/utils";
import { ERC20_ABI, contractConfig } from "@/lib/contracts";

type FieldType = {
  token0Price: string;
  token1Price: string;
  initialPrice: string;
  selectedFee: string;
};

export default function AddLiquidity({
  poolInfo,
  token0Data,
  token1Data,
  searchPool,
}: {
  poolInfo: PoolInfo;
  token0Data: any;
  token1Data: any;
  makeChoice: (key: string) => void; // 注意：你原代码漏了这个prop的定义
  searchPool: ({
    token0address,
    token1address,
    selectedFee,
  }: {
    token0address: string;
    token1address: string;
    selectedFee?: number;
  }) => Promise<void>;
}) {
  const [form] = Form.useForm<FieldType>(); // 增加类型定义
  const [messageApi, contextHolder] = message.useMessage();
  const token0PriceChanged = Form.useWatch("token0Price", form);
  const [loading, setLoading] = useState(false);
  const { address, isConnected } = useAccount();
  const [approval0token, setApproval0token] = useState(false);
  const [approval1token, setApproval1token] = useState(false);
  const [isCheck, setIsCheck] = useState(false);
  const { writeContract, data: hash, isPending } = useWriteContract();
  console.log('hash', hash)
  // 监听某笔交易哈希，直到它在链上被打包并确认，返回收据（receipt）和状态。
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({
      hash,
    });
  //代币1的余额
  const params0 = {
    address,
    query: {
      enabled: !!poolInfo.token1,
    },
  };
  const params1 = {
    address,
    query: {
      enabled: !!poolInfo.token1,
    },
  };
  if (token0Data?.symbol !== "ETH") {
    params0.token = poolInfo.token0 as `0x${string}`;
  }
  if (token1Data?.symbol !== "ETH") {
    params1.token = poolInfo.token1 as `0x${string}`;
  }
  //代币0的余额
  const { data: token0Balance } = useBalance(params0);
  const { data: token1Balance } = useBalance(params1);

  useEffect(() => {
    form.setFieldsValue({
      selectedFee: poolInfo.selectedFee,
    });
  }, [poolInfo]);
  useEffect(() => {
    if (token0PriceChanged) {
      form.setFieldsValue({
        token1Price: (
          token0PriceChanged * (form.getFieldValue("initialPrice") || 1)
        ).toString(),
      });
    }
  }, [token0PriceChanged]);

  useEffect(() => {
    if (isConfirmed) {
      searchPool({
        token0address: poolInfo.token0,
        token1address: poolInfo.token1,
        selectedFee: poolInfo.selectedFee,
      });
      checkAllowance(form.getFieldsValue());
    }
  }, [isConfirmed, form.getFieldValue('token0Price')]);
  const onFinish: FormProps<FieldType>["onFinish"] = async (values) => {
    await checkAllowance(values);
  };

  const checkAllowance = async (values: FieldType) => {
    try {
      setLoading(true);
      const allowance0Response = await fetch("/api/allowance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: poolInfo.token0,
          owner: address,
          spender: CONTRACTS.POSITION_MANAGER,
        }),
      }).then((res) => res.json());
      const allowance1Response = await fetch("/api/allowance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: poolInfo.token1,
          owner: address,
          spender: CONTRACTS.POSITION_MANAGER,
        }),
      }).then((res) => res.json());

      if (allowance0Response.success && allowance1Response.success) {
        const amount0wei = parseUnits(values.token0Price, token0Data.decimals);
        const amount1wei = parseUnits(values.token1Price, token1Data.decimals);
        setApproval0token(BigInt(allowance0Response.allowance) < amount0wei);
        setApproval1token(BigInt(allowance1Response.allowance) < amount1wei);
      }
      setLoading(false);
      setIsCheck(true);
    } catch (error) {
      console.error("获取授权API错误:", error);
      setIsCheck(false);
      setLoading(false);
    }
  };

  //授权
  const handleApprove = async (
    tokenAddress: string,
    amount: string,
    decimals: number
  ) => {
    try {
      setLoading(true);
      const amountWei = parseUnits(amount, decimals);
      writeContract({
        address: tokenAddress as `0x${string}`,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [CONTRACTS.POSITION_MANAGER, amountWei],
      });
      setLoading(false);
    } catch (error) {
      console.error("授权API错误:", error);
      setLoading(false);
    }
  };
  // 计算初始价格 sqartPriceX96
  const calculateSqrtPriceX96 = (price: string) => {
    try {
      const priceRatio = parseFloat(price);
      if (priceRatio <= 0 || !isFinite(priceRatio)) {
        return BigInt(0);
      }
      // sqrtPriceX96 = sqrt(price) * 2^96
      // price = reserve1 / reserve0
      // 使用简化的计算方式
      const Q96 = BigInt(2) ** BigInt(96);
      const sqrtPriceX96 = Math.sqrt(priceRatio);
      return BigInt(Math.floor(sqrtPriceX96 * Number(Q96)));
    } catch (error) {}
  };
  //池子存在 添加流动性
  const handleAddLiquidity = async () => {
    try {
      setLoading(true)
      await checkAllowance(form.getFieldsValue())
      const amountwei0 = parseUnits(
        form.getFieldValue("token0Price"),
        token0Data.decimals
      );
      const amountwei1 = parseUnits(
        form.getFieldValue("token1Price"),
        token1Data.decimals
      );

      const [sortedToken0, sortedToken1] =
        BigInt(poolInfo.token0) < BigInt(poolInfo.token1)
          ? [poolInfo.token0, poolInfo.token1]
          : [poolInfo.token1, poolInfo.token0];
      const sortedAmount0 =
        sortedToken0 === poolInfo.token0 ? amountwei0 : amountwei1;
      const sortedAmount1 =
        sortedToken1 === poolInfo.token1 ? amountwei1 : amountwei0;
      // 调用positionManager的mint函数
      await writeContract({
        address: CONTRACTS.POSITION_MANAGER as `0x${string}`,
        abi: contractConfig.positionManager.abi,
        functionName: "mint",
        args: [
          {
            token0: sortedToken0 as `0x${string}`,
            token1: sortedToken1 as `0x${string}`,
            amount0Desired: sortedAmount0,
            amount1Desired: sortedAmount1,
            recipient: address,
            index: poolInfo?.poolIndex,
            deadline: BigInt(Math.floor(Date.now() / 1000) + 1200),
          },
        ],
      });
    } catch (error) {
      console.log('error', error)
    }
    finally {
      setLoading(false)
    }
  };
  //池子不存在 创建池子
  const createPoolAndAddLiquidity = async () => {
    try {
      setLoading(true);
      const amount0wei = parseUnits(
        form.getFieldValue("token0Price"),
        token0Data.decimals
      );
      const amount1wei = parseUnits(
        form.getFieldValue("token1Price"),
        token1Data.decimals
      );
      const [sortedToken0, sortedToken1] =
        BigInt(poolInfo.token0) < BigInt(poolInfo.token1)
          ? [poolInfo.token0, poolInfo.token1]
          : [poolInfo.token1, poolInfo.token0];
      console.log("排序", sortedToken0, sortedToken1);
      //计算初始价格
      const priceRatio = parseFloat(form.getFieldValue("initialPrice"));
      if (priceRatio <= 0 || !isFinite(priceRatio)) {
        message.error("请输入有效的价格比率");
        return;
      }
      const actualPrice =
        sortedToken0 === poolInfo.token0 ? priceRatio : 1 / priceRatio;
      const sqrtPriceX96 = calculateSqrtPriceX96(actualPrice.toString());
      if (sqrtPriceX96 === BigInt(0)) {
        return message.error("价格计算失败，请检查输入");
      }
      //pool
      writeContract({
        address: CONTRACTS.POOL_MANAGER as `0x${string}`,
        abi: contractConfig.poolManager.abi,
        functionName: "createAndInitializePoolIfNecessary",
        args: [
          {
            token0: sortedToken0 as `0x${string}`,
            token1: sortedToken1 as `0x${string}`,
            fee: Number(form.getFieldValue('selectedFee') || 500),
            tickLower: -887272,
            tickUpper: 887272,
            sqrtPriceX96,
          },
        ],
      });
      
      messageApi.success("创建池子交易已提交，请等待确认");
      setLoading(false);
    } catch (error) {
      console.error("创建池子错误:", error);
      messageApi.error(`创建池子失败: ${(error as Error).message}`);
      setLoading(false);
    }
  };

  return (
    <div>
      {contextHolder}
      <p>
        已连接: <span>{address ? shortenAddress(address) : "未连接"}</span>
      </p>
      <div>
        <p>池子地址：{poolInfo.poolAddress || "-"}</p>
        <p>池子状态：{poolInfo.exists ? "存在" : "未创建"}</p>
      </div>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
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
          required={true}
          extra={` 设置 ${token0Data?.symbol} 与 ${token1Data.symbol} 的初始价格比率`}
        >
          <div className="flex items-baseline">
            1 {token0Data.symbol} =
            <Form.Item
              name="initialPrice"
              rules={[{ required: true, message: "请输入" }]}
            >
              <Input style={{ width: 100 }} placeholder="1" size="large" />
            </Form.Item>
            {token1Data.symbol}
          </div>
        </Form.Item>
        <Form.Item
          label="代币 0"
          name="token0Price"
          rules={[{ required: true, message: "请输入" }]}
          extra={`${token0Balance?.formatted}`}
        >
          <Input suffix={token0Data.symbol} placeholder="1" size="large" />
        </Form.Item>
        <Form.Item
          label="代币 1"
          name="token1Price"
          extra={`${token1Balance?.formatted}`}
          rules={[{ required: true, message: "请输入" }]}
        >
          <Input
            disabled
            suffix={token1Data.symbol}
            placeholder="1"
            size="large"
          />
        </Form.Item>
        <Form.Item>
          {!isConnected ? (
            <Button disabled className="w-full">
              请先连接钱包
            </Button>
          ) : (
            !isCheck && (
              <Button
                loading={loading || isPending || isConfirming}
                type="primary"
                htmlType="submit"
                size="large"
                block
              >
                检查授权
              </Button>
            )
          )}
          {isCheck ? (
            approval0token ? (
              <Button
                loading={loading || isPending || isConfirming}
                onClick={() =>
                  handleApprove(
                    poolInfo.token0,
                    form.getFieldValue("token0Price"),
                    token0Data.decimals
                  )
                }
                type="primary"
                className="w-full"
              >
                授权{token0Data.symbol}
              </Button>
            ) : approval1token ? (
              <Button
                loading={loading || isPending || isConfirming}
                onClick={() =>
                  handleApprove(
                    poolInfo.token1,
                    form.getFieldValue("token1Price"),
                    token1Data.decimals
                  )
                }
                type="primary"
                className="w-full"
              >
                授权{token1Data.symbol}
              </Button>
            ) : (
              <Button
                onClick={
                  poolInfo.exists
                    ? handleAddLiquidity
                    : createPoolAndAddLiquidity
                }
                loading={loading || isPending || isConfirming}
                type="primary"
                className="w-full"
              >
                {poolInfo.exists ? "添加流动性" : "创建池子并添加流动性"}
              </Button>
            )
          ) : null}
        </Form.Item>
      </Form>
    </div>
  );
}
