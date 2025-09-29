'use client'

import React, { createContext, useContext, useState, ReactNode } from 'react'

export interface ServerConfig {
  plan: string
  hostname: string
  location: string
  os: string
  ubuntuVersion?: string
  almaVersion?: string
  windowsVersion?: string
  billingCycle: string
  quantity: number
  additionalIPv4: number
  dedicatedCPU: boolean
  ipv6Subnet: boolean
  sshKeys: string[]
  basePrice: number
  totalPrice: number
}

interface ServerConfigContextType {
  config: ServerConfig
  updateConfig: (updates: Partial<ServerConfig>) => void
  resetConfig: () => void
  isConfigValid: () => boolean
}

const defaultConfig: ServerConfig = {
  plan: 'DW-16G',
  hostname: '',
  location: 'new-york',
  os: 'debian',
  ubuntuVersion: '20.04',
  almaVersion: '9',
  windowsVersion: '2022',
  billingCycle: 'monthly',
  quantity: 1,
  additionalIPv4: 0,
  dedicatedCPU: false,
  ipv6Subnet: false,
  sshKeys: [],
  basePrice: 12.00,
  totalPrice: 12.00
}

const ServerConfigContext = createContext<ServerConfigContextType | undefined>(undefined)

export function ServerConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ServerConfig>(defaultConfig)

  const updateConfig = (updates: Partial<ServerConfig>) => {
    setConfig(prev => {
      const newConfig = { ...prev, ...updates }
      
      // Update base price when plan changes
      if ('plan' in updates) {
        newConfig.basePrice = newConfig.plan === 'DW-16G' ? 12.00 : 6.00
      }
      
      // Recalculate total price when relevant fields change
      if ('quantity' in updates || 'additionalIPv4' in updates || 'dedicatedCPU' in updates || 'plan' in updates) {
        const dedicatedCPUPrice = newConfig.dedicatedCPU ? 40 : 0
        const ipv4Price = newConfig.additionalIPv4 * 4
        newConfig.totalPrice = (newConfig.basePrice + dedicatedCPUPrice + ipv4Price) * newConfig.quantity
      }
      
      return newConfig
    })
  }

  const resetConfig = () => {
    setConfig(defaultConfig)
  }

  const isConfigValid = () => {
    return config.hostname.trim() !== ''
  }

  return (
    <ServerConfigContext.Provider value={{ config, updateConfig, resetConfig, isConfigValid }}>
      {children}
    </ServerConfigContext.Provider>
  )
}

export function useServerConfig() {
  const context = useContext(ServerConfigContext)
  if (context === undefined) {
    throw new Error('useServerConfig must be used within a ServerConfigProvider')
  }
  return context
}

// Helper function to get OS display name with version
export function getOSDisplayName(config: ServerConfig): string {
  switch (config.os) {
    case 'ubuntu':
      return `Ubuntu ${config.ubuntuVersion}`
    case 'almalinux':
      return `AlmaLinux ${config.almaVersion}`
    case 'windows':
      return `Windows Server ${config.windowsVersion}`
    case 'debian':
      return 'Debian 12'
    case 'centos':
      return 'CentOS 7'
    default:
      return 'Unknown OS'
  }
}

// Helper function to get location display name
export function getLocationDisplayName(locationId: string): string {
  const locations: { [key: string]: string } = {
    'new-york': 'New York, USA',
    'london': 'London, UK',
    'singapore': 'Singapore',
    'frankfurt': 'Frankfurt, Germany',
    'toronto': 'Toronto, Canada'
  }
  return locations[locationId] || locationId
}