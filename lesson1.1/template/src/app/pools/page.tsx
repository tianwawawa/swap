"use client";
import { NetworkChecker } from "@/components/NetworkChecker";
import { useRouter } from "next/navigation";
import Status from "@/components/common/Status";
export default function PoolsPage() {
  const router = useRouter();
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
      </NetworkChecker>
    </div>
  );
}
