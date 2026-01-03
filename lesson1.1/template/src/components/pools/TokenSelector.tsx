"use client";
import type { Token } from "@/types/poolType";
export default function TokenSelector({
  selectedToken,
  onSelect,
  label,
  otherToken,
}: {
  selectedToken: Token;
  onSelect: (token: Token) => void;
  label: string;
  otherToken: Token;
}) {
  return <div>TokenSelector</div>;
}
