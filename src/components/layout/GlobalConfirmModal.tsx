'use client'

/**
 * 全局确认模态框组件
 *
 * 用于显示由 uiStore.showModal() 触发的确认对话框
 */

import { useEffect } from 'react'
import { useUIStore } from '@/stores'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/button'

export function GlobalConfirmModal() {
  const { modal, hideModal } = useUIStore()

  // 处理确认
  const handleConfirm = () => {
    modal.onConfirm?.()
    hideModal()
  }

  // 处理取消
  const handleCancel = () => {
    modal.onCancel?.()
    hideModal()
  }

  // 处理关闭
  const handleClose = () => {
    if (modal.closable !== false) {
      hideModal()
    }
  }

  // ESC 键关闭
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modal.closable !== false) {
        handleClose()
      }
    }

    if (modal.isOpen) {
      document.addEventListener('keydown', handleEsc)
      return () => document.removeEventListener('keydown', handleEsc)
    }
  }, [modal.isOpen, modal.closable])

  return (
    <Modal
      open={modal.isOpen}
      title={modal.title || '确认'}
      onCancel={handleClose}
      onOk={handleConfirm}
      width={modal.size === 'sm' ? 400 : modal.size === 'md' ? 600 : modal.size === 'lg' ? 800 : modal.size === 'xl' ? 1000 : 600}
      closable={modal.closable !== false}
    >
      <div className="py-4">
        {typeof modal.content === 'string' ? (
          <p className="text-text-primary">{modal.content}</p>
        ) : (
          modal.content
        )}
      </div>
    </Modal>
  )
}
