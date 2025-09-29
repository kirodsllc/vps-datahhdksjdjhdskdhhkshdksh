"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Mail, CheckCircle } from "lucide-react"
import Link from "next/link"
import { motion } from "framer-motion"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    // Simulate password reset process
    await new Promise(resolve => setTimeout(resolve, 2000))
    setIsLoading(false)
    setIsSubmitted(true)
    // Handle password reset logic here
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary-dark/5" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-primary-dark/10 rounded-full blur-3xl animate-pulse delay-1000" />
      
      {/* Back to Login Button */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="absolute top-6 left-6 z-10"
      >
        <Link 
          href="/login" 
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-all duration-300 hover:scale-105 hover:-translate-x-1"
        >
          <ArrowLeft className="w-4 h-4 transition-transform duration-300" />
          <span className="text-sm font-medium">Back to Login</span>
        </Link>
      </motion.div>

      {/* Forgot Password Card */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-md relative z-10"
      >
        <Card className="bg-card/50 backdrop-blur-xl border-border shadow-2xl">
          {!isSubmitted ? (
            <>
              <CardHeader className="space-y-4 text-center">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="flex flex-col items-center space-y-4"
                >
                  <div className="w-16 h-16 bg-gradient-to-r from-primary to-primary-dark rounded-full flex items-center justify-center">
                    <Mail className="w-8 h-8 text-primary-foreground" />
                  </div>
                  <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-dark bg-clip-text text-transparent">
                    Forgot Password?
                  </CardTitle>
                  <CardDescription className="text-muted-foreground">
                    No worries! Enter your email address and we'll send you a link to reset your password.
                  </CardDescription>
                </motion.div>
              </CardHeader>
              
              <CardContent className="space-y-6">
                <motion.form
                  onSubmit={handleSubmit}
                  className="space-y-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                >
                  {/* Email Field */}
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-foreground font-medium">
                      Email Address
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-background/50 border-border focus:border-primary focus:ring-primary/20 transition-all duration-300"
                      required
                    />
                  </div>

                  {/* Reset Password Button */}
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-primary to-primary-dark hover:from-primary-dark hover:to-primary text-primary-foreground font-medium py-2.5 rounded-lg transition-all duration-300 transform hover:scale-[1.02] disabled:scale-100 disabled:opacity-70"
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                        Sending Reset Link...
                      </div>
                    ) : (
                      "Send Reset Link"
                    )}
                  </Button>
                </motion.form>

                {/* Back to Login Link */}
                <motion.div
                  className="text-center text-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                >
                  <span className="text-muted-foreground">Remember your password? </span>
                  <Link 
                    href="/login" 
                    className="text-primary hover:text-primary-dark transition-colors duration-200 font-medium"
                  >
                    Sign in
                  </Link>
                </motion.div>
              </CardContent>
            </>
          ) : (
            /* Success State */
            <>
              <CardHeader className="space-y-4 text-center">
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="flex flex-col items-center space-y-4"
                >
                  <div className="w-16 h-16 bg-gradient-to-r from-green-400 to-green-600 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-8 h-8 text-white" />
                  </div>
                  <CardTitle className="text-2xl font-bold text-foreground">
                    Check Your Email
                  </CardTitle>
                  <CardDescription className="text-muted-foreground">
                    We've sent a password reset link to <span className="font-medium text-foreground">{email}</span>
                  </CardDescription>
                </motion.div>
              </CardHeader>
              
              <CardContent className="space-y-6">
                <motion.div
                  className="space-y-4 text-center"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                >
                  <div className="bg-background/30 border border-border rounded-lg p-4">
                    <p className="text-sm text-muted-foreground mb-2">
                      Didn't receive the email? Check your spam folder or
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsSubmitted(false)
                        setEmail("")
                      }}
                      className="bg-background/50 border-border hover:bg-background/80 hover:border-primary/50 transition-all duration-300"
                    >
                      Try Again
                    </Button>
                  </div>
                  
                  <div className="text-sm">
                    <span className="text-muted-foreground">Remember your password? </span>
                    <Link 
                      href="/login" 
                      className="text-primary hover:text-primary-dark transition-colors duration-200 font-medium"
                    >
                      Sign in
                    </Link>
                  </div>
                </motion.div>
              </CardContent>
            </>
          )}
        </Card>
      </motion.div>
    </div>
  )
}