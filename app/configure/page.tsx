"use client"

import { useState, useEffect, useRef } from 'react'
import { useServerConfig } from '@/contexts/ServerConfigContext'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { 
  Server, 
  MapPin, 
  Cpu, 
  HardDrive, 
  MemoryStick, 
  Network, 
  Plus, 
  Minus,
  ArrowLeft,
  Check,
  X,
  Key,
  Globe,
  DollarSign,
  Zap,
  CheckCircle,
  Lock,
  Shield,
  ChevronDown
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'

export default function ConfigureServerPage() {
  const { config, updateConfig, isConfigValid } = useServerConfig()
  const router = useRouter()
  
  // Local UI state (not part of server config)
  const [showUbuntuDropdown, setShowUbuntuDropdown] = useState(false)
  const [showAlmaDropdown, setShowAlmaDropdown] = useState(false)
  const [showWindowsDropdown, setShowWindowsDropdown] = useState(false)
  
  // Local form state (not persisted in context)
  const [newSshKey, setNewSshKey] = useState('')
  const [showSpecs, setShowSpecs] = useState(false)
  const [showSshDialog, setShowSshDialog] = useState(false)
  const [sshTitle, setSshTitle] = useState('')
  const [sshPublicKey, setSshPublicKey] = useState('')
  const [sshKeyError, setSshKeyError] = useState('')
  const [hostnameError, setHostnameError] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside or pressing escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowUbuntuDropdown(false)
        setShowAlmaDropdown(false)
        setShowWindowsDropdown(false)
      }
    }

    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowUbuntuDropdown(false)
        setShowAlmaDropdown(false)
        setShowWindowsDropdown(false)
      }
    }

    if (showUbuntuDropdown || showAlmaDropdown || showWindowsDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscapeKey)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscapeKey)
    }
  }, [showUbuntuDropdown, showAlmaDropdown, showWindowsDropdown])

  const serverPlans = {
    'DW-16G': {
      name: 'DW-16G',
      price: 12.00,
      specs: {
        cpu: '6x AMD Epyc Cores',
        ram: '16GB DDR4 ECC RAM',
        storage: '160GB RAID10 NVMe Storage',
        bandwidth: '10TB Bandwidth',
        activation: 'Instant Activation'
      }
    }
  }

  const ubuntuVersions = [
    { id: '20.04', name: 'Ubuntu 20.04', description: 'LTS - Long Term Support' },
    { id: '22.04', name: 'Ubuntu 22.04', description: 'LTS - Long Term Support' },
    { id: '24.04', name: 'Ubuntu 24.04', description: 'Latest LTS Release' }
  ]

  const almaVersions = [
    { id: '9', name: 'AlmaLinux 9', description: 'Latest Stable Release' },
    { id: '8', name: 'AlmaLinux 8', description: 'Previous Stable Release' }
  ]

  const windowsVersions = [
    { id: '2022', name: 'Windows Server 2022', description: 'Latest Windows Server' },
    { id: '2019', name: 'Windows Server 2019', description: 'Previous Stable Release' },
    { id: '2025', name: 'Windows Server 2025', description: 'Preview Release' }
  ]

  const locations = [
    { id: 'new-york', name: 'New York', country: 'USA', flag: (
      <svg className="w-6 h-4" viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
        <rect width="60" height="30" fill="#B22234"/>
        <rect width="60" height="2.31" y="2.31" fill="white"/>
        <rect width="60" height="2.31" y="6.92" fill="white"/>
        <rect width="60" height="2.31" y="11.54" fill="white"/>
        <rect width="60" height="2.31" y="16.15" fill="white"/>
        <rect width="60" height="2.31" y="20.77" fill="white"/>
        <rect width="60" height="2.31" y="25.38" fill="white"/>
        <rect width="24" height="15" fill="#3C3B6E"/>
        <g fill="white">
          <circle cx="3" cy="2" r="0.5"/>
          <circle cx="7" cy="2" r="0.5"/>
          <circle cx="11" cy="2" r="0.5"/>
          <circle cx="15" cy="2" r="0.5"/>
          <circle cx="19" cy="2" r="0.5"/>
          <circle cx="5" cy="4" r="0.5"/>
          <circle cx="9" cy="4" r="0.5"/>
          <circle cx="13" cy="4" r="0.5"/>
          <circle cx="17" cy="4" r="0.5"/>
          <circle cx="21" cy="4" r="0.5"/>
          <circle cx="3" cy="6" r="0.5"/>
          <circle cx="7" cy="6" r="0.5"/>
          <circle cx="11" cy="6" r="0.5"/>
          <circle cx="15" cy="6" r="0.5"/>
          <circle cx="19" cy="6" r="0.5"/>
          <circle cx="5" cy="8" r="0.5"/>
          <circle cx="9" cy="8" r="0.5"/>
          <circle cx="13" cy="8" r="0.5"/>
          <circle cx="17" cy="8" r="0.5"/>
          <circle cx="21" cy="8" r="0.5"/>
          <circle cx="3" cy="10" r="0.5"/>
          <circle cx="7" cy="10" r="0.5"/>
          <circle cx="11" cy="10" r="0.5"/>
          <circle cx="15" cy="10" r="0.5"/>
          <circle cx="19" cy="10" r="0.5"/>
          <circle cx="5" cy="12" r="0.5"/>
          <circle cx="9" cy="12" r="0.5"/>
          <circle cx="13" cy="12" r="0.5"/>
          <circle cx="17" cy="12" r="0.5"/>
          <circle cx="21" cy="12" r="0.5"/>
        </g>
      </svg>
    ), available: true },
    { id: 'chicago', name: 'Chicago', country: 'USA', flag: (
      <svg className="w-6 h-4" viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
        <rect width="60" height="30" fill="#B22234"/>
        <rect width="60" height="2.31" y="2.31" fill="white"/>
        <rect width="60" height="2.31" y="6.92" fill="white"/>
        <rect width="60" height="2.31" y="11.54" fill="white"/>
        <rect width="60" height="2.31" y="16.15" fill="white"/>
        <rect width="60" height="2.31" y="20.77" fill="white"/>
        <rect width="60" height="2.31" y="25.38" fill="white"/>
        <rect width="24" height="15" fill="#3C3B6E"/>
        <g fill="white">
          <circle cx="3" cy="2" r="0.5"/>
          <circle cx="7" cy="2" r="0.5"/>
          <circle cx="11" cy="2" r="0.5"/>
          <circle cx="15" cy="2" r="0.5"/>
          <circle cx="19" cy="2" r="0.5"/>
          <circle cx="5" cy="4" r="0.5"/>
          <circle cx="9" cy="4" r="0.5"/>
          <circle cx="13" cy="4" r="0.5"/>
          <circle cx="17" cy="4" r="0.5"/>
          <circle cx="21" cy="4" r="0.5"/>
          <circle cx="3" cy="6" r="0.5"/>
          <circle cx="7" cy="6" r="0.5"/>
          <circle cx="11" cy="6" r="0.5"/>
          <circle cx="15" cy="6" r="0.5"/>
          <circle cx="19" cy="6" r="0.5"/>
          <circle cx="5" cy="8" r="0.5"/>
          <circle cx="9" cy="8" r="0.5"/>
          <circle cx="13" cy="8" r="0.5"/>
          <circle cx="17" cy="8" r="0.5"/>
          <circle cx="21" cy="8" r="0.5"/>
          <circle cx="3" cy="10" r="0.5"/>
          <circle cx="7" cy="10" r="0.5"/>
          <circle cx="11" cy="10" r="0.5"/>
          <circle cx="15" cy="10" r="0.5"/>
          <circle cx="19" cy="10" r="0.5"/>
          <circle cx="5" cy="12" r="0.5"/>
          <circle cx="9" cy="12" r="0.5"/>
          <circle cx="13" cy="12" r="0.5"/>
          <circle cx="17" cy="12" r="0.5"/>
          <circle cx="21" cy="12" r="0.5"/>
        </g>
      </svg>
    ), available: true },
    { id: 'los-angeles', name: 'Los Angeles', country: 'USA', flag: (
      <svg className="w-6 h-4" viewBox="0 0 60 30" xmlns="http://www.w3.org/2000/svg">
        <rect width="60" height="30" fill="#B22234"/>
        <rect width="60" height="2.31" y="2.31" fill="white"/>
        <rect width="60" height="2.31" y="6.92" fill="white"/>
        <rect width="60" height="2.31" y="11.54" fill="white"/>
        <rect width="60" height="2.31" y="16.15" fill="white"/>
        <rect width="60" height="2.31" y="20.77" fill="white"/>
        <rect width="60" height="2.31" y="25.38" fill="white"/>
        <rect width="24" height="15" fill="#3C3B6E"/>
        <g fill="white">
          <circle cx="3" cy="2" r="0.5"/>
          <circle cx="7" cy="2" r="0.5"/>
          <circle cx="11" cy="2" r="0.5"/>
          <circle cx="15" cy="2" r="0.5"/>
          <circle cx="19" cy="2" r="0.5"/>
          <circle cx="5" cy="4" r="0.5"/>
          <circle cx="9" cy="4" r="0.5"/>
          <circle cx="13" cy="4" r="0.5"/>
          <circle cx="17" cy="4" r="0.5"/>
          <circle cx="21" cy="4" r="0.5"/>
          <circle cx="3" cy="6" r="0.5"/>
          <circle cx="7" cy="6" r="0.5"/>
          <circle cx="11" cy="6" r="0.5"/>
          <circle cx="15" cy="6" r="0.5"/>
          <circle cx="19" cy="6" r="0.5"/>
          <circle cx="5" cy="8" r="0.5"/>
          <circle cx="9" cy="8" r="0.5"/>
          <circle cx="13" cy="8" r="0.5"/>
          <circle cx="17" cy="8" r="0.5"/>
          <circle cx="21" cy="8" r="0.5"/>
          <circle cx="3" cy="10" r="0.5"/>
          <circle cx="7" cy="10" r="0.5"/>
          <circle cx="11" cy="10" r="0.5"/>
          <circle cx="15" cy="10" r="0.5"/>
          <circle cx="19" cy="10" r="0.5"/>
          <circle cx="5" cy="12" r="0.5"/>
          <circle cx="9" cy="12" r="0.5"/>
          <circle cx="13" cy="12" r="0.5"/>
          <circle cx="17" cy="12" r="0.5"/>
          <circle cx="21" cy="12" r="0.5"/>
        </g>
      </svg>
    ), available: false }
  ]

  const operatingSystems = [
    { id: 'debian', name: 'Debian', version: 'Debian 12', icon: (
      <img src="/images/dabian.png" alt="Debian" className="w-8 h-8 object-contain" />
    ), color: 'bg-red-50 border-red-200' },
    { id: 'ubuntu', name: 'Ubuntu', version: `Ubuntu ${config.ubuntuVersion}`, icon: (
      <img src="/images/ubuntu.png" alt="Ubuntu" className="w-8 h-8 object-contain" />
    ), color: 'bg-orange-50 border-orange-200', hasVersions: true },
    { id: 'centos', name: 'CentOS', version: 'CentOS 7', icon: (
      <img src="/images/CentOS.png" alt="CentOS" className="w-8 h-8 object-contain" />
    ), color: 'bg-purple-50 border-purple-200' },
    { id: 'almalinux', name: 'AlmaLinux', version: `AlmaLinux ${config.almaVersion}`, icon: (
      <img src="/images/AlmaLinux.png" alt="AlmaLinux" className="w-8 h-8 object-contain" />
    ), color: 'bg-blue-50 border-blue-200', hasVersions: true },
    { id: 'windows', name: 'Windows', version: `Windows Server ${config.windowsVersion}`, icon: (
      <img src="/images/Windows.png" alt="Windows" className="w-8 h-8 object-contain" />
    ), color: 'bg-blue-50 border-blue-200', hasVersions: true },
    { id: 'custom', name: 'Custom Template', version: '', icon: (
       <svg className="w-8 h-8" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
         <rect width="100" height="100" rx="15" fill="#6B7280"/>
         <path d="M50 20L60 40H80L65 55L70 75L50 65L30 75L35 55L20 40H40L50 20z" fill="#FFFFFF"/>
         <circle cx="50" cy="50" r="8" fill="#6B7280"/>
       </svg>
     ), color: 'bg-gray-50 border-gray-200', available: false }
  ]

  const currentPlan = serverPlans[config.plan as keyof typeof serverPlans]
  const basePrice = currentPlan.price
  const setupFee = 0
  const dedicatedCPUPrice = config.dedicatedCPU ? 40 : 0
  const ipv4Price = config.additionalIPv4 * 4 // $4 per additional IPv4
  const totalPrice = (basePrice + dedicatedCPUPrice + ipv4Price) * config.quantity

  const addSshKey = () => {
    if (newSshKey.trim()) {
      updateConfig({ sshKeys: [...config.sshKeys, newSshKey.trim()] })
      setNewSshKey('')
    }
  }

  const removeSshKey = (index: number) => {
    updateConfig({ sshKeys: config.sshKeys.filter((_, i) => i !== index) })
  }

  const validateSshKey = (key: string): boolean => {
    const sshKeyRegex = /^(ssh-rsa|ssh-ed25519|ecdsa-sha2-nistp256|ecdsa-sha2-nistp384|ecdsa-sha2-nistp521)\s+[A-Za-z0-9+/]+[=]{0,3}(\s+.*)?$/
    return sshKeyRegex.test(key.trim())
  }

  const handleSshKeyChange = (value: string) => {
    setSshPublicKey(value)
    if (value.trim() && !validateSshKey(value)) {
      setSshKeyError('Invalid SSH public key format')
    } else {
      setSshKeyError('')
    }
  }

  const handleSshSave = () => {
    if (sshTitle.trim() && sshPublicKey.trim() && !sshKeyError) {
      updateConfig({ sshKeys: [...config.sshKeys, `${sshTitle}: ${sshPublicKey}`] })
      setSshTitle('')
      setSshPublicKey('')
      setSshKeyError('')
      setShowSshDialog(false)
    }
  }

  const handleSshCancel = () => {
    setSshTitle('')
    setSshPublicKey('')
    setSshKeyError('')
    setShowSshDialog(false)
  }

  const handleHostnameChange = (value: string) => {
    updateConfig({ hostname: value })
    if (value.trim()) {
      setHostnameError('')
    } else {
      setHostnameError('Hostname is required')
    }
  }

  const validateHostname = () => {
    if (!config.hostname.trim()) {
      setHostnameError('Hostname is required')
      return false
    }
    setHostnameError('')
    return true
  }

  // Handle navigation to checkout with validation
  const handleContinueToCheckout = () => {
    if (!isConfigValid()) {
      setHostnameError('Hostname is required')
      return
    }
    router.push('/checkout')
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-green-600/5" />
      <div className="absolute top-1/4 right-1/3 w-96 h-96 bg-green-500/8 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-green-600/6 rounded-full blur-2xl animate-pulse delay-1000" />
      <div className="absolute top-1/2 left-1/6 w-64 h-64 bg-green-400/6 rounded-full blur-2xl animate-pulse delay-500" />
      <div className="absolute top-3/4 right-1/6 w-72 h-72 bg-green-700/5 rounded-full blur-3xl animate-pulse delay-1500" />
      
      <div className="relative z-10">
        {/* Header */}
        <header className="bg-card/50 backdrop-blur-xl border-b border-border/50 px-6 py-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                <ArrowLeft className="w-4 h-4" />
                <span className="text-sm font-medium">Back to Home</span>
              </Link>
              <Separator orientation="vertical" className="h-6" />
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold">Configure Server</h1>
              </div>
            </div>

          </div>
        </header>

        <div className="max-w-7xl mx-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Configuration */}
            <div className="lg:col-span-2 space-y-6">
              {/* Server Plan */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <Card className="bg-card/50 backdrop-blur-xl border-border shadow-2xl">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Server className="w-5 h-5" />
                          {currentPlan.name}
                        </CardTitle>
                        <CardDescription>High-performance VPS server</CardDescription>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setShowSpecs(!showSpecs)}
                      >
                        {showSpecs ? 'Hide Specs' : 'Show Specs'}
                      </Button>
                    </div>
                  </CardHeader>
                  {showSpecs && (
                    <CardContent>
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-2"
                      >
                        <div className="flex items-center gap-2 text-sm">
                          <Cpu className="w-4 h-4 text-muted-foreground" />
                          <span>{currentPlan.specs.cpu}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <MemoryStick className="w-4 h-4 text-muted-foreground" />
                          <span>{currentPlan.specs.ram}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <HardDrive className="w-4 h-4 text-muted-foreground" />
                          <span>{currentPlan.specs.storage}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Network className="w-4 h-4 text-muted-foreground" />
                          <span>{currentPlan.specs.bandwidth}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Zap className="w-4 h-4 text-green-600" />
                          <span className="text-green-600">{currentPlan.specs.activation}</span>
                        </div>
                      </motion.div>
                    </CardContent>
                  )}
                </Card>
              </motion.div>

              {/* Configure Service */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <Card className="bg-card/50 backdrop-blur-xl border-border shadow-2xl">
                  <CardHeader>
                    <CardTitle>Configure Service</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6 overflow-visible">
                    {/* Hostname */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="hostname">Hostname *</Label>
                        <Input
                          id="hostname"
                          placeholder="Enter hostname (required)"
                          value={config.hostname}
                          onChange={(e) => handleHostnameChange(e.target.value)}
                          onBlur={validateHostname}
                          className={`transition-all duration-200 focus:ring-2 ${
                            hostnameError 
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-red-500/10' 
                              : 'focus:ring-primary/20'
                          }`}
                          required
                        />
                        {hostnameError && (
                          <div className="text-xs text-red-600 flex items-center gap-1">
                            <X className="w-3 h-3" />
                            {hostnameError}
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="billing">Billing Cycle</Label>
                        <select
                          id="billing"
                          value={config.billingCycle}
                          onChange={(e) => updateConfig({ billingCycle: e.target.value })}
                          className="w-full px-3 py-2 border rounded-md bg-background transition-all duration-200 focus:ring-2 focus:ring-green-500/20"
                        >
                          <option value="monthly">${currentPlan.price.toFixed(2)} USD Monthly</option>
                          <option value="quarterly">${(currentPlan.price * 3 * 0.95).toFixed(2)} USD Quarterly (5% off)</option>
                          <option value="annually">${(currentPlan.price * 12 * 0.85).toFixed(2)} USD Annually (15% off)</option>
                        </select>
                      </div>
                    </div>

                    {/* Location */}
                    <div className="space-y-3">
                      <Label>Location</Label>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {locations.map((location) => (
                          <motion.div
                            key={location.id}
                            whileHover={{ scale: location.available ? 1.02 : 1 }}
                            whileTap={{ scale: location.available ? 0.98 : 1 }}
                          >
                            <button
                              onClick={() => location.available && updateConfig({ location: location.id })}
                              disabled={!location.available}
                              className={`w-full p-4 border-2 rounded-lg transition-all duration-200 min-h-[80px] ${
                                config.location === location.id
                                  ? 'border-green-500 bg-green-500/10 shadow-md'
                                  : location.available
                                  ? 'border-border hover:border-green-300 hover:bg-green-500/5'
                                  : 'border-border bg-muted cursor-not-allowed opacity-50'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div className="flex-shrink-0">{location.flag}</div>
                                <div className="text-left flex-1">
                                  <p className="font-medium">{location.name}</p>
                                </div>
                                <div className="flex items-center">
                                  {config.location === location.id && (
                                    <Check className="w-5 h-5 text-green-600" />
                                  )}
                                  {!location.available && (
                                    <Badge variant="outline" className="text-xs">Unavailable</Badge>
                                  )}
                                </div>
                              </div>
                            </button>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Distribution */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle>Distribution</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6 overflow-visible">
                    {/* Standard Operating Systems */}
                    <div className="space-y-3">
                      <Label>Standard Operating Systems</Label>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
                        {operatingSystems.filter(os => os.id !== 'custom').map((os) => (
                          <motion.div
                            key={os.id}
                            whileHover={{ scale: os.available !== false ? 1.02 : 1 }}
                            whileTap={{ scale: os.available !== false ? 0.98 : 1 }}
                            className="relative"
                          >
                            <button
                              onClick={(e) => {
                                e.preventDefault()
                                if (os.available !== false) {
                                  if (os.id === 'ubuntu') {
                                    setShowUbuntuDropdown(!showUbuntuDropdown)
                                    setShowAlmaDropdown(false)
                                    setShowWindowsDropdown(false)
                                    updateConfig({ os: 'ubuntu' })
                                  } else if (os.id === 'almalinux') {
                                    setShowAlmaDropdown(!showAlmaDropdown)
                                    setShowUbuntuDropdown(false)
                                    setShowWindowsDropdown(false)
                                    updateConfig({ os: 'almalinux' })
                                  } else if (os.id === 'windows') {
                                    setShowWindowsDropdown(!showWindowsDropdown)
                                    setShowUbuntuDropdown(false)
                                    setShowAlmaDropdown(false)
                                    updateConfig({ os: 'windows' })
                                  } else {
                                    setShowUbuntuDropdown(false)
                                    setShowAlmaDropdown(false)
                                    setShowWindowsDropdown(false)
                                    updateConfig({ os: os.id })
                                  }
                                }
                              }}
                              disabled={os.available === false}
                              className={`w-full p-4 border-2 rounded-lg transition-all duration-200 min-h-[100px] relative ${
                                config.os === os.id
                                  ? 'border-green-500 bg-green-500/10 shadow-md'
                                  : os.available !== false
                                  ? 'border-border hover:border-green-300 hover:bg-green-500/5'
                                  : 'border-border bg-muted cursor-not-allowed opacity-50'
                              }`}
                            >
                              <div className="flex flex-col items-center justify-center gap-2 h-full">
                                <div className="flex-shrink-0">{os.icon}</div>
                                <div className="text-center">
                                  <p className="font-medium flex items-center gap-1 justify-center">
                                    {os.name}
                                    {os.hasVersions && (
                                      <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${
                                        showUbuntuDropdown && config.os === os.id ? 'rotate-180' : ''
                                      }`} />
                                    )}
                                  </p>
                                  {os.version && (
                                    <p className="text-xs text-muted-foreground">{os.version}</p>
                                  )}
                                </div>
                                {config.os === os.id && (
                                  <Check className="w-4 h-4 text-green-600 absolute top-2 right-2" />
                                )}
                              </div>
                            </button>
                            
                            {/* Ubuntu Version Dropdown */}
                            {os.id === 'ubuntu' && showUbuntuDropdown && config.os === 'ubuntu' && (
                              <motion.div
                                  ref={dropdownRef}
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: 10 }}
                                  transition={{ duration: 0.15, ease: 'easeOut' }}
                                  className="absolute bottom-full left-0 right-0 mb-1 bg-gradient-to-br from-black via-gray-900 to-green-900/30 border border-green-500/30 rounded-md shadow-lg z-50 overflow-hidden"
                              >
                                {ubuntuVersions.map((version, index) => (
                                  <button
                                     key={version.id}
                                     onClick={(e) => {
                                       e.preventDefault()
                                       e.stopPropagation()
                                       updateConfig({ ubuntuVersion: version.id })
                                       setShowUbuntuDropdown(false)
                                     }}
                                     className={`w-full px-3 py-2 text-left hover:bg-green-500/20 transition-colors duration-150 flex items-center gap-2 text-white ${
                                       config.ubuntuVersion === version.id ? 'bg-green-500/30 text-green-400' : ''
                                     } ${index !== ubuntuVersions.length - 1 ? 'border-b border-green-500/20' : ''}`}
                                   >
                                    <img src="/images/ubuntu.png" alt="Ubuntu" className="w-4 h-4 object-contain flex-shrink-0" />
                                    <div className="flex-1">
                                      <p className="font-medium text-sm">{version.name}</p>
                                      <p className="text-xs text-muted-foreground">{version.description}</p>
                                    </div>
                                    {config.ubuntuVersion === version.id && (
                                       <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                                     )}
                                  </button>
                                ))}
                              </motion.div>
                            )}
                            
                            {/* AlmaLinux Version Dropdown */}
                             {os.id === 'almalinux' && showAlmaDropdown && config.os === 'almalinux' && (
                               <motion.div
                                 ref={dropdownRef}
                                 initial={{ opacity: 0, y: -10 }}
                                 animate={{ opacity: 1, y: 0 }}
                                 exit={{ opacity: 0, y: -10 }}
                                 transition={{ duration: 0.15, ease: 'easeOut' }}
                                 className="absolute top-full left-0 right-0 mt-1 bg-gradient-to-br from-black via-gray-900 to-green-900/30 border border-green-500/30 rounded-md shadow-lg z-50 overflow-hidden"
                              >
                                {almaVersions.map((version, index) => (
                                  <button
                                     key={version.id}
                                     onClick={(e) => {
                                        e.preventDefault()
                                        e.stopPropagation()
                                        updateConfig({ almaVersion: version.id })
                                        setShowAlmaDropdown(false)
                                      }}
                                      className={`w-full px-3 py-2 text-left hover:bg-green-500/20 transition-colors duration-150 flex items-center gap-2 text-white ${
                                        config.almaVersion === version.id ? 'bg-green-500/30 text-green-400' : ''
                                      } ${index !== almaVersions.length - 1 ? 'border-b border-green-500/20' : ''}`}
                                   >
                                    <img src="/images/AlmaLinux.png" alt="AlmaLinux" className="w-4 h-4 object-contain flex-shrink-0" />
                                    <div className="flex-1">
                                      <p className="font-medium text-sm">{version.name}</p>
                                      <p className="text-xs text-muted-foreground">{version.description}</p>
                                    </div>
                                    {config.almaVersion === version.id && (
                                      <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                                    )}
                                  </button>
                                ))}
                              </motion.div>
                             )}
                             
                             {/* Windows Version Dropdown */}
                             {os.id === 'windows' && showWindowsDropdown && config.os === 'windows' && (
                               <motion.div
                                 ref={dropdownRef}
                                 initial={{ opacity: 0, y: -10 }}
                                 animate={{ opacity: 1, y: 0 }}
                                 exit={{ opacity: 0, y: -10 }}
                                 transition={{ duration: 0.15, ease: 'easeOut' }}
                                 className="absolute top-full left-0 right-0 mt-1 bg-gradient-to-br from-black via-gray-900 to-green-900/30 border border-green-500/30 rounded-md shadow-lg z-50 overflow-hidden"
                               >
                                 {windowsVersions.map((version, index) => (
                                   <button
                                      key={version.id}
                                      onClick={(e) => {
                                        e.preventDefault()
                                        e.stopPropagation()
                                        updateConfig({ windowsVersion: version.id })
                                        setShowWindowsDropdown(false)
                                      }}
                                      className={`w-full px-3 py-2 text-left hover:bg-green-500/20 transition-colors duration-150 flex items-center gap-2 text-white ${
                                        config.windowsVersion === version.id ? 'bg-green-500/30 text-green-400' : ''
                                      } ${index !== windowsVersions.length - 1 ? 'border-b border-green-500/20' : ''}`}
                                    >
                                     <img src="/images/Windows.png" alt="Windows" className="w-4 h-4 object-contain flex-shrink-0" />
                                     <div className="flex-1">
                                       <p className="font-medium text-sm">{version.name}</p>
                                       <p className="text-xs text-muted-foreground">{version.description}</p>
                                     </div>
                                     {config.windowsVersion === version.id && (
                                          <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                                        )}
                                   </button>
                                 ))}
                               </motion.div>
                             )}
                          </motion.div>
                        ))}
                      </div>
                    </div>

                    {/* Custom Template */}
                    <div className="space-y-3">
                      <div className="p-4 border-2 border-dashed border-border rounded-lg bg-muted/50 min-h-[100px] flex items-center justify-center">
                        <div className="flex flex-col items-center justify-center gap-2 text-center">
                           <svg className="w-8 h-8" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                              <rect width="100" height="100" rx="15" fill="#6B7280"/>
                              <path d="M50 20L60 40H80L65 55L70 75L50 65L30 75L35 55L20 40H40L50 20z" fill="#FFFFFF"/>
                              <circle cx="50" cy="50" r="8" fill="#6B7280"/>
                            </svg>
                           <div>
                             <p className="font-medium text-muted-foreground">Custom Template</p>
                             <Badge variant="outline" className="text-xs mt-1">Unavailable</Badge>
                           </div>
                         </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Extra Options */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              >
                <Card className="bg-card/50 backdrop-blur-xl border-border shadow-2xl">
                  <CardHeader>
                    <CardTitle>Extra</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* SSH Keys */}
                    <div className="space-y-3">
                      <Label>SSH Keys (Optional)</Label>
                      <Dialog open={showSshDialog} onOpenChange={setShowSshDialog}>
                        <DialogTrigger asChild>
                          <div className="border-2 border-dashed border-green-500/30 rounded-lg p-6 bg-gradient-to-br from-black via-gray-900 to-green-900/20 cursor-pointer hover:bg-gradient-to-br hover:from-black hover:via-gray-800 hover:to-green-900/30 transition-all duration-200">
                            <div className="text-center">
                              <Plus className="w-8 h-8 text-green-400 mx-auto mb-2" />
                              <p className="text-sm font-medium mb-4 text-white">Add SSH Key</p>
                            </div>
                          </div>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md bg-gradient-to-br from-black via-gray-900 to-green-900/20 border-green-500/30">
                          <DialogHeader>
                            <DialogTitle className="text-white">Add SSH Key</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label className="text-white">Title</Label>
                              <Input
                                placeholder="e.g. Laptop"
                                value={sshTitle}
                                onChange={(e) => setSshTitle(e.target.value)}
                                className="bg-black/50 border-green-500/30 text-white placeholder:text-gray-400"
                              />
                            </div>
                            <div className="space-y-2">
                               <Label className="text-white">Public Key</Label>
                               <Textarea
                                 placeholder="ssh-ed25519 AAAA... user@host"
                                 value={sshPublicKey}
                                 onChange={(e) => handleSshKeyChange(e.target.value)}
                                 className={`bg-black/50 text-white placeholder:text-gray-400 min-h-[100px] resize-none ${
                                   sshKeyError ? 'border-red-500' : 'border-green-500/30'
                                 }`}
                               />
                               {sshKeyError ? (
                                 <p className="text-xs text-red-400">{sshKeyError}</p>
                               ) : (
                                 <p className="text-xs text-green-400">Accepted: ssh-ed25519, ssh-rsa, ecdsa-sha2-nistp256/384/521</p>
                               )}
                             </div>
                            <div className="flex gap-2 pt-4">
                              <Button
                                 onClick={handleSshSave}
                                 disabled={!sshTitle.trim() || !sshPublicKey.trim() || !!sshKeyError}
                                 className="bg-red-500 hover:bg-red-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                               >
                                 Save
                               </Button>
                              <Button
                                variant="outline"
                                onClick={handleSshCancel}
                                className="border-green-500/30 text-white hover:bg-green-500/20"
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                      
                      {/* Display added SSH keys */}
                      {config.sshKeys.length > 0 && (
                        <div className="space-y-2">
                          {config.sshKeys.map((key, index) => (
                            <div key={index} className="flex items-center gap-2 p-3 bg-gradient-to-br from-black via-gray-900 to-green-900/20 border border-green-500/30 rounded-lg">
                              <Key className="w-4 h-4 text-green-400 flex-shrink-0" />
                              <span className="text-sm font-mono flex-1 truncate text-white">
                                {key.length > 60 ? `${key.substring(0, 60)}...` : key}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeSshKey(index)}
                                className="text-red-400 hover:text-red-300 hover:bg-red-500/20"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Additional IPv4 Addresses */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Label>Additional IPv4 Addresses</Label>
                          <div className="relative group">
                            <div className="w-4 h-4 bg-gray-600 rounded-full flex items-center justify-center text-white text-xs cursor-help">
                              ?
                            </div>
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gradient-to-br from-black via-gray-900 to-green-900/20 text-white text-xs rounded-lg border border-green-500/30 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                              Each VPS includes 1 IPv4 address<br />and can have up to 4 additional IPv4<br />addresses.
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={config.additionalIPv4}
                            onChange={(e) => updateConfig({ additionalIPv4: Number(e.target.value) })}
                            className="px-3 py-2 border border-primary/20 rounded bg-card/30 backdrop-blur-sm text-foreground text-sm min-w-[140px] focus:outline-none focus:ring-2 focus:ring-primary/50"
                          >
                            <option value={0} className="bg-background text-foreground">0</option>
                            <option value={1} className="bg-background text-foreground">1 - $4.00 USD</option>
                            <option value={2} className="bg-background text-foreground">2 - $8.00 USD</option>
                            <option value={3} className="bg-background text-foreground">3 - $12.00 USD</option>
                            <option value={4} className="bg-background text-foreground">4 - $16.00 USD</option>
                          </select>
                        </div>
                      </div>
                      {config.additionalIPv4 > 0 && (
                        <div className="text-xs text-primary">
                          ${(config.additionalIPv4 * 4).toFixed(2)} USD monthly
                        </div>
                      )}
                    </div>

                    {/* Additional Options */}
                    <div className="space-y-4">
                      <Label>Additional options</Label>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              id="dedicated-cpu"
                              checked={config.dedicatedCPU}
                              onChange={(e) => updateConfig({ dedicatedCPU: e.target.checked })}
                              className="rounded"
                            />
                            <div className="flex items-center gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <Label htmlFor="dedicated-cpu" className="font-medium cursor-pointer">
                                    Dedicated CPU Usage
                                  </Label>
                                  <div className="relative group">
                                    <div className="w-4 h-4 bg-gray-600 rounded-full flex items-center justify-center text-white text-xs cursor-help">
                                      ?
                                    </div>
                                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-card/90 backdrop-blur-sm text-foreground text-xs rounded-lg border border-primary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 shadow-lg">
                                      Fair share CPU usage is included<br />with our virtual servers. You must<br />select this option if you plan to run<br />very CPU intensive applications.
                                    </div>
                                  </div>
                                </div>
                                <p className="text-sm text-muted-foreground">Guaranteed CPU resources</p>
                              </div>
                            </div>
                          </div>
                          <span className="text-sm font-medium text-red-600">$40.00 USD monthly</span>
                        </div>
                        
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              id="ipv6-subnet"
                              checked={config.ipv6Subnet}
                              onChange={(e) => updateConfig({ ipv6Subnet: e.target.checked })}
                              className="rounded"
                            />
                            <div>
                              <Label htmlFor="ipv6-subnet" className="font-medium cursor-pointer">
                                IPv6 /64 Subnet
                              </Label>
                              <p className="text-sm text-muted-foreground">IPv6 network allocation</p>
                            </div>
                          </div>
                          <span className="text-sm font-medium text-green-600">Free</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Order Summary */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="lg:col-span-1"
            >
              <div className="sticky top-6">
                <Card className="bg-card/50 backdrop-blur-xl border-border shadow-2xl">
                  <CardHeader>
                    <CardTitle>Order Summary</CardTitle>
                    <CardDescription>
                      Review your VPS configuration
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold text-foreground">{currentPlan.name}</h3>
                          <p className="text-sm text-muted-foreground capitalize">{config.billingCycle} billing</p>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">${config.basePrice.toFixed(2)} USD</div>
                          <div className="text-sm text-muted-foreground">per month</div>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-medium text-sm text-muted-foreground">Configuration:</h4>
                        <ul className="space-y-1">
                          <li className="text-sm text-muted-foreground flex items-center gap-2">
                            <CheckCircle className="w-3 h-3 text-green-500" />
                            Operating System: {operatingSystems.find(os => os.id === config.os)?.name}
                          </li>
                          <li className="text-sm text-muted-foreground flex items-center gap-2">
                            <CheckCircle className="w-3 h-3 text-green-500" />
                            Additional IPv4 Addresses: {config.additionalIPv4}
                          </li>
                          <li className="text-sm text-muted-foreground flex items-center gap-2">
                            <CheckCircle className="w-3 h-3 text-green-500" />
                            Region: {locations.find(loc => loc.id === config.location)?.name}
                          </li>
                        </ul>
                      </div>
                    </div>
                    
                    <div className="border-t pt-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Setup Fees:</span>
                        <span>$0.00 USD</span>
                      </div>
                      {config.dedicatedCPU && (
                        <div className="flex justify-between text-sm">
                          <span>Dedicated CPU Usage</span>
                          <span>$40.00 USD</span>
                        </div>
                      )}
                      {config.additionalIPv4 > 0 && (
                        <div className="flex justify-between text-sm">
                          <span>Additional IPv4 ({config.additionalIPv4})</span>
                          <span>${(config.additionalIPv4 * 4).toFixed(2)} USD</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm">
                        <span>Monthly:</span>
                        <span>${totalPrice.toFixed(2)} USD</span>
                      </div>
                      <div className="flex justify-between font-semibold text-lg border-t pt-2">
                        <span>Total</span>
                        <span className="text-primary">${totalPrice.toFixed(2)} USD</span>
                      </div>
                    </div>

                    {/* Quantity Selector */}
                    <div className="flex items-center justify-center gap-4 py-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateConfig({ quantity: Math.max(1, config.quantity - 1) })}
                        disabled={config.quantity <= 1}
                        className="h-8 w-8 p-0"
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="text-xl font-bold w-8 text-center">{config.quantity}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateConfig({ quantity: config.quantity + 1 })}
                        className="h-8 w-8 p-0"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">
                        ${config.totalPrice.toFixed(2)} USD
                      </div>
                      <p className="text-sm text-muted-foreground">Total Due Today</p>
                    </div>

                    <Button 
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-3 transition-all duration-300" 
                      size="lg"
                      onClick={handleContinueToCheckout}
                    >
                      <div className="flex items-center gap-2">
                        <Lock className="w-4 h-4" />
                        Continue
                      </div>
                    </Button>
                    
                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Shield className="w-3 h-3" />
                      <span>Secured by 256-bit SSL encryption</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}