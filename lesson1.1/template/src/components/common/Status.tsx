"use client";
import { useAccount } from "wagmi";
import { Droplets } from "lucide-react";
export default function Status({ children }: { children: React.ReactNode }) {
  const { isConnected } = useAccount();

  console.log("isConnected", isConnected);
  return (
    <div>
      {!isConnected ? (
        <div className="p-16 text-center">
          <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Droplets className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Please connect wallet
          </h3>
          <p className="text-gray-500">Connect wallet to view pool data</p>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
