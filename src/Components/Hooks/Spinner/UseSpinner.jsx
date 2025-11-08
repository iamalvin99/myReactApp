import React, { useState } from 'react'
import { createPortal } from 'react-dom'
import './styles.css'

export const useSpinner = () => {
  const [isLoading, setIsLoading] = useState(false)

  const startLoading = () => setIsLoading(true)
  const stopLoading = () => setIsLoading(false)

  const Spinner = ({ size = 'default', className = '', overlay = false }) => {
    if (!isLoading) return null

    const sizeClass = size === 'small' ? 'spinner-border-sm' : ''
    const spinnerElement = (
      <div className={`spinner-border ${sizeClass} ${className}`} role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
    )

    if (overlay) {
      const overlayContent = (
        <div className="spinner-overlay">
          <div className="spinner-container">
            {spinnerElement}
          </div>
        </div>
      )
      return createPortal(overlayContent, document.body)
    }

    return spinnerElement
  }

  return {
    isLoading,
    startLoading,
    stopLoading,
    Spinner,
  }
}

export default useSpinner