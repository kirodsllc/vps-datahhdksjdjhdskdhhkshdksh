'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useServerConfig, getOSDisplayName, getLocationDisplayName } from '@/contexts/ServerConfigContext'
import { useConfetti } from '@/components/confetti'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { ArrowLeft, CreditCard, Shield, Lock, CheckCircle, Key, Copy, RefreshCw, X, Upload, FileImage } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { FooterSection } from '@/components/footer-section'

export default function CheckoutPage() {
  const { config } = useServerConfig()
  const { triggerConfetti } = useConfetti()
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [isDashboardLoading, setIsDashboardLoading] = useState(false)
  const [billingInfo, setBillingInfo] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  })
  const [cardInfo, setCardInfo] = useState({
    transactionId: ''
  })
  const [isProcessing, setIsProcessing] = useState(false)
  const [orderComplete, setOrderComplete] = useState(false)
  const [agreeToTerms, setAgreeToTerms] = useState(false)
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false)
  const [generatedPassword, setGeneratedPassword] = useState('')
  const [passwordLength, setPasswordLength] = useState(12)
  const [showCopyNotification, setShowCopyNotification] = useState(false)
  const [showMobileCopyNotification, setShowMobileCopyNotification] = useState(false)
  const [uploadedReceipt, setUploadedReceipt] = useState<File | null>(null)
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<{code: string, discount: number} | null>(null)
  const [couponError, setCouponError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{[key: string]: string}>({})

  // Dynamic order data from server configuration context
  const orderData = {
    plan: config.plan === 'DW-16G' ? 'Professional VPS' : 'Basic VPS',
    price: config.basePrice,
    billing: config.billingCycle,
    hostname: config.hostname,
    location: getLocationDisplayName(config.location),
    os: getOSDisplayName(config),
    quantity: config.quantity,
    additionalIPv4: config.additionalIPv4,
    dedicatedCPU: config.dedicatedCPU,
    ipv6Subnet: config.ipv6Subnet,
    sshKeys: config.sshKeys,
    features: [
      config.plan === 'DW-16G' ? '4 CPU Cores' : '2 CPU Cores',
      config.plan === 'DW-16G' ? '8GB RAM' : '4GB RAM',
      config.plan === 'DW-16G' ? '160GB SSD Storage' : '80GB SSD Storage',
      config.plan === 'DW-16G' ? '5TB Bandwidth' : '2TB Bandwidth',
      '24/7 Support'
    ],
    subtotal: config.totalPrice,
    tax: config.totalPrice * 0.08, // 8% tax
    total: config.totalPrice * 1.08
  }

  const handleInputChange = (field: string, value: string) => {
    setBillingInfo(prev => ({ ...prev, [field]: value }))
    
    // Clear field error when user starts typing
    if (fieldErrors[field]) {
      setFieldErrors(prev => ({ ...prev, [field]: '' }))
    }
    
    // Real-time password matching validation
    if (field === 'password' || field === 'confirmPassword') {
      const updatedBillingInfo = { ...billingInfo, [field]: value }
      const password = updatedBillingInfo.password
      const confirmPassword = updatedBillingInfo.confirmPassword
      
      // Only validate if both fields have content
      if (password && confirmPassword) {
        if (password !== confirmPassword) {
          setFieldErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }))
        } else {
          // Clear error when passwords match
          setFieldErrors(prev => ({ ...prev, confirmPassword: '' }))
        }
      } else {
        // Clear error if either field is empty
        setFieldErrors(prev => ({ ...prev, confirmPassword: '' }))
      }
    }
  }

  const handleCardChange = (field: string, value: string) => {
    setCardInfo(prev => ({ ...prev, [field]: value }))
    // Clear field error when user starts typing
    if (fieldErrors[field]) {
      setFieldErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  const generatePassword = () => {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?'
    let password = ''
    for (let i = 0; i < passwordLength; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length))
    }
    setGeneratedPassword(password)
  }

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generatedPassword)
      setShowCopyNotification(true)
      setTimeout(() => setShowCopyNotification(false), 2000)
    } catch (err) {
      console.error('Failed to copy password:', err)
    }
  }

  const copyToClipboardAndInsert = () => {
    handleInputChange('password', generatedPassword)
    handleInputChange('confirmPassword', generatedPassword)
    setIsPasswordDialogOpen(false)
  }

  const copyMobileNumber = async () => {
    try {
      await navigator.clipboard.writeText('03145261832')
      setShowMobileCopyNotification(true)
      setTimeout(() => setShowMobileCopyNotification(false), 2000)
    } catch (err) {
      console.error('Failed to copy mobile number:', err)
    }
  }

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type (images only)
      if (file.type.startsWith('image/')) {
        setUploadedReceipt(file)
      } else {
        alert('Please upload an image file (PNG, JPG, etc.)')
        e.target.value = ''
      }
    }
  }

  const applyCoupon = () => {
    // Clear any previous errors
    setCouponError('')
    
    // Sample coupon codes for demonstration
    const validCoupons = {
      'SAVE10': { discount: 10, type: 'percentage' },
      'WELCOME5': { discount: 5, type: 'fixed' },
      'NEWUSER': { discount: 15, type: 'percentage' },
      'FREE': { discount: 100, type: 'percentage' }
    }
    
    const coupon = validCoupons[couponCode.toUpperCase() as keyof typeof validCoupons]
    if (coupon) {
      const discountAmount = coupon.type === 'percentage' 
        ? (orderData.total * coupon.discount) / 100
        : coupon.discount
      
      setAppliedCoupon({
        code: couponCode.toUpperCase(),
        discount: discountAmount
      })
    } else {
      setCouponError('Invalid coupon code')
    }
  }

  const removeCoupon = () => {
    setAppliedCoupon(null)
    setCouponCode('')
    setCouponError('')
  }

  const handleCouponCodeChange = (value: string) => {
    setCouponCode(value)
    // Clear error when user starts typing
    if (couponError) {
      setCouponError('')
    }
  }

  const validateForm = () => {
    const errors: {[key: string]: string} = {}
    
    // Validate required fields
    if (!billingInfo.firstName.trim()) {
      errors.firstName = 'This field is required'
    }
    if (!billingInfo.lastName.trim()) {
      errors.lastName = 'This field is required'
    }
    if (!billingInfo.email.trim()) {
      errors.email = 'This field is required'
    }
    if (!billingInfo.phone.trim()) {
      errors.phone = 'This field is required'
    }
    if (!billingInfo.password.trim()) {
      errors.password = 'This field is required'
    }
    if (!billingInfo.confirmPassword.trim()) {
      errors.confirmPassword = 'This field is required'
    } else if (billingInfo.password !== billingInfo.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match'
    }
    if (!cardInfo.transactionId.trim() && !uploadedReceipt) {
      errors.transactionId = 'This field is required'
    }
    if (!agreeToTerms) {
      errors.agreeToTerms = 'You must agree to the terms and conditions'
    }
    
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Trigger confetti when order is completed (but not during dashboard loading)
  useEffect(() => {
    if (orderComplete && !isDashboardLoading) {
      // Left side confetti
      setTimeout(() => {
        triggerConfetti({
          particleCount: 100,
          spread: 70,
          origin: { x: 0.1, y: 0.6 },
          colors: ['#22c55e', '#16a34a', '#15803d', '#166534']
        });
      }, 500);
      
      // Right side confetti
      setTimeout(() => {
        triggerConfetti({
          particleCount: 100,
          spread: 70,
          origin: { x: 0.9, y: 0.6 },
          colors: ['#22c55e', '#16a34a', '#15803d', '#166534']
        });
      }, 700);
      
      // Center burst
      setTimeout(() => {
        triggerConfetti({
          particleCount: 150,
          spread: 120,
          origin: { x: 0.5, y: 0.5 },
          colors: ['#fbbf24', '#f59e0b', '#d97706', '#b45309']
        });
      }, 1000);
    }
  }, [orderComplete, isDashboardLoading, triggerConfetti]);

  const handleDashboardAccess = () => {
    setIsDashboardLoading(true);
    setTimeout(() => {
      window.location.href = '/dashboard';
    }, 5000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate form
    if (!validateForm()) {
      return
    }
    
    setIsProcessing(true)
    
    try {
      // Prepare order data
      const finalTotal = appliedCoupon 
        ? orderData.total - appliedCoupon.discount 
        : orderData.total

      const response = await fetch('/api/orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          firstName: billingInfo.firstName,
          lastName: billingInfo.lastName,
          email: billingInfo.email,
          phone: billingInfo.phone,
          password: billingInfo.password,
          transactionId: cardInfo.transactionId,
          receipt: uploadedReceipt ? {
            name: uploadedReceipt.name,
            data: null // In production, upload file to storage first
          } : null,
          plan: config.plan,
          hostname: orderData.hostname,
          location: config.location,
          os: config.os,
          billingCycle: orderData.billing,
          quantity: orderData.quantity,
          additionalIPv4: orderData.additionalIPv4,
          dedicatedCPU: orderData.dedicatedCPU,
          ipv6Subnet: orderData.ipv6Subnet,
          sshKeys: orderData.sshKeys,
          basePrice: orderData.price,
          totalPrice: orderData.total,
          couponCode: appliedCoupon?.code || null
        })
      })

      const result = await response.json()

      if (result.success) {
        // Store user credentials for auto-login
        localStorage.setItem('user_email', billingInfo.email)
        setOrderComplete(true)
      } else {
        alert(result.error || 'Failed to create order. Please try again.')
      }
    } catch (error) {
      console.error('Order submission error:', error)
      alert('An error occurred while processing your order. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  if (orderComplete) {
    if (isDashboardLoading) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden flex items-center justify-center">
          {/* Enhanced Background Effects */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-primary/5" />
          <div className="absolute top-1/4 right-1/3 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-primary/8 rounded-full blur-2xl animate-pulse delay-1000" />
          
          {/* Professional Preloader */}
          <div className="text-center space-y-12 relative z-10 max-w-md mx-auto px-6">
            {/* Enhanced Spinner */}
            <div className="relative mx-auto">
              <div className="w-32 h-32 mx-auto relative">
                {/* Outer ring */}
                <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                {/* Main spinning ring */}
                <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin" style={{animationDuration: '1.5s'}}></div>
                {/* Inner ring */}
                <div className="absolute inset-3 border-2 border-primary/60 rounded-full border-r-transparent animate-spin" style={{animationDuration: '2s', animationDirection: 'reverse'}}></div>
                {/* Center dot */}
                <div className="absolute inset-12 bg-primary rounded-full animate-pulse"></div>
              </div>
              
              {/* Floating particles */}
              <div className="absolute -inset-8">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="absolute w-2 h-2 bg-primary/40 rounded-full animate-ping"
                    style={{
                      top: `${Math.sin((i * Math.PI * 2) / 8) * 40 + 50}%`,
                      left: `${Math.cos((i * Math.PI * 2) / 8) * 40 + 50}%`,
                      animationDelay: `${i * 0.2}s`,
                      animationDuration: '2s'
                    }}
                  />
                ))}
              </div>
            </div>
            
            {/* Enhanced Text */}
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
                  Preparing Your Dashboard
                </h2>
                <p className="text-slate-400 text-lg font-medium">
                  Setting up your VPS management panel...
                </p>
              </div>
              
              {/* Enhanced Progress Bar */}
              <div className="space-y-3">
                <div className="w-80 mx-auto bg-slate-700/50 rounded-full h-3 overflow-hidden border border-slate-600/50">
                  <div 
                    className="h-full bg-gradient-to-r from-primary via-primary/90 to-primary rounded-full shadow-lg" 
                    style={{
                      width: '0%', 
                      animation: 'loading-bar 5s ease-out forwards',
                      boxShadow: '0 0 20px rgba(34, 197, 94, 0.5)'
                    }}
                  ></div>
                </div>
                <div className="flex justify-between text-sm text-slate-500 font-medium">
                  <span>Initializing...</span>
                  <span className="animate-pulse">Please wait</span>
                </div>
              </div>
            </div>
          </div>
          
          <style jsx>{`
            @keyframes loading-bar {
              0% { width: 0%; }
              25% { width: 30%; }
              50% { width: 60%; }
              75% { width: 85%; }
              100% { width: 100%; }
            }
          `}</style>
        </div>
      );
    }
    
    return (
      <div className="min-h-screen bg-background relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-green-600/5" />
        <div className="absolute top-1/4 right-1/3 w-96 h-96 bg-green-500/8 rounded-full blur-3xl animate-pulse" />
        
        <div className="max-w-2xl mx-auto px-6 py-16 relative z-10">
          <div className="text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-4">Order Received!</h1>
            <p className="text-lg text-muted-foreground mb-8">
              Please wait, we are verifying your payment. You will receive a confirmation email once the payment is verified.
            </p>
            
            <Card className="bg-card/50 backdrop-blur-xl border-border shadow-2xl mb-8">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Order ID:</span>
                    <span className="text-muted-foreground">#VPS-{Date.now().toString().slice(-6)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Plan:</span>
                    <span className="text-muted-foreground">{orderData.plan}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Total Paid:</span>
                    <span className="font-semibold text-primary">${orderData.total.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                className="bg-primary hover:bg-primary/90" 
                onClick={handleDashboardAccess}
                disabled={isDashboardLoading}
              >
                {isDashboardLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Loading...
                  </div>
                ) : (
                  'Access Dashboard'
                )}
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/">Return to Home</Link>
              </Button>
            </div>
          </div>
        </div>
        
        <FooterSection />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-green-600/5" />
      <div className="absolute top-1/4 right-1/3 w-96 h-96 bg-green-500/8 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-green-600/6 rounded-full blur-2xl animate-pulse delay-1000" />
      <div className="absolute top-1/2 left-1/6 w-64 h-64 bg-green-400/6 rounded-full blur-2xl animate-pulse delay-500" />
      <div className="absolute top-3/4 right-1/6 w-72 h-72 bg-green-700/5 rounded-full blur-3xl animate-pulse delay-1500" />
      <div className="absolute top-1/6 left-1/2 w-56 h-56 bg-green-500/7 rounded-full blur-xl animate-pulse delay-2000" />
      <div className="absolute bottom-1/6 right-1/2 w-88 h-88 bg-green-600/4 rounded-full blur-2xl animate-pulse delay-750" />
      
      {/* Header */}
      <header className="bg-card/50 backdrop-blur-xl border-b border-border/50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/configure" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">Back to Server Config</span>
            </Link>
            <Separator orientation="vertical" className="h-6" />
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold">Secure Checkout</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-8 relative z-10">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Billing & Payment */}
            <div className="lg:col-span-2 space-y-8">
              {/* Billing Information */}
              <Card className="bg-card/50 backdrop-blur-xl border-border shadow-2xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center text-xs font-bold text-primary">1</div>
                    Signup
                  </CardTitle>
                  <CardDescription>
                    Create your account to get started
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name *</Label>
                      <Input
                        id="firstName"
                        value={billingInfo.firstName}
                        onChange={(e) => handleInputChange('firstName', e.target.value)}
                        placeholder="John"
                        className={fieldErrors.firstName ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-red-500/10' : ''}
                      />
                      {fieldErrors.firstName && (
                        <div className="text-xs text-red-600 flex items-center gap-1">
                          <X className="w-3 h-3" />
                          {fieldErrors.firstName}
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name *</Label>
                      <Input
                        id="lastName"
                        value={billingInfo.lastName}
                        onChange={(e) => handleInputChange('lastName', e.target.value)}
                        placeholder="Doe"
                        className={fieldErrors.lastName ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-red-500/10' : ''}
                      />
                      {fieldErrors.lastName && (
                        <div className="text-xs text-red-600 flex items-center gap-1">
                          <X className="w-3 h-3" />
                          {fieldErrors.lastName}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={billingInfo.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        placeholder="john@example.com"
                        className={fieldErrors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-red-500/10' : ''}
                      />
                      {fieldErrors.email && (
                        <div className="text-xs text-red-600 flex items-center gap-1">
                          <X className="w-3 h-3" />
                          {fieldErrors.email}
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={billingInfo.phone}
                        onChange={(e) => handleInputChange('phone', e.target.value)}
                        placeholder="+1 (555) 123-4567"
                        className={fieldErrors.phone ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-red-500/10' : ''}
                      />
                      {fieldErrors.phone && (
                        <div className="text-xs text-red-600 flex items-center gap-1">
                          <X className="w-3 h-3" />
                          {fieldErrors.phone}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password *</Label>
                      <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
                        <DialogTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-xs px-3 py-1 h-7 bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary"
                            onClick={() => {
                              setIsPasswordDialogOpen(true)
                              // Auto-generate password when dialog opens
                              setTimeout(() => {
                                const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?'
                                let password = ''
                                for (let i = 0; i < passwordLength; i++) {
                                  password += charset.charAt(Math.floor(Math.random() * charset.length))
                                }
                                setGeneratedPassword(password)
                              }, 100)
                            }}
                          >
                            <Key className="w-3 h-3 mr-1" />
                            Generate Password
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md backdrop-blur-sm">
                          <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                              <Key className="w-5 h-5 text-primary" />
                              Generate Password
                            </DialogTitle>
                            <DialogDescription>
                              Create a secure password for your account
                            </DialogDescription>
                          </DialogHeader>
                          
                          {/* Copy Notification */}
                          {showCopyNotification && (
                            <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 animate-in slide-in-from-top-2 duration-300">
                              <CheckCircle className="w-4 h-4" />
                              <span className="text-sm font-medium">Password copied!</span>
                            </div>
                          )}
                          
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="passwordLength">Password Length</Label>
                              <div className="flex items-center gap-2">
                                <Input
                                  id="passwordLength"
                                  type="number"
                                  min="8"
                                  max="50"
                                  value={passwordLength}
                                  onChange={(e) => setPasswordLength(parseInt(e.target.value) || 12)}
                                  className="w-20"
                                />
                                <span className="text-sm text-muted-foreground">characters</span>
                              </div>
                            </div>
                            
                            <div className="space-y-2">
                              <Label>Generated Password</Label>
                              <div className="flex items-center gap-2">
                                <Input
                                  value={generatedPassword}
                                  readOnly
                                  placeholder="Click generate to create password"
                                  className="font-mono text-sm"
                                />
                                {generatedPassword && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={copyToClipboard}
                                    className="px-3"
                                  >
                                    <Copy className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            </div>
                            
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                onClick={generatePassword}
                                className="flex-1 bg-primary hover:bg-primary/90"
                              >
                                <RefreshCw className="w-4 h-4 mr-2" />
                                Generate new password
                              </Button>
                            </div>
                            
                            {generatedPassword && (
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => setIsPasswordDialogOpen(false)}
                                  className="flex-1"
                                >
                                  Close
                                </Button>
                                <Button
                                  type="button"
                                  onClick={copyToClipboardAndInsert}
                                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                                >
                                  Copy to clipboard and Insert
                                </Button>
                              </div>
                            )}
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                    <Input
                      id="password"
                      type="password"
                      value={billingInfo.password || ''}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      placeholder="Enter your password"
                      className={fieldErrors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-red-500/10' : ''}
                    />
                    {fieldErrors.password && (
                      <div className="text-xs text-red-600 flex items-center gap-1">
                        <X className="w-3 h-3" />
                        {fieldErrors.password}
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm Password *</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={billingInfo.confirmPassword || ''}
                      onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                      placeholder="Confirm your password"
                      className={fieldErrors.confirmPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-red-500/10' : ''}
                    />
                    {fieldErrors.confirmPassword && (
                      <div className="text-xs text-red-600 flex items-center gap-1">
                        <X className="w-3 h-3" />
                        {fieldErrors.confirmPassword}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Payment Method */}
              <Card className="bg-card/50 backdrop-blur-xl border-border shadow-2xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center text-xs font-bold text-primary">2</div>
                    Payment Method
                  </CardTitle>
                  <CardDescription>
                    Choose your preferred payment method
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center space-x-2 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="w-8 h-8 flex items-center justify-center">
                      <Image
                        src="/images/Easypaisa-logo.png"
                        alt="Easypaisa Logo"
                        width={32}
                        height={32}
                        className="object-contain"
                      />
                    </div>
                    <Label className="flex items-center gap-3 cursor-pointer flex-1">
                      <div>
                        <div className="font-medium">Easypaisa</div>
                        <div className="text-sm text-muted-foreground">Mobile wallet payment</div>
                      </div>
                    </Label>
                  </div>

                  <div className="space-y-4 pt-4 border-t">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Account Holder Name</Label>
                        <div className="p-3 bg-muted/50 rounded-md border">
                          <div className="font-medium">Abdullah Rehman</div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Mobile Number</Label>
                        <div className="relative p-3 bg-muted/50 rounded-md border font-mono">
                          <div className="font-medium pr-10">03145261832</div>
                          <button
                            type="button"
                            onClick={copyMobileNumber}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-muted rounded transition-colors"
                            title="Copy mobile number"
                          >
                            <Copy className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                          </button>
                        </div>
                        {/* Mobile Copy Notification */}
                        {showMobileCopyNotification && (
                          <div className="bg-green-600 text-white px-3 py-2 rounded-md shadow-lg flex items-center gap-2 animate-in slide-in-from-top-2 duration-300">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-sm font-medium">03145261832 copied!</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="transactionId">Transaction ID</Label>
                        <Input
                          id="transactionId"
                          value={cardInfo.transactionId || ''}
                          onChange={(e) => handleCardChange('transactionId', e.target.value)}
                          placeholder="Enter your Easypaisa transaction ID"
                          className={fieldErrors.transactionId ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-red-500/10' : ''}
                        />
                        {fieldErrors.transactionId && (
                          <div className="text-xs text-red-600 flex items-center gap-1">
                            <X className="w-3 h-3" />
                            {fieldErrors.transactionId}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="flex-1 border-t border-muted"></div>
                        <span className="text-xs text-muted-foreground bg-background px-2">OR</span>
                        <div className="flex-1 border-t border-muted"></div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="receiptUpload">Upload Transaction Receipt</Label>
                        <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center hover:border-muted-foreground/50 transition-colors">
                          <input
                            id="receiptUpload"
                            type="file"
                            accept="image/*"
                            onChange={handleReceiptUpload}
                            className="hidden"
                          />
                          <label htmlFor="receiptUpload" className="cursor-pointer">
                            {uploadedReceipt ? (
                              <div className="flex items-center justify-center gap-2 text-green-600">
                                <FileImage className="w-5 h-5" />
                                <span className="text-sm font-medium">{uploadedReceipt.name}</span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center gap-2">
                                <Upload className="w-8 h-8 text-muted-foreground" />
                                <div className="text-sm">
                                  <span className="font-medium text-primary">Click to upload</span>
                                  <span className="text-muted-foreground"> or drag and drop</span>
                                </div>
                                <p className="text-xs text-muted-foreground">PNG, JPG up to 10MB</p>
                              </div>
                            )}
                          </label>
                        </div>
                        {uploadedReceipt && (
                          <button
                            type="button"
                            onClick={() => setUploadedReceipt(null)}
                            className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1"
                          >
                            <X className="w-3 h-3" />
                            Remove file
                          </button>
                        )}
                      </div>
                    </div>
                    
                    <div className="text-xs text-muted-foreground">
                      Please send payment to the above account and provide either the transaction ID or upload a receipt as proof.
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Order Summary */}
            <div className="space-y-6">
              <Card className="bg-card/50 backdrop-blur-xl border-border shadow-2xl sticky top-6">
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
                        <h3 className="font-semibold text-foreground">{orderData.plan}</h3>
                        <p className="text-sm text-muted-foreground capitalize">{orderData.billing} billing</p>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">${orderData.price.toFixed(2)}</div>
                        <div className="text-sm text-muted-foreground">per month</div>
                      </div>
                    </div>
                    
                    {/* Configuration Details */}
                    <div className="space-y-2 border-t pt-4">
                      <h4 className="font-medium text-sm text-muted-foreground">Configuration:</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Hostname:</span>
                          <span className="font-medium">{orderData.hostname || 'Not specified'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Location:</span>
                          <span className="font-medium">{orderData.location}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Operating System:</span>
                          <span className="font-medium">{orderData.os}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Quantity:</span>
                          <span className="font-medium">{orderData.quantity}</span>
                        </div>
                        {orderData.additionalIPv4 > 0 && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Additional IPv4:</span>
                            <span className="font-medium">{orderData.additionalIPv4}</span>
                          </div>
                        )}
                        {orderData.dedicatedCPU && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Dedicated CPU:</span>
                            <span className="font-medium text-green-600">Yes</span>
                          </div>
                        )}
                        {orderData.ipv6Subnet && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">IPv6 Subnet:</span>
                            <span className="font-medium text-green-600">Yes</span>
                          </div>
                        )}
                        {orderData.sshKeys.length > 0 && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">SSH Keys:</span>
                            <span className="font-medium">{orderData.sshKeys.length}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm text-muted-foreground">Included Features:</h4>
                      <ul className="space-y-1">
                        {orderData.features.map((feature, index) => (
                          <li key={index} className="text-sm text-muted-foreground flex items-center gap-2">
                            <CheckCircle className="w-3 h-3 text-green-500" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  
                  <div className="border-t pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Base Price ({orderData.quantity}x)</span>
                      <span>${(orderData.price * orderData.quantity).toFixed(2)}</span>
                    </div>
                    {orderData.dedicatedCPU && (
                      <div className="flex justify-between text-sm">
                        <span>Dedicated CPU</span>
                        <span>$40.00</span>
                      </div>
                    )}
                    {orderData.additionalIPv4 > 0 && (
                      <div className="flex justify-between text-sm">
                        <span>Additional IPv4 ({orderData.additionalIPv4}x)</span>
                        <span>${(orderData.additionalIPv4 * 4).toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span>Subtotal</span>
                      <span>${orderData.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Tax (8%)</span>
                      <span>${orderData.tax.toFixed(2)}</span>
                    </div>
                    {appliedCoupon && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>Discount ({appliedCoupon.code})</span>
                        <span>-${appliedCoupon.discount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-semibold text-lg border-t pt-2">
                      <span>Total</span>
                      <span className="text-primary">
                        ${appliedCoupon ? (orderData.total - appliedCoupon.discount).toFixed(2) : orderData.total.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  
                  {/* Coupon Code Section */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Enter coupon code"
                        value={couponCode}
                        onChange={(e) => handleCouponCodeChange(e.target.value)}
                        className={`flex-1 ${
                          couponError 
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 bg-red-500/10' 
                            : ''
                        }`}
                        disabled={!!appliedCoupon}
                      />
                      {appliedCoupon ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={removeCoupon}
                          className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                        >
                          Remove
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={applyCoupon}
                          disabled={!couponCode.trim()}
                        >
                          Apply
                        </Button>
                      )}
                    </div>
                    {couponError && (
                      <div className="text-xs text-red-600 flex items-center gap-1">
                        <X className="w-3 h-3" />
                        {couponError}
                      </div>
                    )}
                    {appliedCoupon && (
                      <div className="text-xs text-green-600 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Coupon "{appliedCoupon.code}" applied successfully!
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-start space-x-2">
                        <Checkbox 
                          id="terms" 
                          checked={agreeToTerms}
                          onCheckedChange={(checked) => {
                            setAgreeToTerms(checked as boolean)
                            // Clear error when user checks the box
                            if (fieldErrors.agreeToTerms && checked) {
                              setFieldErrors(prev => ({ ...prev, agreeToTerms: '' }))
                            }
                          }}
                          className={fieldErrors.agreeToTerms ? 'border-red-500' : ''}
                        />
                        <Label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer">
                          I agree to the{' '}
                          <Link href="/terms-conditions" className="text-primary hover:underline">
                            Terms & Conditions
                          </Link>{' '}
                          and{' '}
                          <Link href="/privacy-policy" className="text-primary hover:underline">
                            Privacy Policy
                          </Link>
                        </Label>
                      </div>
                      {fieldErrors.agreeToTerms && (
                        <div className="text-xs text-red-600 flex items-center gap-1 ml-6">
                          <X className="w-3 h-3" />
                          {fieldErrors.agreeToTerms}
                        </div>
                      )}
                    </div>
                    
                    <Button 
                      type="submit" 
                      disabled={isProcessing || !agreeToTerms}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-3 transition-all duration-300"
                      size="lg"
                    >
                      {isProcessing ? (
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Processing Payment...
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Lock className="w-4 h-4" />
                          Confirm Payment
                        </div>
                      )}
                    </Button>
                    
                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Shield className="w-3 h-3" />
                      <span>Secured by 256-bit SSL encryption</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
      
      <FooterSection />
    </div>
  )
}