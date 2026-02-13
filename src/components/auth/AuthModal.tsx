/**
 * 登录/注册弹窗组件
 *
 * 功能：
 * - 支持登录和注册切换
 * - 邮箱+密码认证
 * - 表单验证和错误提示
 * - 成功后自动关闭弹窗
 */

"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { Modal } from "@/components/ui/Modal"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"

type AuthMode = "login" | "register"

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  defaultMode?: AuthMode
  redirectUrl?: string
}

export function AuthModal({
  isOpen,
  onClose,
  defaultMode = "login",
  redirectUrl = "/dashboard",
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(defaultMode)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
  })

  // 切换登录/注册模式
  const switchMode = (newMode: AuthMode) => {
    setMode(newMode)
    setFormData({ email: "", password: "", name: "" })
  }

  // 处理表单提交
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      if (mode === "register") {
        // 注册
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        })

        const data = await response.json()

        if (!response.ok || !data.success) {
          throw new Error(data.error || "注册失败")
        }

        toast.success("注册成功！正在登录...")

        // 注册成功后自动登录
        const signInResult = await signIn("credentials", {
          email: formData.email,
          password: formData.password,
          redirect: false,
        })

        if (signInResult?.error) {
          throw new Error("登录失败，请手动登录")
        }

        toast.success("登录成功！")
        window.location.href = redirectUrl
      } else {
        // 登录
        const signInResult = await signIn("credentials", {
          email: formData.email,
          password: formData.password,
          redirect: false,
        })

        if (signInResult?.error) {
          throw new Error("邮箱或密码错误")
        }

        toast.success("登录成功！")
        window.location.href = redirectUrl
      }

      onClose()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "操作失败")
    } finally {
      setIsLoading(false)
    }
  }

  const isLogin = mode === "login"
  const title = isLogin ? "登录账号" : "注册新账号"
  const submitButtonText = isLogin ? "登录" : "注册"

  return (
    <Modal open={isOpen} onOpenChange={(open) => !open && onClose()} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 姓名输入（仅注册时显示） */}
        {!isLogin && (
          <div className="space-y-2">
            <Label htmlFor="name">姓名</Label>
            <Input
              id="name"
              type="text"
              placeholder="请输入您的姓名"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required={!isLogin}
            />
          </div>
        )}

        {/* 邮箱输入 */}
        <div className="space-y-2">
          <Label htmlFor="email">邮箱</Label>
          <Input
            id="email"
            type="email"
            placeholder="your@email.com"
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
            required
          />
        </div>

        {/* 密码输入 */}
        <div className="space-y-2">
          <Label htmlFor="password">密码</Label>
          <Input
            id="password"
            type="password"
            placeholder={isLogin ? "请输入密码" : "至少6个字符"}
            value={formData.password}
            onChange={(e) =>
              setFormData({ ...formData, password: e.target.value })
            }
            required
            minLength={6}
          />
        </div>

        {/* 提交按钮 */}
        <Button
          type="submit"
          className="w-full"
          disabled={isLoading}
        >
          {isLoading ? "处理中..." : submitButtonText}
        </Button>

        {/* 切换登录/注册 */}
        <div className="text-center text-sm text-text-secondary">
          {isLogin ? "还没有账号？ " : "已有账号？ "}
          <button
            type="button"
            onClick={() => switchMode(isLogin ? "register" : "login")}
            className="text-cta hover:underline cursor-pointer"
          >
            {isLogin ? "立即注册" : "立即登录"}
          </button>
        </div>
      </form>
    </Modal>
  )
}
