"use client";
import { useState, useEffect } from "react";
import { NetworkChecker } from "@/components/NetworkChecker";
import { useRouter } from "next/navigation";
import Status from "@/components/common/Status";
import { Table, Avatar } from "antd";
import { RiseOutlined } from "@ant-design/icons";

import { formatNumber } from "@/lib/utils";

import type { PoolDataType } from "@/types/poolType";
import type { TableProps } from "antd";

export default function PoolsPage() {
  const router = useRouter();
  const [pools, setPools] = useState<PoolDataType[]>([]);
  const [loading, setLoading] = useState(false);
  const fetchPools = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/pools");
      if (!response.ok) {
        throw new Error("Failed to fetch pools");
      }
      const data = await response.json();
      setPools(data.data);
    } catch (err) {
      console.error("Error loading pools:", err);
    } finally {
      setLoading(false);
    }
  };
  const columns: TableProps<PoolDataType>["columns"] = [
    {
      title: "Token",
      dataIndex: "Token",
      key: "Token",
      render: (_, pool) => {
        return (
          <div>
            <Avatar.Group>
              <Avatar style={{ backgroundColor: "#f56a00" }}>
                {" "}
                {pool.token0Symbol.charAt(0)}
              </Avatar>
              <Avatar style={{ backgroundColor: "green" }}>
                {" "}
                {pool.token1Symbol.charAt(0)}
              </Avatar>
            </Avatar.Group>
            <div className="text-sm font-semibold text-gray-900">
              {pool.token0Symbol} / {pool.token1Symbol}
            </div>
          </div>
        );
      },
    },
    {
      title: "FEE TIER",
      dataIndex: "feePercent",
      key: "feePercent",
    },
    {
      title: "FEE TIER",
      dataIndex: "tvlUSD",
      key: "tvlUSD",
      render: (_, pool) => (
        <div className="text-sm text-gray-900">
          {pool.tvlUSD >= 1000
            ? `$${formatNumber(pool.tvlUSD)}`
            : `$${pool.tvlUSD.toFixed(2)}`}
        </div>
      ),
    },
    {
      title: "volume24h",
      dataIndex: "volume24h",
      key: "volume24h",
    },
    {
      title: "APR",
      dataIndex: "APR",
      key: "APR",
      render: (_, pool) => (
        <RiseOutlined style={{ fontSize: "12px", color: "green" }} />
      ),
    },
    {
      title: "liquidityPR",
      dataIndex: "liquidity",
      key: "liquidity",
      render: (liquidity) => <span>{formatNumber(parseFloat(liquidity))}</span>,
    },
  ];
  useEffect(() => {
    fetchPools();
  }, []);
  return (
    <div className="max-w-6xl mx-auto px-4">
      <NetworkChecker>
        <Status>
          <div className="mb-8 flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">Pool</h1>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => router.push("/liquidity")}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
              >
                Add Pool
              </button>
            </div>
          </div>
        </Status>
        <Table<PoolDataType>
          loading={loading}
          columns={columns}
          dataSource={pools}
        />
      </NetworkChecker>
    </div>
  );
}
