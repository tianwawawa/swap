"use client";
import { useState, useEffect, SyntheticEvent, ReactHTMLElement } from "react";
import { useAccount, useBalance } from "wagmi";
import { Card, Input, Select, Button, Alert, Segmented, message } from "antd";
import {
  SettingOutlined,
  TransactionOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";

import { useSwap } from "@/hooks/useSwap";
import { TOKENS, tokenOptions } from "@/lib/constants";
import { parseUnits } from "viem";
import { shortenAddress, formatTokenAmount } from "@/lib/utils";

type Token = {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
};
export default function Swap() {
  const [showSetting, setShowSetting] = useState(false);
  const [isQuoting, setIsQuoting] = useState(false);
  const [quoteValue, setQuoteValue] = useState("0");
  const [tokenFromValue, setTokenFromValue] = useState("0");
  const [fromTokenObj, setFromTokenObj] = useState<Token>(TOKENS.MNTokenA);
  const [toTokenObj, setToTokenObj] = useState<Token>(TOKENS.MNTokenB);
  const [slippage, setSlippage] = useState("0.3%");
  const [needsApproval, setNeedsApproval] = useState(false);

  const { isConnected, address } = useAccount();
  const {
    getQuote,
    useTokenAllowance,
    isPending,
    isConfirming,
    isConfirmed,
    approveToken,
    executeSwap,
    hash,
  } = useSwap();
  const [messageApi, contextHandler] = message.useMessage();
  const { data: allowance, refetch: refetchAllowance } = useTokenAllowance(
    fromTokenObj?.address
  );
  // 获取代币余额
  /**
   * enabled 是 query 里的核心开关，值为 boolean（true/false）：
    enabled: true：满足条件时，组件挂载 / 依赖项变化时自动执行余额查询；
    enabled: false：暂停查询，无论什么情况都不自动执行（除非手动触发）；
   */
  const { data: fromTokenBalance } = useBalance({
    address: address,
    token: fromTokenObj.address as `0x${string}`,
    query: {
      enabled: Boolean(address && isConnected),
    },
  });

  const { data: toTokenBalance } = useBalance({
    address: address,
    token: toTokenObj.address as `0x${string}`,
    query: {
      enabled: Boolean(address && isConnected),
    },
  });

  useEffect(() => {
    const tempAllowance = allowance || 0;
    try {
      const amountWei = parseUnits(tokenFromValue, fromTokenObj.decimals);
      setNeedsApproval(tempAllowance < amountWei);
    } catch {
      setNeedsApproval(false);
    }
  }, [allowance, tokenFromValue]);

  useEffect(() => {
    if (!tokenFromValue || parseFloat(tokenFromValue) === 0) {
      setQuoteValue("");
      setIsQuoting(false);
      return;
    }
    setQuoteValue("获取报价中...");
    setIsQuoting(true);
    handleGetQuote(tokenFromValue);
  }, [tokenFromValue, fromTokenObj.address, toTokenObj.address]);

  // 刷新授权状态
  useEffect(() => {
    if (isConfirmed) {
      refetchAllowance();
    }
  }, [isConfirmed, refetchAllowance]);

  const handleChange = (adr: string, p: string) => {
    const findObj = Object.values(TOKENS).find(
      (i) => i.address === adr
    ) as Token;
    if (p === "from") {
      setFromTokenObj(findObj);
    } else {
      setToTokenObj(findObj);
    }
  };

  const changeTokenFrom = async (e: SyntheticEvent) => {
    const target = e.target as HTMLInputElement;
    const inputValue = target.value;
    setTokenFromValue(inputValue);
  };

  const handleGetQuote = async (inputValue: string) => {
    try {
      const result = await getQuote({
        tokenIn: fromTokenObj.address,
        tokenOut: toTokenObj.address,
        amountIn: inputValue,
        slippage: slippage,
      });
      if (result) {
        setQuoteValue(result.amountOut);
        setIsQuoting(false);
      } else {
        setQuoteValue("");
        setIsQuoting(false);
      }
    } catch (error) {
      setQuoteValue("");
      setIsQuoting(false);
      const errorMessage =
        error instanceof Error ? error.message : "获取报价失败";
      messageApi.error(errorMessage);
    }
  };

  const handleApprove = async () => {
    if (!tokenFromValue) {
      return;
    }
    try {
      await approveToken(fromTokenObj.address, tokenFromValue);
    } catch (error) {
      console.error("Approval failed:", error);
    }
  };

  const handleSwap = async () => {
    if (!tokenFromValue || !quoteValue || !isConnected) return;

    try {
      await executeSwap({
        tokenIn: fromTokenObj.address,
        tokenOut: toTokenObj.address,
        amountIn: tokenFromValue,
        slippage,
      });
    } catch (error) {
      console.error("Swap failed:", error);
    }
  };

  const handleTransform = async () => {
    setTokenFromValue(quoteValue);
    setQuoteValue(tokenFromValue);
    setToTokenObj(fromTokenObj);
    setFromTokenObj(toTokenObj);
  };
  console.log("hash", hash);
  return (
    <div>
      {contextHandler}
      <Card
        title="交换"
        extra={
          <SettingOutlined
            className="cursor-pointer"
            onClick={() => setShowSetting(!showSetting)}
          />
        }
        style={{ width: 450 }}
      >
        {isConnected && (
          <Alert
            title={<p className="truncate">{`已连接: ${address}`}</p>}
            type="success"
            style={{ marginBottom: 5 }}
          />
        )}
        {showSetting && (
          <div className="bg-sky-50 p-3 rounded-md mb-3">
            <p className="text-sm text-gray-500 font-medium mb-1">滑点容忍度</p>
            <Segmented<string>
              size="large"
              options={[
                { label: "0.1%", value: "0.001" },
                { label: "0.5%", value: "0.005" },
                { label: "1%", value: "0.01" },
              ]}
              onChange={(value) => {
                setSlippage(value);
              }}
            />
          </div>
        )}
        {hash && <Alert message={shortenAddress(hash)} type="success" />}
        <div className="flex justify-between text-gray-500">
          <p>从</p>
          <p>
            余额：
            {fromTokenBalance
              ? formatTokenAmount(fromTokenBalance.formatted)
              : "0"}
          </p>
        </div>
        <div className="flex justify-between">
          <Input
            value={tokenFromValue}
            className="w-[45%]"
            onChange={changeTokenFrom}
          />
          <Select
            className="w-[45%]"
            onChange={(e) => handleChange(e, "from")}
            options={tokenOptions}
            value={fromTokenObj.address}
          />
        </div>
        <div className="w-full text-center mt-3 mb-3">
          <TransactionOutlined
            className="text-3xl cursor-pointer"
            style={{ color: "gray" }}
            onClick={handleTransform}
          />
        </div>
        <div className="flex justify-between text-gray-500">
          <p>到</p>
          <p>
            余额：
            {toTokenBalance ? formatTokenAmount(toTokenBalance.formatted) : "0"}
          </p>
        </div>
        <div className="flex justify-between">
          <Input
            prefix={
              isQuoting && <ClockCircleOutlined className="animate-spin" />
            }
            disabled
            value={quoteValue}
            className="w-[45%]"
          />
          <Select
            className="w-[45%]"
            onChange={(e) => handleChange(e, "to")}
            options={tokenOptions}
            value={toTokenObj.address}
          />
        </div>

        {!isConnected ? (
          <Button className="w-full mt-5" disabled>
            请先连接钱包
          </Button>
        ) : needsApproval ? (
          <Button
            className="w-full mt-5"
            onClick={handleApprove}
            loading={isPending || isConfirming}
          >
            授权{fromTokenObj.symbol}
          </Button>
        ) : (
          <Button
            className="w-full mt-5"
            onClick={handleSwap}
            disabled={!quoteValue || !tokenFromValue}
            loading={isPending || isConfirming}
          >
            交换{fromTokenObj.symbol}
          </Button>
        )}
        {tokenFromValue && quoteValue && parseFloat(quoteValue) > 0 && (
          <p className="text-xs text-center">
            1 {fromTokenObj.symbol} ≈{" "}
            {(parseFloat(quoteValue) / parseFloat(tokenFromValue)).toFixed(6)}{" "}
            {toTokenObj.symbol}
          </p>
        )}
      </Card>
    </div>
  );
}
