"use client";
import { useState, useEffect } from "react";
import { Button, Form, Input, Select, Radio } from "antd";
import type { FormProps } from "antd";
import { tokenOptions, CONTRACTS } from "@/lib/constants";
type FieldType = { token0address: string; token1address: string };
type ChoosePairProps = {
  searchPool: (p: {
    token0address: string;
    token1address: string;
    selectedFee?: number;
  }) => Promise<any>;
};
export default function ChoosePair({
  searchPool,
  makeChoice,
}: {
  searchPool: ({
    token0address,
    token1address,
    selectedFee,
  }: {
    token0address: string;
    token1address: string;
    selectedFee?: number;
  }) => Promise<any>;
  makeChoice: (key: string) => void;
}) {
  const [form] = Form.useForm<FieldType>();
  const [loading, setLoading] = useState(false);
  const onFinish: FormProps<FieldType>["onFinish"] = async (values) => {
    console.log("values", values);
    setLoading(true);
    try {
      const res = await searchPool(values);
      if (res.exists) {
        makeChoice("Reuse");
      } else {
        makeChoice("NotFound");
      }
      setLoading(false);
    } catch (error) {
      console.log("erorr", error);
      setLoading(false);
    }
  };

  const onFinishFailed: FormProps<FieldType>["onFinishFailed"] = () => {
    // setStage("input")
  };

  useEffect(() => {}, []);

  return (
    <div className="mb-6 flex flex-col w-full">
      <h3 className="text-lg font-semibold text-card-foreground mb-4">
        选择交易对参数
      </h3>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        onFinishFailed={onFinishFailed}
        initialValues={{
          token0address: "",
          token1address: "",
          selectedFee: "3000",
          id: 11155111,
        }}
        autoComplete="off"
      >
        <Form.Item label="代币 0 地址" required={true}>
          <div className="flex gap-4">
            <Form.Item
              className="flex-1"
              name="token0address"
              rules={[{ required: true, message: "请输入地址" }]}
            >
              <Input placeholder="0x..." size="large" />
            </Form.Item>
            <div>
              <Select
                size="large"
                placeholder="请选择代币"
                onChange={(e) => {
                  form.setFieldValue("token0address", e);
                }}
                options={tokenOptions}
              />
            </div>
          </div>
        </Form.Item>
        <Form.Item label="代币 1 地址" required={true}>
          <div className="flex gap-4">
            <Form.Item
              className="flex-1"
              name="token1address"
              rules={[{ required: true, message: "请输入地址" }]}
            >
              <Input placeholder="0x..." size="large" />
            </Form.Item>
            <div>
              <Select
                size="large"
                onChange={(e) => {
                  form.setFieldValue("token1address", e);
                }}
                placeholder="请选择代币"
                options={tokenOptions}
              />
            </div>
          </div>
        </Form.Item>
        <Form.Item label="费率" name="selectedFee">
          <Radio.Group className="w-full" style={{ gap: 0 }}>
            {" "}
            {/* gap: 0 清除按钮默认间距 */}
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
          label="链 ID"
          name="id"
          extra="当前: Sepolia (11155111)"
          rules={[{ required: true, message: "请选择id" }]}
        >
          <Select
            size="large"
            placeholder="请选择ID"
            options={[{ label: "11155111", value: "11155111" }]}
          />
        </Form.Item>
        <Form.Item>
          <Button
            loading={loading}
            type="primary"
            htmlType="submit"
            size="large"
            block
          >
            搜索资金池
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
}
